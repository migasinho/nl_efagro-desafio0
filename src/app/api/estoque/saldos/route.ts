import { NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { saldoPorProdutoELote } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * GET /api/estoque/saldos
 * Saldos por (produto, lote, camada) lidos do ledger — quebra por lote que a
 * `/api/estoque/atual` (agregado por produto) não traz. Mantém `/atual` intacto.
 *
 * Resposta: { produtos: [{ id, nome, categoria, fatorConversao,
 * unidadeCompra, unidadeVenda, estoqueMinimo,
 * lotes: [{ loteId, codigo, status, saldos:{BRUTO,BENEFICIADO} }],
 * avulso:{BRUTO,BENEFICIADO}, totalBruto, totalDisponivel, abaixoMinimo }] }
 */
export async function GET() {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const [saldos, produtos, lotes] = await Promise.all([
		saldoPorProdutoELote(ctx.companyId),
		prisma.produtoAgro.findMany({
			where: { companyId: ctx.companyId, ativo: true },
			select: {
				id: true,
				nome: true,
				categoria: true,
				fatorConversao: true,
				unidadeCompra: true,
				unidadeVenda: true,
				estoqueMinimo: true,
			},
		}),
		prisma.lote.findMany({
			where: { companyId: ctx.companyId },
			select: {
				id: true,
				produtoId: true,
				codigo: true,
				status: true,
			},
		}),
	]);

	// Agrupa saldos por produto → lote (ou null = avulso) → camada.
	const porProduto = new Map<
		string,
		Map<string | null, { BRUTO: number; BENEFICIADO: number }>
	>();
	for (const s of saldos) {
		const porLote = porProduto.get(s.produtoId) ?? new Map();
		const cams = porLote.get(s.loteId) ?? { BRUTO: 0, BENEFICIADO: 0 };
		cams[s.camada] = s.saldo;
		porLote.set(s.loteId, cams);
		porProduto.set(s.produtoId, porLote);
	}

	const loteById = new Map(lotes.map((l) => [l.id, l]));

	const itens = produtos.map((p) => {
		const porLote = porProduto.get(p.id) ?? new Map();
		const avulso = porLote.get(null) ?? { BRUTO: 0, BENEFICIADO: 0 };

		const lotesDoProduto: Array<{
			loteId: string;
			codigo: string | null;
			status: string;
			saldos: { BRUTO: number; BENEFICIADO: number };
		}> = [];
		let totalBruto = avulso.BRUTO;
		let totalDisponivel = avulso.BENEFICIADO;

		for (const [loteId, cams] of porLote) {
			if (loteId === null) continue;
			const l = loteById.get(loteId);
			if (!l || l.produtoId !== p.id) {
				// loteId de um lote de OUTRO produto — comum quando o
				// beneficiamento gera saída pra um produto diferente do lote
				// de matéria-prima (ex.: lote de BATATA BAROA ROÇA vira
				// bandejas de BATATA BAROA EMBALADA). Não é "o lote deste
				// produto", mas o saldo é real e não pode sumir da tela —
				// soma como avulso.
				avulso.BRUTO += cams.BRUTO;
				avulso.BENEFICIADO += cams.BENEFICIADO;
				totalBruto += cams.BRUTO;
				totalDisponivel += cams.BENEFICIADO;
				continue;
			}
			lotesDoProduto.push({
				loteId,
				codigo: l.codigo,
				status: l.status,
				saldos: cams,
			});
			totalBruto += cams.BRUTO;
			totalDisponivel += cams.BENEFICIADO;
		}

		lotesDoProduto.sort((a, b) =>
			(b.codigo ?? '').localeCompare(a.codigo ?? ''),
		);

		return {
			id: p.id,
			nome: p.nome,
			categoria: p.categoria,
			fatorConversao: Number(p.fatorConversao),
			unidadeCompra: p.unidadeCompra,
			unidadeVenda: p.unidadeVenda,
			estoqueMinimo: Number(p.estoqueMinimo),
			lotes: lotesDoProduto,
			avulso,
			totalBruto,
			totalDisponivel,
			abaixoMinimo: totalDisponivel < Number(p.estoqueMinimo),
		};
	});

	return NextResponse.json({ produtos: itens });
}
