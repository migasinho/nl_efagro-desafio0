import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const HEX = /^#[0-9a-fA-F]{6}$/;

const createSchema = z.object({
	nome: z.string().min(1, 'Nome obrigatório').max(40),
	cor: z.string().regex(HEX, 'Cor inválida'),
});

// GET /api/agenda/tags — lista tags do usuário.
export async function GET(_request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const tags = await prisma.tagAgenda.findMany({
		where: { companyId: ctx.companyId, userId: ctx.session.userId },
		orderBy: { nome: 'asc' },
	});

	return NextResponse.json({ tags });
}

// POST /api/agenda/tags — cria tag.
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

	try {
		const tag = await prisma.tagAgenda.create({
			data: {
				companyId: ctx.companyId,
				userId: ctx.session.userId,
				nome: parsed.data.nome,
				cor: parsed.data.cor,
			},
		});
		return NextResponse.json(tag, { status: 201 });
	} catch (err: unknown) {
		if (
			err &&
			typeof err === 'object' &&
			'code' in err &&
			(err as { code: string }).code === 'P2002'
		) {
			return NextResponse.json(
				{ error: 'Já existe uma tag com esse nome.' },
				{ status: 409 },
			);
		}
		throw err;
	}
}
