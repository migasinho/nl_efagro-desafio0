import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	nome: z.string().min(1, 'Nome é obrigatório'),
	documento: z.string().optional().nullable(),
	ativo: z.boolean().default(true),
});

// GET /api/fornecedores?q=&with=
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const q = searchParams.get('q')?.trim();
	const withParam = searchParams.get('with') ?? '';

	const include: Record<string, unknown> = {};
	if (withParam === 'lotes' || withParam === 'full') {
		include.lotes = {
			orderBy: { dataRecebimento: 'desc' },
			take: 50,
			include: { produto: { select: { nome: true, unidadeVenda: true } } },
		};
	}

	const fornecedores = await prisma.fornecedor.findMany({
		where: {
			companyId: ctx.companyId,
			...(q ? { nome: { contains: q, mode: 'insensitive' } } : {}),
		},
		orderBy: { nome: 'asc' },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});
	return NextResponse.json(fornecedores);
}

// POST /api/fornecedores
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

	const fornecedor = await prisma.fornecedor.create({
		data: { companyId: ctx.companyId, ...parsed.data },
	});
	return NextResponse.json(fornecedor, { status: 201 });
}
