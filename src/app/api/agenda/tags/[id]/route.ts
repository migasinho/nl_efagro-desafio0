import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const HEX = /^#[0-9a-fA-F]{6}$/;

const patchSchema = z.object({
	nome: z.string().min(1).max(40).optional(),
	cor: z.string().regex(HEX).optional(),
});

async function carregarTag(id: string, companyId: string, userId: string) {
	return prisma.tagAgenda.findFirst({ where: { id, companyId, userId } });
}

// PATCH /api/agenda/tags/[id]
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { id } = await params;
	const existente = await carregarTag(id, ctx.companyId, ctx.session.userId);
	if (!existente) {
		return NextResponse.json({ error: 'Tag não encontrada.' }, { status: 404 });
	}

	const parsed = patchSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	try {
		const tag = await prisma.tagAgenda.update({
			where: { id },
			data: parsed.data,
		});
		return NextResponse.json(tag);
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

// DELETE /api/agenda/tags/[id]
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { id } = await params;
	const existente = await carregarTag(id, ctx.companyId, ctx.session.userId);
	if (!existente) {
		return NextResponse.json({ error: 'Tag não encontrada.' }, { status: 404 });
	}

	await prisma.tagAgenda.delete({ where: { id } });
	return NextResponse.json({ ok: true });
}
