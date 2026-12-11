import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { nextClienteCodigo } from '@/lib/agro-codes';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	nome: z.string().min(1, 'Nome é obrigatório'),
	cnpj: z.string().optional().nullable(),
	cpf: z.string().optional().nullable(),
	tipoPessoa: z.enum(['F', 'J']).optional().nullable(),
	inscricaoEstadual: z.string().optional().nullable(),
	inscricaoMunicipal: z.string().optional().nullable(),
	telefone: z.string().optional().nullable(),
	email: z.string().email().optional().nullable().or(z.literal('')),
	cep: z.string().optional().nullable(),
	logradouro: z.string().optional().nullable(),
	numero: z.string().optional().nullable(),
	complemento: z.string().optional().nullable(),
	bairro: z.string().optional().nullable(),
	municipio: z.string().optional().nullable(),
	uf: z.string().length(2).optional().nullable(),
	codigoMunicipio: z.string().length(7).optional().nullable(),
	indicadorContribuinteICMS: z
		.enum(['NaoContribuinte', 'ContribuinteICMS', 'ContribuinteIsento'])
		.optional()
		.nullable(),
	suframa: z.string().optional().nullable(),
	prazoPagamentoDias: z.number().int().nonnegative().default(0),
	cicloFaturamento: z
		.enum(['avulso', 'semanal', 'quinzenal', 'mensal'])
		.default('avulso'),
	faturaPorRomaneio: z.boolean().default(false),
	ativo: z.boolean().default(true),
});

// GET /api/clientes?q=&with=
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const q = searchParams.get('q')?.trim();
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
					include: { produto: { select: { nome: true } } },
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

	const clientes = await prisma.cliente.findMany({
		where: {
			companyId: ctx.companyId,
			...(q
				? {
						OR: [
							{ nome: { contains: q, mode: 'insensitive' } },
							...(Number.isInteger(Number(q)) && Number(q) > 0
								? [{ codigo: Number(q) }]
								: []),
						],
					}
				: {}),
		},
		orderBy: { nome: 'asc' },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});
	return NextResponse.json(clientes);
}

// POST /api/clientes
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

	// Limpa string vazia em email (z.string().email não aceita "")
	const data = { ...parsed.data };
	if (data.email === '') data.email = null;

	const cliente = await prisma.$transaction(async (tx) => {
		const codigo = await nextClienteCodigo(tx, ctx.companyId);
		return tx.cliente.create({
			data: { companyId: ctx.companyId, codigo, ...data },
		});
	});
	return NextResponse.json(cliente, { status: 201 });
}
