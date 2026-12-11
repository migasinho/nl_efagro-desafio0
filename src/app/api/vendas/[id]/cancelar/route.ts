import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * POST /api/vendas/:id/cancelar
 * Cancela a venda. Se já estava DESPACHADA, gera DEVOLUCAO (+ kg) por item para
 * devolver o estoque (estorno compensatório — nunca apaga histórico).
 * Vendas já faturadas não podem ser canceladas por aqui.
 */
export async function POST(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const venda = await prisma.venda.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			itens: { include: { produto: { select: { unidadeVenda: true } } } },
		},
	});
	if (!venda) {
		return NextResponse.json(
			{ error: 'Venda não encontrada' },
			{ status: 404 },
		);
	}
	if (venda.status === 'CANCELADA') {
		return NextResponse.json({ error: 'Venda já cancelada' }, { status: 409 });
	}
	if (venda.status === 'FATURADA' || venda.status === 'FATURADA_PARCIAL') {
		return NextResponse.json(
			{ error: 'Venda já faturada não pode ser cancelada.' },
			{ status: 409 },
		);
	}

	const precisaEstornar = venda.status === 'DESPACHADA';

	const atualizada = await prisma.$transaction(async (tx) => {
		if (precisaEstornar) {
			for (const it of venda.itens) {
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId: it.produtoId,
					loteId: it.loteId,
					camada: 'BENEFICIADO',
					tipo: 'DEVOLUCAO',
					quantidade: Number(it.qtdKg), // + devolve ao estoque
					unidade: it.produto.unidadeVenda,
					origemTipo: 'venda',
					origemId: venda.id,
					usuarioId: ctx.session.userId,
					observacao: 'Cancelamento de venda despachada',
				});
			}
		}

		return tx.venda.update({
			where: { id: venda.id },
			data: { status: 'CANCELADA' },
		});
	});

	return NextResponse.json(atualizada);
}
