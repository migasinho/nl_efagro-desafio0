import { NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { saldoPorProduto } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * GET /api/estoque/atual
 * Estoque em tempo real por produto, lido do ledger:
 *  - bruto:      caixas a beneficiar (camada BRUTO)
 *  - disponivel: kg disponíveis para venda (camada BENEFICIADO)
 */
export async function GET() {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const [saldos, produtos] = await Promise.all([
		saldoPorProduto(ctx.companyId),
		prisma.produtoAgro.findMany({
			where: { companyId: ctx.companyId, ativo: true },
			select: {
				id: true,
				nome: true,
				categoria: true,
				unidadeCompra: true,
				unidadeVenda: true,
				estoqueMinimo: true,
			},
		}),
	]);

	const saldoById = new Map(saldos.map((s) => [s.produtoId, s]));

	const itens = produtos.map((p) => {
		const s = saldoById.get(p.id);
		const disponivel = s?.disponivel ?? 0;
		const bruto = s?.bruto ?? 0;
		return {
			produtoId: p.id,
			nome: p.nome,
			categoria: p.categoria,
			unidadeCompra: p.unidadeCompra,
			unidadeVenda: p.unidadeVenda,
			caixasABeneficiar: bruto,
			kgDisponivel: disponivel,
			estoqueMinimo: Number(p.estoqueMinimo),
			abaixoMinimo: disponivel < Number(p.estoqueMinimo),
		};
	});

	return NextResponse.json({ itens });
}
