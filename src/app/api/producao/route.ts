import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

/**
 * GET /api/producao?data=YYYY-MM-DD
 * Controle de Produção do Dia — agrega os beneficiamentos do dia numa grade
 * funcionário × tipo (produto), espelhando a folha de "Controle de Produção Diária".
 * Reaproveita os beneficiamentos já existentes (não cria subsistema novo).
 */
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const dataParam = searchParams.get('data'); // YYYY-MM-DD
	const base = dataParam ? new Date(`${dataParam}T00:00:00`) : new Date();
	if (Number.isNaN(base.getTime())) {
		return NextResponse.json({ error: 'Data inválida' }, { status: 400 });
	}
	const inicio = new Date(base);
	inicio.setHours(0, 0, 0, 0);
	const fim = new Date(inicio);
	fim.setDate(fim.getDate() + 1);

	const [beneficiamentos, produtos, funcionariosRaw, roster] =
		await Promise.all([
			prisma.beneficiamento.findMany({
				where: {
					companyId: ctx.companyId,
					data: { gte: inicio, lt: fim },
				},
				select: {
					id: true,
					funcionarioNome: true,
					caixasProcessadas: true,
					kgLiquidoGerado: true,
					lote: {
						select: {
							produtoId: true,
							produto: { select: { nome: true, categoria: true } },
						},
					},
					itens: {
						select: {
							tipo: true,
							pesoBandejaG: true,
							quantidadeBandejas: true,
							kgLiquido: true,
						},
					},
				},
			}),
			// colunas estáveis: todos os produtos ativos
			prisma.produtoAgro.findMany({
				where: { companyId: ctx.companyId, ativo: true },
				select: { id: true, nome: true, categoria: true },
				orderBy: { nome: 'asc' },
			}),
			// roster/autocomplete: nomes distintos já lançados (qualquer data)
			prisma.beneficiamento.findMany({
				where: { companyId: ctx.companyId, funcionarioNome: { not: null } },
				distinct: ['funcionarioNome'],
				select: { funcionarioNome: true },
				orderBy: { funcionarioNome: 'asc' },
			}),
			// quadro de funcionários cadastrados (aparecem sempre nas linhas)
			prisma.funcionario.findMany({
				where: { companyId: ctx.companyId, ativo: true },
				select: { nome: true },
				orderBy: { nome: 'asc' },
			}),
		]);

	// conhecidos = quadro cadastrado ∪ nomes já lançados em beneficiamentos
	const funcionariosConhecidos = [
		...new Set([
			...roster.map((r) => r.nome),
			...funcionariosRaw
				.map((f) => f.funcionarioNome)
				.filter((n): n is string => !!n),
		]),
	].sort((a, b) => a.localeCompare(b, 'pt-BR'));

	// tipo (coluna) = categoria do produto (fallback: nome). Agrupa produtos do mesmo
	// tipo numa coluna só — espelha a folha da cliente (Amarela/Brócolis/Branca/Vácuo).
	const tipoKeyDe = (nome?: string | null, categoria?: string | null) =>
		categoria?.trim() || nome?.trim() || '—';

	// colunas estáveis: tipos distintos dos produtos ativos (ordenado)
	const tiposMap = new Map<string, string>();
	for (const p of produtos) {
		const key = tipoKeyDe(p.nome, p.categoria);
		if (!tiposMap.has(key)) tiposMap.set(key, key);
	}
	const tipos = [...tiposMap.keys()]
		.sort((a, b) => a.localeCompare(b, 'pt-BR'))
		.map((key) => ({ key, nome: key }));

	// funcionários que aparecem no dia (mesmo sem histórico)
	const funcsDia = new Set<string>();
	// células: chave `${func}|||${tipoKey}`
	const celulasMap = new Map<
		string,
		{ funcionario: string; tipoKey: string; kg: number; caixas: number }
	>();
	let totalDiaKg = 0;
	let totalDiaCaixas = 0;

	for (const b of beneficiamentos) {
		const func = b.funcionarioNome ?? 'Sem funcionário';
		funcsDia.add(func);
		const tipoKey = tipoKeyDe(
			b.lote?.produto?.nome,
			b.lote?.produto?.categoria,
		);
		const kg = Number(b.kgLiquidoGerado);
		const caixas = Number(b.caixasProcessadas);
		const key = `${func}|||${tipoKey}`;
		const cur = celulasMap.get(key) ?? {
			funcionario: func,
			tipoKey,
			kg: 0,
			caixas: 0,
		};
		cur.kg += kg;
		cur.caixas += caixas;
		celulasMap.set(key, cur);
		totalDiaKg += kg;
		totalDiaCaixas += caixas;
	}

	// saída do dia em bandejas por tipo/peso (o que a cliente conta no barracão)
	const bandejasMap = new Map<
		string,
		{
			tipo: string;
			pesoBandejaG: number | null;
			quantidade: number;
			kg: number;
		}
	>();
	let totalBandejas = 0;
	for (const b of beneficiamentos) {
		for (const it of b.itens) {
			const tipo = (it.tipo ?? '—').trim() || '—';
			const peso = it.pesoBandejaG !== null ? Number(it.pesoBandejaG) : null;
			const key = `${tipo}|||${peso ?? ''}`;
			const qtd = Number(it.quantidadeBandejas);
			const kgIt = Number(it.kgLiquido);
			const cur = bandejasMap.get(key) ?? {
				tipo,
				pesoBandejaG: peso,
				quantidade: 0,
				kg: 0,
			};
			cur.quantidade += qtd;
			cur.kg += kgIt;
			bandejasMap.set(key, cur);
			totalBandejas += qtd;
		}
	}
	const bandejas = [...bandejasMap.values()].sort(
		(a, b) =>
			a.tipo.localeCompare(b.tipo, 'pt-BR') ||
			(a.pesoBandejaG ?? 0) - (b.pesoBandejaG ?? 0),
	);

	// roster final = conhecidos ∪ os do dia (ordenado)
	const funcionarios = [
		...new Set([...funcionariosConhecidos, ...funcsDia]),
	].sort((a, b) => a.localeCompare(b, 'pt-BR'));

	return NextResponse.json({
		data: inicio.toISOString(),
		funcionarios,
		funcionariosConhecidos,
		tipos, // colunas: { key, nome } — por tipo/categoria (lado entrada)
		celulas: [...celulasMap.values()],
		totalDiaKg,
		totalDiaCaixas,
		bandejas, // saída do dia: [{ tipo, pesoBandejaG, quantidade, kg }]
		totalBandejas,
	});
}
