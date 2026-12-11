import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	nome: z.string().min(1, 'Nome é obrigatório'),
	categoria: z.string().optional().nullable(),
	unidadeCompra: z.string().default('caixa'),
	unidadeVenda: z.string().default('kg'),
	fatorConversao: z.number().nonnegative().default(0),
	estoqueMinimo: z.number().nonnegative().default(0),
	ativo: z.boolean().default(true),
});

// GET /api/produtos?ativo=true&q=texto&with=
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const ativoParam = searchParams.get('ativo');
	const q = searchParams.get('q')?.trim();
	const withParam = searchParams.get('with') ?? '';

	const include: Record<string, unknown> = {};
	if (withParam === 'full') {
		include._count = { select: { vendaItens: true, faturaItens: true, lotes: true } };
	}

	const produtos = await prisma.produtoAgro.findMany({
		where: {
			companyId: ctx.companyId,
			...(ativoParam != null ? { ativo: ativoParam === 'true' } : {}),
			...(q ? { nome: { contains: q, mode: 'insensitive' } } : {}),
		},
		orderBy: { nome: 'asc' },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});

	return NextResponse.json(produtos);
}

// POST /api/produtos
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const body = await request.json().catch(() => null);
	const parsed = createSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const produto = await prisma.produtoAgro.create({
		data: { companyId: ctx.companyId, ...parsed.data },
	});

	return NextResponse.json(produto, { status: 201 });
}
