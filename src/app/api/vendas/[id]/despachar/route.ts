import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento, saldoDisponivel } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

const schema = z
	.object({ permitirNegativo: z.boolean().optional() })
	.optional();

/**
 * POST /api/vendas/:id/despachar
 * Confirma a saída física da mercadoria. Gera UM movimento SAIDA_VENDA por item
 * (camada BENEFICIADO, − kg). Baixa o estoque exatamente uma vez (Dor 2/3).
 * A emissão da nota (depois) NÃO mexe no estoque.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const body = schema.safeParse(await request.json().catch(() => ({})));
	const permitirNegativo = body.success ? !!body.data?.permitirNegativo : false;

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
	if (venda.status !== 'RASCUNHO') {
		return NextResponse.json(
			{ error: `Venda não pode ser despachada (status ${venda.status}).` },
			{ status: 409 },
		);
	}

	// soma necessária por produto
	const necessarioPorProduto = new Map<string, number>();
	for (const it of venda.itens) {
		necessarioPorProduto.set(
			it.produtoId,
			(necessarioPorProduto.get(it.produtoId) ?? 0) + Number(it.qtdKg),
		);
	}

	// valida disponível (a menos que override)
	if (!permitirNegativo) {
		const insuficientes: Array<{
			produtoId: string;
			disponivel: number;
			necessario: number;
		}> = [];
		for (const [produtoId, necessario] of necessarioPorProduto) {
			const disponivel = await saldoDisponivel(ctx.companyId, produtoId);
			if (disponivel < necessario) {
				insuficientes.push({ produtoId, disponivel, necessario });
			}
		}
		if (insuficientes.length > 0) {
			return NextResponse.json(
				{
					error: 'Estoque disponível insuficiente para despachar.',
					insuficientes,
					override: 'Reenvie com { permitirNegativo: true } para confirmar.',
				},
				{ status: 409 },
			);
		}
	}

	const atualizada = await prisma.$transaction(async (tx) => {
		for (const it of venda.itens) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: it.produtoId,
				loteId: it.loteId,
				camada: 'BENEFICIADO',
				tipo: 'SAIDA_VENDA',
				quantidade: -Number(it.qtdKg),
				unidade: it.produto.unidadeVenda,
				origemTipo: 'venda',
				origemId: venda.id,
				usuarioId: ctx.session.userId,
			});
		}

		return tx.venda.update({
			where: { id: venda.id },
			data: { status: 'DESPACHADA' },
			include: { itens: true },
		});
	});

	return NextResponse.json(atualizada);
}
