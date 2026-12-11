import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

// Unidades do jeito da cliente: BJ (bandeja), CX (caixa) ou kg.
// qtdKg (baixa de estoque) é derivado no servidor; preço é POR unidade.
const itemSchema = z
	.object({
		produtoId: z.string().min(1),
		loteId: z.string().optional().nullable(),
		tipoBandejaId: z.string().optional().nullable(),
		unidade: z.enum(['BJ', 'CX', 'kg']).default('kg'),
		quantidade: z.number().positive().optional(),
		pesoBandejaG: z.number().positive().optional().nullable(),
		// fallback legado: quando a chamada manda só qtdKg (unidade kg)
		qtdKg: z.number().positive().optional(),
		precoUnitarioEstimado: z.number().nonnegative().default(0),
	})
	.superRefine((it, ctx) => {
		if (it.quantidade == null && it.qtdKg == null) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: 'Informe a quantidade',
				path: ['quantidade'],
			});
		}
		if (it.unidade === 'BJ' && !it.pesoBandejaG) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: 'Informe o peso da bandeja (g)',
				path: ['pesoBandejaG'],
			});
		}
	});

const createSchema = z.object({
	clienteId: z.string().min(1, 'Cliente é obrigatório'),
	dataSaida: z.string().datetime().optional(),
	vendedorId: z.string().optional().nullable(),
	localVenda: z.string().optional().nullable(),
	observacoes: z.string().optional().nullable(),
	itens: z.array(itemSchema).min(1, 'Informe ao menos um item'),
});

// GET /api/vendas?status=&clienteId=&pendenteFaturamento=true
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const status = searchParams.get('status') ?? undefined;
	const clienteId = searchParams.get('clienteId') ?? undefined;
	const pendenteFaturamento =
		searchParams.get('pendenteFaturamento') === 'true';

	const vendas = await prisma.venda.findMany({
		where: {
			companyId: ctx.companyId,
			...(status ? { status: status as never } : {}),
			...(clienteId ? { clienteId } : {}),
			// pendente de faturamento = despachada e ainda não vinculada a fatura
			...(pendenteFaturamento ? { status: 'DESPACHADA', faturaId: null } : {}),
		},
		orderBy: { dataSaida: 'desc' },
		include: {
		cliente: {
			select: {
				id: true,
				nome: true,
				cnpj: true,
				cpf: true,
				tipoPessoa: true,
				inscricaoEstadual: true,
				inscricaoMunicipal: true,
				telefone: true,
				email: true,
				cep: true,
				logradouro: true,
				numero: true,
				complemento: true,
				bairro: true,
				municipio: true,
				uf: true,
				codigoMunicipio: true,
				indicadorContribuinteICMS: true,
				suframa: true,
			},
		},
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});

	return NextResponse.json(vendas);
}

// POST /api/vendas — cria rascunho (NÃO baixa estoque; baixa só no despacho)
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

	const cliente = await prisma.cliente.findFirst({
		where: { id: data.clienteId, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!cliente) {
		return NextResponse.json(
			{ error: 'Cliente não encontrado' },
			{ status: 404 },
		);
	}

	// Fator de conversão (kg/caixa) por produto — usado pra derivar kg das linhas em CX
	const produtoIds = [...new Set(data.itens.map((it) => it.produtoId))];
	const produtos = await prisma.produtoAgro.findMany({
		where: { id: { in: produtoIds }, companyId: ctx.companyId },
		select: { id: true, fatorConversao: true },
	});
	const fatorById = new Map(
		produtos.map((p) => [p.id, Number(p.fatorConversao)]),
	);
	const tipoIds = data.itens.map((it) => it.tipoBandejaId).filter((id): id is string => !!id);
	if (tipoIds.length) {
		const encontrados = await prisma.tipoBandeja.count({
			where: { id: { in: tipoIds }, companyId: ctx.companyId, ativo: true },
		});
		if (encontrados !== new Set(tipoIds).size) {
			return NextResponse.json({ error: 'Tipo de bandeja inválido' }, { status: 400 });
		}
	}

	// Deriva qtdKg (baixa de estoque) a partir da unidade da cliente.
	const itensCalc = data.itens.map((it) => {
		const quantidade = it.quantidade ?? it.qtdKg ?? 0;
		let qtdKg: number;
		if (it.unidade === 'BJ') {
			qtdKg = quantidade * ((it.pesoBandejaG ?? 0) / 1000);
		} else if (it.unidade === 'CX') {
			qtdKg = quantidade * (fatorById.get(it.produtoId) ?? 0);
		} else {
			qtdKg = quantidade;
		}
		const totalEstimado = quantidade * it.precoUnitarioEstimado;
		return {
			produtoId: it.produtoId,
			loteId: it.loteId ?? null,
			tipoBandejaId: it.unidade === 'BJ' ? (it.tipoBandejaId ?? null) : null,
			unidade: it.unidade,
			quantidade,
			pesoBandejaG: it.unidade === 'BJ' ? (it.pesoBandejaG ?? null) : null,
			qtdKg,
			precoUnitarioEstimado: it.precoUnitarioEstimado,
			totalEstimado,
		};
	});

	const valorEstimado = itensCalc.reduce(
		(acc, it) => acc + it.totalEstimado,
		0,
	);

	const venda = await prisma.venda.create({
		data: {
			companyId: ctx.companyId,
			clienteId: data.clienteId,
			dataSaida: data.dataSaida ? new Date(data.dataSaida) : undefined,
			vendedorId: data.vendedorId ?? ctx.session.userId,
			localVenda: data.localVenda ?? null,
			observacoes: data.observacoes ?? null,
			valorEstimado,
			status: 'RASCUNHO',
			itens: { create: itensCalc },
		},
		include: { itens: true },
	});

	return NextResponse.json(venda, { status: 201 });
}
