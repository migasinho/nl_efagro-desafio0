import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

const schema = z
	.object({
		// como tratar a diferença (despachado - faturado) > 0
		tratamento: z.enum(['devolucao', 'perda']).default('devolucao'),
	})
	.optional();

/**
 * POST /api/faturas/:id/reconciliar
 * Compara, por produto, o que foi DESPACHADO (vendas vinculadas) com o que foi
 * FATURADO (romaneio do cliente). Para diferença > 0:
 *   - devolucao → a mercadoria voltou ao estoque: gera DEVOLUCAO (+kg BENEFICIADO)
 *   - perda     → a mercadoria não voltou (estragou): nenhum movimento (a baixa
 *                 já ocorreu no despacho via SAIDA_VENDA)
 * Divergência apenas de PREÇO não gera movimento de estoque.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const body = schema.safeParse(await request.json().catch(() => ({})));
	const tratamento = body.success
		? (body.data?.tratamento ?? 'devolucao')
		: 'devolucao';

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			itens: true,
			vendas: { include: { itens: true } },
		},
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}
	if (fatura.status !== 'RASCUNHO') {
		return NextResponse.json(
			{ error: 'Reconciliação só em fatura rascunho.' },
			{ status: 409 },
		);
	}

	// despachado por produto (vendas vinculadas)
	const despachado = new Map<string, number>();
	for (const v of fatura.vendas) {
		for (const it of v.itens) {
			despachado.set(
				it.produtoId,
				(despachado.get(it.produtoId) ?? 0) + Number(it.qtdKg),
			);
		}
	}
	// faturado por produto (romaneio)
	const faturado = new Map<string, number>();
	for (const it of fatura.itens) {
		faturado.set(
			it.produtoId,
			(faturado.get(it.produtoId) ?? 0) + Number(it.qtdKg),
		);
	}

	const unidadePorProduto = new Map<string, string>();
	const produtos = await prisma.produtoAgro.findMany({
		where: {
			companyId: ctx.companyId,
			id: { in: Array.from(despachado.keys()) },
		},
		select: { id: true, unidadeVenda: true },
	});
	for (const p of produtos) unidadePorProduto.set(p.id, p.unidadeVenda);

	const divergencias: Array<{
		produtoId: string;
		despachado: number;
		faturado: number;
		diferenca: number;
		acao: 'devolucao' | 'perda' | 'nenhuma';
	}> = [];

	await prisma.$transaction(async (tx) => {
		for (const [produtoId, qtdDespachada] of despachado) {
			const qtdFaturada = faturado.get(produtoId) ?? 0;
			const diff = qtdDespachada - qtdFaturada;
			if (diff <= 0.0001) {
				divergencias.push({
					produtoId,
					despachado: qtdDespachada,
					faturado: qtdFaturada,
					diferenca: diff,
					acao: 'nenhuma',
				});
				continue;
			}

			if (tratamento === 'devolucao') {
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId,
					camada: 'BENEFICIADO',
					tipo: 'DEVOLUCAO',
					quantidade: diff,
					unidade: unidadePorProduto.get(produtoId) ?? 'kg',
					origemTipo: 'fatura',
					origemId: fatura.id,
					usuarioId: ctx.session.userId,
					observacao: 'Reconciliação: diferença devolvida ao estoque',
				});
			}
			// perda → sem movimento (já saiu no despacho)

			divergencias.push({
				produtoId,
				despachado: qtdDespachada,
				faturado: qtdFaturada,
				diferenca: diff,
				acao: tratamento,
			});
		}
	});

	return NextResponse.json({ tratamento, divergencias });
}
