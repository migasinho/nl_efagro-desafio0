import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

// GET /api/faturas/:id — detalhe com itens e vendas vinculadas
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			cliente: true,
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } }, vendaItem: { include: { tipoBandeja: { select: { codigo: true, nome: true, pesoBandejaG: true } } } } },
			},
			vendas: {
				select: {
					id: true,
					dataSaida: true,
					status: true,
					valorEstimado: true,
				},
			},
			contasReceber: { include: { pagamentos: { orderBy: { createdAt: 'desc' } } } },
		},
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}
	return NextResponse.json(fatura);
}
