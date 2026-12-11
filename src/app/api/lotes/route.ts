import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	produtoId: z.string().min(1, 'Produto é obrigatório'),
	fornecedorId: z.string().optional().nullable(),
	codigo: z.string().optional().nullable(),
	qtdCaixasRecebidas: z.number().positive('Informe a quantidade de caixas'),
	// preço pago por caixa (R$) — opcional; o total é preço × caixas
	precoCaixa: z.number().nonnegative().optional().nullable(),
	// opcional: se não vier, usa o fator do produto
	fatorConversao: z.number().nonnegative().optional(),
	dataRecebimento: z.string().datetime().optional(),
	observacoes: z.string().optional().nullable(),
});

// GET /api/lotes?status=&produtoId=&fornecedorId=
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const status = searchParams.get('status') ?? undefined;
	const produtoId = searchParams.get('produtoId') ?? undefined;
	const fornecedorId = searchParams.get('fornecedorId') ?? undefined;

	const lotes = await prisma.lote.findMany({
		where: {
			companyId: ctx.companyId,
			...(status ? { status: status as never } : {}),
			...(produtoId ? { produtoId } : {}),
			...(fornecedorId ? { fornecedorId } : {}),
		},
		orderBy: { dataRecebimento: 'desc' },
		include: {
			produto: { select: { nome: true, unidadeVenda: true } },
			fornecedor: { select: { nome: true } },
		},
	});

	const pagos = await prisma.fornecedorPagamento.groupBy({
		by: ['loteId'],
		where: {
			companyId: ctx.companyId,
			loteId: { in: lotes.map((l) => l.id) },
		},
		_sum: { valor: true },
	});
	const pagoPorLote = new Map(
		pagos.map((p) => [p.loteId, Number(p._sum.valor ?? 0)]),
	);

	// saldo a beneficiar (caixas) = recebidas - beneficiadas
	const comSaldo = lotes.map((l) => {
		const valorTotal = Number(l.qtdCaixasRecebidas) * Number(l.precoCaixa ?? 0);
		const valorPago = pagoPorLote.get(l.id) ?? 0;
		const statusPagamento =
			valorTotal > 0 && valorPago >= valorTotal - 0.005
				? 'PAGO'
				: valorPago > 0
					? 'PARCIAL'
					: 'PENDENTE';
		return {
			...l,
			caixasABeneficiar:
				Number(l.qtdCaixasRecebidas) - Number(l.caixasBeneficiadas),
			valorTotal,
			valorPago,
			statusPagamento,
		};
	});

	return NextResponse.json(comSaldo);
}

// POST /api/lotes — lança entrada do lote (gera ENTRADA_COMPRA no ledger BRUTO)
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

	const produto = await prisma.produtoAgro.findFirst({
		where: { id: data.produtoId, companyId: ctx.companyId },
		select: { id: true, fatorConversao: true, unidadeCompra: true },
	});
	if (!produto) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}

	const fator = data.fatorConversao ?? Number(produto.fatorConversao);
	const kgBrutoEstimado = data.qtdCaixasRecebidas * fator;

	const lote = await prisma.$transaction(async (tx) => {
		const novoLote = await tx.lote.create({
			data: {
				companyId: ctx.companyId,
				produtoId: data.produtoId,
				fornecedorId: data.fornecedorId ?? null,
				codigo: data.codigo ?? null,
				dataRecebimento: data.dataRecebimento
					? new Date(data.dataRecebimento)
					: undefined,
				qtdCaixasRecebidas: data.qtdCaixasRecebidas,
				precoCaixa: data.precoCaixa ?? null,
				fatorConversao: fator,
				kgBrutoEstimado,
				status: 'RECEBIDO',
				observacoes: data.observacoes ?? null,
			},
		});

		await registrarMovimento(tx, {
			companyId: ctx.companyId,
			produtoId: data.produtoId,
			loteId: novoLote.id,
			camada: 'BRUTO',
			tipo: 'ENTRADA_COMPRA',
			quantidade: data.qtdCaixasRecebidas, // + entra (caixas)
			unidade: produto.unidadeCompra,
			origemTipo: 'lote',
			origemId: novoLote.id,
			usuarioId: ctx.session.userId,
			observacao: 'Entrada de lote (recebimento)',
		});

		return novoLote;
	});

	return NextResponse.json(lote, { status: 201 });
}
