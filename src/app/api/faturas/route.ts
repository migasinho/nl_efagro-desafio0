import { Prisma } from '@prisma/client';
import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	clienteId: z.string().min(1, 'Cliente é obrigatório'),
	vendaIds: z
		.array(z.string().min(1))
		.min(1, 'Selecione ao menos uma venda para faturar')
		.refine((ids) => new Set(ids).size === ids.length, {
			message: 'Uma venda não pode ser selecionada mais de uma vez',
		}),
	periodoInicio: z.string().optional(),
	periodoFim: z.string().optional(),
	observacoes: z.string().optional().nullable(),
});

// GET /api/faturas?status=&clienteId=
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const status = searchParams.get('status') ?? undefined;
	const clienteId = searchParams.get('clienteId') ?? undefined;

	const faturas = await prisma.fatura.findMany({
		where: {
			companyId: ctx.companyId,
			...(status ? { status: status as never } : {}),
			...(clienteId ? { clienteId } : {}),
		},
		orderBy: { createdAt: 'desc' },
		include: {
			cliente: { select: { nome: true, prazoPagamentoDias: true } },
			_count: { select: { itens: true, vendas: true } },
			vendas: { select: { id: true, dataSaida: true } },
			contasReceber: {
				select: {
					id: true,
					status: true,
					vencimento: true,
					dataPagamento: true,
					valor: true,
					valorPago: true,
					valorAbatido: true,
				},
			},
			nfesEmitidas: {
				orderBy: { data_emissao: 'desc' },
				take: 1,
				select: {
					id: true,
					status: true,
					chave_acesso: true,
					xml_url: true,
					pdf_url: true,
					numero: true,
				},
			},
		},
	});

	return NextResponse.json(faturas);
}

/**
 * POST /api/faturas — abre uma fatura (rascunho) somente com as vendas
 * selecionadas pelo usuário. Faturar não cria movimento de estoque: a baixa
 * física já ocorreu no despacho.
 */
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = createSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;
	// Ordem determinística reduz risco de deadlock quando duas seleções têm
	// alguma venda em comum.
	const vendaIds = [...data.vendaIds].sort();

	const cliente = await prisma.cliente.findFirst({
		where: { id: data.clienteId, companyId: ctx.companyId },
	});
	if (!cliente) {
		return NextResponse.json(
			{ error: 'Cliente não encontrado' },
			{ status: 404 },
		);
	}

	const inicio = parseDate(data.periodoInicio);
	const fim = parseDate(data.periodoFim, true);
	if ((data.periodoInicio && !inicio) || (data.periodoFim && !fim)) {
		return NextResponse.json({ error: 'Período inválido.' }, { status: 400 });
	}
	if (inicio && fim && inicio > fim) {
		return NextResponse.json(
			{ error: 'A data inicial não pode ser posterior à data final.' },
			{ status: 400 },
		);
	}

	try {
		const fatura = await prisma.$transaction(async (tx) => {
			// Serializa consolidações do mesmo cliente, inclusive seleções distintas.
			await tx.$executeRawUnsafe(
				`SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
				ctx.companyId,
				data.clienteId,
			);
			// Trava as linhas solicitadas antes da validação. Assim duas emissões
			// concorrentes não conseguem faturar a mesma venda.
			await tx.$queryRaw(
				Prisma.sql`SELECT "id" FROM "vendas" WHERE "companyId" = ${ctx.companyId} AND "id" IN (${Prisma.join(vendaIds)}) ORDER BY "id" FOR UPDATE`,
			);

			const vendasSelecionadas = await tx.venda.findMany({
				where: {
					id: { in: vendaIds },
					companyId: ctx.companyId,
					clienteId: data.clienteId,
					status: 'DESPACHADA',
					faturaId: null,
					...(inicio || fim
						? {
								dataSaida: {
									...(inicio ? { gte: inicio } : {}),
									...(fim ? { lte: fim } : {}),
								},
							}
						: {}),
				},
				include: { itens: true },
			});

			if (vendasSelecionadas.length !== vendaIds.length) {
				throw new FaturaValidationError(
					'Uma ou mais vendas não estão disponíveis para este cliente/período.',
				);
			}

			const nova = await tx.fatura.create({
				data: {
					companyId: ctx.companyId,
					clienteId: data.clienteId,
					periodoInicio: inicio,
					periodoFim: fim,
					status: 'RASCUNHO',
					observacoes: data.observacoes ?? null,
				},
			});

			// semeia itens a partir das vendas e vincula as vendas à fatura
			let valorTotal = 0;
			for (const venda of vendasSelecionadas) {
				for (const it of venda.itens) {
					// O preço estimado vem na unidade vendida (ex.: R$ por bandeja). O total
					// da venda é a fonte de verdade. A fatura guarda as duas visões: o kg
					// (estoque/reconciliação, preço por kg equivalente = total ÷ kg) e a
					// unidade do cliente (NF-e em BDJ, preço por bandeja).
					const qtdKg = Number(it.qtdKg);
					const total = Number(it.totalEstimado);
					const precoKg =
						qtdKg > 0
							? Math.round((total / qtdKg) * 100) / 100
							: Number(it.precoUnitarioEstimado);
					// A unidade da venda (ex.: 880 BJ × R$ 1,50) é o que vai para a NF-e.
					const unidadeVenda = it.unidade || 'kg';
					const quantidade =
						unidadeVenda === 'kg' ? qtdKg : Number(it.quantidade ?? 0) || qtdKg;
					const precoEstimado = Number(it.precoUnitarioEstimado);
					const precoUnidade =
						quantidade > 0 &&
						Math.abs(quantidade * precoEstimado - total) >= 0.005
							? Math.round((total / quantidade) * 10000) / 10000
							: precoEstimado;
					valorTotal += total;
					await tx.faturaItem.create({
						data: {
							faturaId: nova.id,
							produtoId: it.produtoId,
							vendaItemId: it.id,
							qtdKg: it.qtdKg,
							precoUnitario: precoKg,
							total,
							unidade: unidadeVenda,
							quantidade,
							pesoBandejaG: it.pesoBandejaG,
							precoUnidade,
						},
					});
				}
				await tx.venda.update({
					where: { id: venda.id },
					data: { faturaId: nova.id },
				});
			}

			return tx.fatura.update({
				where: { id: nova.id },
				data: { valorTotal },
				include: { itens: true },
			});
		});

		return NextResponse.json(fatura, { status: 201 });
	} catch (error) {
		if (error instanceof FaturaValidationError) {
			return NextResponse.json({ error: error.message }, { status: 409 });
		}
		throw error;
	}
}

class FaturaValidationError extends Error {}

function parseDate(value?: string, endOfDay = false) {
	if (!value) return undefined;
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
		date.setUTCHours(23, 59, 59, 999);
	}
	return date;
}
