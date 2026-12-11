import { NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { saldoPorProduto } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * GET /api/dashboard — KPIs do agro em tempo real (Dor 3).
 * Responde literalmente "quanto tenho e quanto fiz".
 */
export async function GET() {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const companyId = ctx.companyId;

	const inicioMes = new Date();
	inicioMes.setDate(1);
	inicioMes.setHours(0, 0, 0, 0);
	const hoje = new Date();
	hoje.setHours(0, 0, 0, 0);

	const [
		saldos,
		produtos,
		lotesAgg,
		vendasPendentes,
		faturasMes,
		contas,
		lotesComPreco,
		pagamentosAgg,
	] = await Promise.all([
		saldoPorProduto(companyId),
		prisma.produtoAgro.findMany({
			where: { companyId, ativo: true },
			select: { id: true, nome: true, estoqueMinimo: true },
		}),
		prisma.lote.aggregate({
			where: { companyId },
			_sum: {
				kgBrutoEstimado: true,
				kgBeneficiadoTotal: true,
				kgMermaTotal: true,
			},
		}),
		prisma.venda.findMany({
			where: { companyId, status: 'DESPACHADA', faturaId: null },
			select: { valorEstimado: true },
		}),
		prisma.fatura.findMany({
			where: {
				companyId,
				status: { in: ['EMITIDA', 'PAGA'] },
				dataEmissao: { gte: inicioMes },
			},
			select: { valorTotal: true },
		}),
		prisma.contaReceber.findMany({
			where: { companyId, status: { in: ['ABERTA', 'PARCIAL'] } },
			select: { valor: true, valorPago: true, valorAbatido: true, vencimento: true },
		}),
		// investido em compras = soma(precoCaixa × caixas) dos lotes com preço
		prisma.lote.findMany({
			where: { companyId, precoCaixa: { not: null } },
			select: { precoCaixa: true, qtdCaixasRecebidas: true },
		}),
		// total já pago aos fornecedores
		prisma.fornecedorPagamento.aggregate({
			where: { companyId },
			_sum: { valor: true },
		}),
	]);

	const produtoById = new Map(produtos.map((p) => [p.id, p]));

	const estoquePorProduto = saldos
		.map((s) => {
			const p = produtoById.get(s.produtoId);
			return {
				produtoId: s.produtoId,
				nome: p?.nome ?? '—',
				caixasABeneficiar: s.bruto,
				kgDisponivel: s.disponivel,
				estoqueMinimo: p ? Number(p.estoqueMinimo) : 0,
				abaixoMinimo: p ? s.disponivel < Number(p.estoqueMinimo) : false,
			};
		})
		.filter((x) => produtoById.has(x.produtoId));

	const kgDisponivelTotal = estoquePorProduto.reduce(
		(a, x) => a + x.kgDisponivel,
		0,
	);
	const caixasABeneficiarTotal = estoquePorProduto.reduce(
		(a, x) => a + x.caixasABeneficiar,
		0,
	);
	const vendidoNaoFaturado = vendasPendentes.reduce(
		(a, v) => a + Number(v.valorEstimado),
		0,
	);
	const faturadoMes = faturasMes.reduce((a, f) => a + Number(f.valorTotal), 0);
	const investidoCompras = lotesComPreco.reduce(
		(a, l) => a + Number(l.precoCaixa) * Number(l.qtdCaixasRecebidas),
		0,
	);
	const pagoFornecedores = Number(pagamentosAgg._sum.valor ?? 0);
	const aPagarFornecedores = Math.max(0, investidoCompras - pagoFornecedores);

	let aReceber = 0;
	let vencidas = 0;
	for (const c of contas) {
		const restante = Number(c.valor) - Number(c.valorPago) - Number(c.valorAbatido);
		aReceber += restante;
		if (new Date(c.vencimento) < hoje) vencidas += restante;
	}

	// funil de estoque (em kg, aproximado)
	const kgRecebido = Number(lotesAgg._sum.kgBrutoEstimado ?? 0);
	const kgBeneficiado = Number(lotesAgg._sum.kgBeneficiadoTotal ?? 0);
	const kgMerma = Number(lotesAgg._sum.kgMermaTotal ?? 0);

	return NextResponse.json({
		kpis: {
			kgDisponivelTotal,
			caixasABeneficiarTotal,
			investidoCompras,
			aPagarFornecedores,
			vendidoNaoFaturado,
			faturadoMes,
			aReceber,
			vencidas,
		},
		funil: {
			recebido: kgRecebido,
			beneficiado: kgBeneficiado,
			merma: kgMerma,
			disponivel: kgDisponivelTotal,
		},
		estoquePorProduto,
	});
}
