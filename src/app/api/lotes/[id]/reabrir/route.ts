import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * POST /api/lotes/:id/reabrir
 * Desfaz o encerramento de um lote (ex.: encerrado por engano). Estorna, via
 * AJUSTE, a PERDA registrada no encerramento (sobra de caixas virou perda) e
 * recalcula o status do lote a partir do que já foi beneficiado — nunca edita
 * saldo diretamente (ver docs/planejamento.md §7).
 */
export async function POST(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const lote = await prisma.lote.findFirst({
		where: { id, companyId: ctx.companyId },
		include: { produto: { select: { unidadeCompra: true } } },
	});
	if (!lote) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}
	if (lote.status !== 'ENCERRADO') {
		return NextResponse.json(
			{ error: 'Lote não está encerrado' },
			{ status: 409 },
		);
	}

	const result = await prisma.$transaction(async (tx) => {
		// soma tudo que foi registrado como PERDA no(s) encerramento(s) deste lote
		const perdas = await tx.movimentacaoEstoque.aggregate({
			where: {
				companyId: ctx.companyId,
				loteId: lote.id,
				camada: 'BRUTO',
				tipo: 'PERDA',
				origemTipo: 'lote',
				origemId: lote.id,
			},
			_sum: { quantidade: true },
		});
		const totalPerdido = Math.abs(Number(perdas._sum.quantidade ?? 0));

		if (totalPerdido > 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BRUTO',
				tipo: 'AJUSTE',
				quantidade: totalPerdido,
				unidade: lote.produto.unidadeCompra,
				origemTipo: 'ajuste',
				origemId: lote.id,
				usuarioId: ctx.session.userId,
				observacao: 'Reabertura de lote — estorna a perda do encerramento',
			});
		}

		const caixasABeneficiar =
			Number(lote.qtdCaixasRecebidas) - Number(lote.caixasBeneficiadas);
		const novoStatus =
			Number(lote.caixasBeneficiadas) <= 0
				? 'RECEBIDO'
				: caixasABeneficiar > 0
					? 'EM_BENEFICIAMENTO'
					: 'BENEFICIADO';

		const loteAtualizado = await tx.lote.update({
			where: { id: lote.id },
			data: { status: novoStatus },
		});

		return { lote: loteAtualizado, caixasRestauradas: totalPerdido };
	});

	return NextResponse.json(result);
}
