import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const schema = z
	.object({
		// Fatura já paga cuja NF-e foi cancelada: desfaz o recebimento registrado.
		estornarPagamentos: z.boolean().optional(),
	})
	.optional();

/**
 * POST /api/faturas/:id/cancelar
 * Cancela a fatura: desvincula as vendas (voltam a DESPACHADA, disponíveis para
 * novo faturamento) e remove a conta a receber. Não mexe no estoque.
 *
 * - NF-e autorizada (ou em cancelamento) bloqueia: cancele a nota antes.
 * - Fatura com pagamento só cancela com `estornarPagamentos` e se a NF-e já foi
 *   cancelada; os recebimentos registrados são desfeitos.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;
	const body = schema.safeParse(await request.json().catch(() => ({})));
	const estornar = body.success && body.data?.estornarPagamentos === true;

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			contasReceber: { include: { liquidacoes: true } },
			nfesEmitidas: { select: { status: true } },
		},
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}
	if (fatura.status === 'CANCELADA') {
		return NextResponse.json({ error: 'Fatura já cancelada' }, { status: 409 });
	}
	if (
		fatura.nfesEmitidas.some((n) =>
			['autorizada', 'cancelando', 'pendente', 'processando'].includes(
				n.status,
			),
		)
	) {
		return NextResponse.json(
			{
				error:
					'Esta fatura tem NF-e ativa. Cancele a nota fiscal antes de cancelar a fatura.',
			},
			{ status: 409 },
		);
	}
	const temLiquidacao = fatura.contasReceber.some(
		(c) =>
			Number(c.valorPago) > 0 ||
			Number(c.valorAbatido) > 0 ||
			c.liquidacoes.length > 0,
	);
	if (temLiquidacao) {
		const notaCancelada = fatura.nfesEmitidas.some(
			(n) => n.status === 'cancelada',
		);
		if (!estornar || !notaCancelada) {
			return NextResponse.json(
				{
					error: notaCancelada
						? 'Fatura com pagamento registrado: confirme o estorno do pagamento para cancelar.'
						: 'Fatura com liquidação registrada só pode ser cancelada depois do cancelamento da NF-e.',
					code: notaCancelada ? 'ESTORNO_NECESSARIO' : 'LIQUIDACAO',
				},
				{ status: 409 },
			);
		}
	}

	const atualizada = await prisma.$transaction(async (tx) => {
		await tx.venda.updateMany({
			where: { faturaId: id, companyId: ctx.companyId },
			data: { faturaId: null, status: 'DESPACHADA' },
		});
		if (temLiquidacao) {
			const contaIds = fatura.contasReceber.map((c) => c.id);
			await tx.liquidacaoContaReceber.deleteMany({
				where: { contaReceberId: { in: contaIds } },
			});
			await tx.$executeRawUnsafe(
				`INSERT INTO "NfeLog" ("id","company_id","fatura_id","acao","erro_mensagem")
				 VALUES ($1,$2,$3,$4,$5)`,
				crypto.randomUUID(),
				ctx.companyId,
				id,
				'estorno_pagamento_fatura',
				`Pagamentos estornados (R$ ${fatura.contasReceber
					.reduce((a, c) => a + Number(c.valorPago) + Number(c.valorAbatido), 0)
					.toFixed(2)}) ao cancelar fatura com NF-e cancelada`,
			);
		}
		await tx.contaReceber.deleteMany({ where: { faturaId: id } });
		return tx.fatura.update({
			where: { id },
			data: { status: 'CANCELADA' },
		});
	});

	return NextResponse.json(atualizada);
}
