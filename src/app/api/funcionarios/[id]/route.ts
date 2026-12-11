import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

// DELETE /api/funcionarios/:id — remove do quadro (soft: ativo=false)
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const f = await prisma.funcionario.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!f) {
		return NextResponse.json(
			{ error: 'Funcionário não encontrado' },
			{ status: 404 },
		);
	}
	await prisma.funcionario.update({ where: { id }, data: { ativo: false } });
	return NextResponse.json({ ok: true });
}
