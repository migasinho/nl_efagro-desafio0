import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento, saldoCamadaLote } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * POST /api/lotes/:id/encerrar
 * Encerra o lote. A sobra de caixas a beneficiar (saldo BRUTO do lote) vira PERDA.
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
	if (lote.status === 'ENCERRADO') {
		return NextResponse.json({ error: 'Lote já encerrado' }, { status: 409 });
	}

	const result = await prisma.$transaction(async (tx) => {
		const saldoBrutoCaixas = await saldoCamadaLote(
			ctx.companyId,
			lote.id,
			'BRUTO',
			tx,
		);

		// sobra de caixas (BRUTO) vira PERDA
		if (saldoBrutoCaixas > 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BRUTO',
				tipo: 'PERDA',
				quantidade: -saldoBrutoCaixas,
				unidade: lote.produto.unidadeCompra,
				origemTipo: 'lote',
				origemId: lote.id,
				usuarioId: ctx.session.userId,
				observacao: 'Encerramento de lote — sobra de caixas',
			});
		}

		const loteAtualizado = await tx.lote.update({
			where: { id: lote.id },
			data: { status: 'ENCERRADO' },
		});

		return { lote: loteAtualizado, caixasPerdidas: saldoBrutoCaixas };
	});

	return NextResponse.json(result);
}
