import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const inicio = searchParams.get('inicio');
		const fim = searchParams.get('fim');

		if (!inicio || !fim) {
			return NextResponse.json(
				{ error: 'Período inicial e final são obrigatórios.' },
				{ status: 400 },
			);
		}

		// Garantir que as datas sejam tratadas corretamente no timezone local
		const dataInicio = new Date(inicio);
		dataInicio.setHours(0, 0, 0, 0); // Início do dia no timezone local

		const dataFim = new Date(fim);
		dataFim.setHours(23, 59, 59, 999); // Fim do dia no timezone local

		// Buscar pagamentos agendados no período
		const pagamentosAgendados = await prisma.pagamentoAgendado.findMany({
			where: {
				dataVencimento: {
					gte: dataInicio,
					lte: dataFim,
				},
			},
			orderBy: { dataVencimento: 'asc' },
		});

		// Buscar pagamentos a fornecedores no período
		const pagamentosFornecedores = await prisma.pagamentoFornecedor.findMany({
			where: {
				dataPagamento: {
					gte: dataInicio,
					lte: dataFim,
				},
			},
			orderBy: { dataPagamento: 'desc' },
		});

		// Buscar custos no período
		const custos = await prisma.custos.findMany({
			where: {
				dataVencimento: {
					gte: dataInicio,
					lte: dataFim,
				},
			},
			orderBy: { dataVencimento: 'desc' },
		});

		// Buscar entradas financeiras no período (transações de entrada — tipo 1)
		const entradasTransacoes = await prisma.transacoes.findMany({
			where: {
				tipo: 1,
				criado: {
					gte: dataInicio,
					lte: dataFim,
				},
			},
			orderBy: { criado: 'desc' },
		});

		// Calcular totais
		const totalEntradas = entradasTransacoes.reduce(
			(acc, t) => acc + Number(t.valor || 0),
			0,
		);
		const totalSaidas =
			pagamentosFornecedores.reduce((acc, p) => acc + Number(p.valor || 0), 0) +
			custos
				.filter((c) => c.status === 'pago')
				.reduce((acc, c) => acc + Number(c.valor || 0), 0);

		const totalAgendado = pagamentosAgendados
			.filter((p) => p.status === 'agendado')
			.reduce((acc, p) => acc + Number(p.valor || 0), 0);

		// Agrupar por categorias
		const custosPorCategoria = custos.reduce(
			(acc, custo) => {
				const cat = custo.categoria || 'Outros';
				if (!acc[cat]) {
					acc[cat] = { total: 0, itens: [] };
				}
				acc[cat].total += Number(custo.valor || 0);
				acc[cat].itens.push(custo);
				return acc;
			},
			{} as Record<string, { total: number; itens: any[] }>,
		);

		const pagamentosPorMetodo = [
			...pagamentosFornecedores,
			...custos.filter((c) => c.status === 'pago'),
		].reduce(
			(acc, item) => {
				const metodo = (item as any).metodo || 'Não informado';
				if (!acc[metodo]) {
					acc[metodo] = 0;
				}
				acc[metodo] += Number((item as any).valor || 0);
				return acc;
			},
			{} as Record<string, number>,
		);

		return NextResponse.json(
			{
				periodo: {
					inicio: dataInicio.toISOString(),
					fim: dataFim.toISOString(),
				},
				resumo: {
					totalEntradas,
					totalSaidas,
					saldoTotal: totalEntradas - totalSaidas,
					totalAgendado,
				},
				entradas: {
					total: totalEntradas,
					quantidade: entradasTransacoes.length,
					pedidos: entradasTransacoes.map((t) => ({
						id: t.id,
						data: t.criado,
						valor: Number(t.valor || 0),
						statusPagamento: t.status,
						cliente: t.categoria || 'Não informado',
					})),
				},
				saidas: {
					total: totalSaidas,
					quantidade:
						pagamentosFornecedores.length +
						custos.filter((c) => c.status === 'pago').length,
					pagamentosFornecedores,
					custos: custos.filter((c) => c.status === 'pago'),
				},
				agendados: {
					total: totalAgendado,
					quantidade: pagamentosAgendados.filter((p) => p.status === 'agendado')
						.length,
					itens: pagamentosAgendados.filter((p) => p.status === 'agendado'),
				},
				custosPorCategoria,
				pagamentosPorMetodo,
			},
			{ status: 200 },
		);
	} catch (error) {
		console.error('[GET /financeiro/relatorio]', error);
		return NextResponse.json(
			{ error: 'Falha ao gerar relatório.' },
			{ status: 500 },
		);
	}
}
