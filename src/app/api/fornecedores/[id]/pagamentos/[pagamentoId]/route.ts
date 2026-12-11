import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

// DELETE /api/fornecedores/:id/pagamentos/:pagamentoId — desfaz um pagamento
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string; pagamentoId: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id, pagamentoId } = await params;

	const pagamento = await prisma.fornecedorPagamento.findFirst({
		where: { id: pagamentoId, fornecedorId: id, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!pagamento) {
		return NextResponse.json(
			{ error: 'Pagamento não encontrado' },
			{ status: 404 },
		);
	}

	await prisma.fornecedorPagamento.delete({ where: { id: pagamentoId } });
	return NextResponse.json({ ok: true });
}
