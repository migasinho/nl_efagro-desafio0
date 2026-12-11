import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const updateSchema = z.object({
	nome: z.string().min(1).optional(),
	cnpj: z.string().nullable().optional(),
	cpf: z.string().nullable().optional(),
	tipoPessoa: z.enum(['F', 'J']).nullable().optional(),
	inscricaoEstadual: z.string().nullable().optional(),
	inscricaoMunicipal: z.string().nullable().optional(),
	telefone: z.string().nullable().optional(),
	email: z.string().email().nullable().optional().or(z.literal('')),
	cep: z.string().nullable().optional(),
	logradouro: z.string().nullable().optional(),
	numero: z.string().nullable().optional(),
	complemento: z.string().nullable().optional(),
	bairro: z.string().nullable().optional(),
	municipio: z.string().nullable().optional(),
	uf: z.string().length(2).nullable().optional(),
	codigoMunicipio: z.string().length(7).nullable().optional(),
	indicadorContribuinteICMS: z
		.enum(['NaoContribuinte', 'ContribuinteICMS', 'ContribuinteIsento'])
		.nullable()
		.optional(),
	suframa: z.string().nullable().optional(),
	prazoPagamentoDias: z.number().int().nonnegative().optional(),
	cicloFaturamento: z
		.enum(['avulso', 'semanal', 'quinzenal', 'mensal'])
		.optional(),
	faturaPorRomaneio: z.boolean().optional(),
	ativo: z.boolean().optional(),
});

// GET /api/clientes/[id]?with=
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const { searchParams } = new URL(request.url);
	const withParam = searchParams.get('with') ?? '';

	const include: Record<string, unknown> = {};
	if (withParam === 'stats' || withParam === 'full') {
		include._count = { select: { vendas: true, faturas: true } };
	}
	if (withParam === 'vendas' || withParam === 'full') {
		include.vendas = {
			orderBy: { dataSaida: 'desc' },
			take: 20,
			include: {
				itens: {
					include: { produto: { select: { nome: true, unidadeVenda: true } } },
				},
			},
		};
	}
	if (withParam === 'faturas' || withParam === 'full') {
		include.faturas = {
			orderBy: { dataEmissao: 'desc' },
			take: 20,
		};
	}

	const cliente = await prisma.cliente.findFirst({
		where: { id, companyId: ctx.companyId },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});
	if (!cliente) {
		return NextResponse.json(
			{ error: 'Cliente não encontrado' },
			{ status: 404 },
		);
	}

	// Pendências de pagamento (o que o cliente ainda deve). Cobre os dois casos:
	// 1) faturado e não pago  -> contas a receber ABERTA/PARCIAL
	// 2) entregue sem nota     -> vendas DESPACHADA ainda sem fatura
	if (withParam === 'full') {
		const [contas, vendasSemNota] = await Promise.all([
			prisma.contaReceber.findMany({
				where: {
					companyId: ctx.companyId,
					clienteId: id,
					status: { in: ['ABERTA', 'PARCIAL'] },
				},
				orderBy: { vencimento: 'asc' },
				include: { fatura: { select: { numeroNfe: true } } },
			}),
			prisma.venda.findMany({
				where: {
					companyId: ctx.companyId,
					clienteId: id,
					status: 'DESPACHADA',
					faturaId: null,
				},
				orderBy: { dataSaida: 'desc' },
				select: { id: true, dataSaida: true, valorEstimado: true },
			}),
		]);

		const hoje = new Date();
		hoje.setHours(0, 0, 0, 0);

		const contasReceber = contas.map((c) => ({
			id: c.id,
			valor: c.valor,
			valorPago: c.valorPago,
			restante: Number(c.valor) - Number(c.valorPago),
			vencimento: c.vencimento,
			status: c.status,
			numeroNfe: c.fatura?.numeroNfe ?? null,
			vencida: new Date(c.vencimento) < hoje,
		}));

		const faturadoTotal = contasReceber.reduce((a, c) => a + c.restante, 0);
		const vencidoTotal = contasReceber
			.filter((c) => c.vencida)
			.reduce((a, c) => a + c.restante, 0);
		const semNotaTotal = vendasSemNota.reduce(
			(a, v) => a + Number(v.valorEstimado),
			0,
		);

		return NextResponse.json({
			...cliente,
			pendencias: {
				faturadoTotal,
				vencidoTotal,
				semNotaTotal,
				total: faturadoTotal + semNotaTotal,
				contasReceber,
				vendasSemNota,
			},
		});
	}

	return NextResponse.json(cliente);
}

export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await prisma.cliente.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!existing) {
		return NextResponse.json(
			{ error: 'Cliente não encontrado' },
			{ status: 404 },
		);
	}

	const parsed = updateSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	// Limpa string vazia em email
	const data = { ...parsed.data };
	if (data.email === '') data.email = null;

	const cliente = await prisma.cliente.update({
		where: { id },
		data,
	});
	return NextResponse.json(cliente);
}

export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await prisma.cliente.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!existing) {
		return NextResponse.json(
			{ error: 'Cliente não encontrado' },
			{ status: 404 },
		);
	}

	await prisma.cliente.update({ where: { id }, data: { ativo: false } });
	return NextResponse.json({ ok: true });
}
