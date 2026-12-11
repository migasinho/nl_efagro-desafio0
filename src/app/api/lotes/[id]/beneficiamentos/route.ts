import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { type AgroContext, requireAgroContext } from '@/lib/agro-context';
import { getOrCreateTipoBandeja } from '@/lib/agro-codes';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

// tolerância acima de 100% de rendimento antes de exigir confirmação
// explícita — o fator de conversão é uma estimativa, então uma pequena
// margem é normal; além disso, o kg líquido provavelmente foi digitado
// errado (ex.: peso de bandeja em kg em vez de gramas).
const TOLERANCIA_RENDIMENTO = 1.05;

const itemSchema = z.object({
	loteId: z.string().min(1).optional(),
	produtoId: z.string().min(1).optional(),
	tipo: z.string().trim().min(1).optional(),
	tipoBandejaId: z.string().min(1).optional(),
	pesoBandejaG: z.number().positive().optional(),
	quantidadeBandejas: z.number().nonnegative().optional(),
	caixasConsumidas: z.number().nonnegative().optional(),
	kgLiquido: z.number().nonnegative().optional(),
});

const schema = z
	.object({
		caixasProcessadas: z
			.number()
			.positive('Informe as caixas processadas')
			.optional(),
		kgLiquidoGerado: z.number().nonnegative('Informe o kg líquido').optional(),
		// merma opcional: se não vier, é calculada como (caixas*fator - kgLiquido)
		kgMerma: z.number().nonnegative().optional(),
		data: z.string().datetime().optional(),
		funcionarioNome: z.string().trim().min(1).optional().nullable(),
		observacoes: z.string().optional().nullable(),
		// permite registrar acima do saldo a beneficiar (raro) com confirmação
		permitirExcedente: z.boolean().optional(),
		// permite registrar rendimento > 100% do bruto estimado (raro, mas pode
		// acontecer se o fator de conversão do lote estiver subestimado) com
		// confirmação explícita — sem isso, a rota bloqueia por engano de digitação
		confirmarRendimentoAtipico: z.boolean().optional(),
		// saída em bandejas por tipo/peso — cada linha pode vir de lote/produto diferente
		itens: z.array(itemSchema).optional(),
	})
	.superRefine((val, ctx) => {
		// caminho legacy (sem itens): exige caixas + kg (compatibilidade total)
		if (!val.itens || val.itens.length === 0) {
			if (val.caixasProcessadas === undefined) {
				ctx.addIssue({
					code: 'custom',
					path: ['caixasProcessadas'],
					message: 'Informe as caixas processadas',
				});
			}
			if (val.kgLiquidoGerado === undefined) {
				ctx.addIssue({
					code: 'custom',
					path: ['kgLiquidoGerado'],
					message: 'Informe o kg líquido',
				});
			}
		}
	});

/**
 * POST /api/lotes/:id/beneficiamentos
 * Registra uma sessão parcial de beneficiamento (Dor 1).
 *
 * Dois modos:
 *  - Legacy (sem `itens`): comporta exatamente como antes — usa o lote da URL,
 *    `caixasProcessadas`/`kgLiquidoGerado` do body, gera 2 movimentos (BRUTO −caixas,
 *    BENEFICIADO +kg) para o produto do lote e atualiza acumulados/status do lote.
 *  - Multi-item (com `itens`): cada linha é uma saída em bandeja (tipo/peso/quantidade),
 *    podendo vir de lote/produto diferentes. Gera movimentos por linha: BRUTO −caixas
 *    no lote da linha e BENEFICIADO +kg no produto/grade de saída. Atualiza cada lote
 *    tocado. Os totais da sessão (caixasProcessadas/kgLiquidoGerado/kgMerma) viram
 *    agregados da soma dos itens (mantidos para display/compatibilidade).
 *
 * A merma (perda de rendimento, em kg) é registrada nos acumulados do lote para
 * relatórios — não vira movimento no ledger (BRUTO é medido em caixas).
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;

	if (!data.itens || data.itens.length === 0) {
		// superRefine garante caixasProcessadas/kgLiquidoGerado presentes quando
		// não há itens — TS não enxerga o refinamento, por isso a asserção.
		return registrarLegacy(ctx, id, {
			caixasProcessadas: data.caixasProcessadas as number,
			kgLiquidoGerado: data.kgLiquidoGerado as number,
			kgMerma: data.kgMerma,
			data: data.data,
			funcionarioNome: data.funcionarioNome,
			observacoes: data.observacoes,
			permitirExcedente: data.permitirExcedente,
			confirmarRendimentoAtipico: data.confirmarRendimentoAtipico,
		});
	}
	return registrarComItens(ctx, id, { ...data, itens: data.itens });
}

/* ------------------------- caminho legacy (1 lote) ------------------------- */
async function registrarLegacy(
	ctx: AgroContext,
	id: string,
	data: {
		caixasProcessadas: number;
		kgLiquidoGerado: number;
		kgMerma?: number;
		data?: string;
		funcionarioNome?: string | null;
		observacoes?: string | null;
		permitirExcedente?: boolean;
		confirmarRendimentoAtipico?: boolean;
	},
) {
	const lote = await prisma.lote.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			produto: { select: { unidadeCompra: true, unidadeVenda: true } },
		},
	});
	if (!lote) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}
	if (lote.status === 'ENCERRADO') {
		return NextResponse.json(
			{ error: 'Lote encerrado não pode ser beneficiado' },
			{ status: 409 },
		);
	}

	const caixasABeneficiar =
		Number(lote.qtdCaixasRecebidas) - Number(lote.caixasBeneficiadas);
	if (data.caixasProcessadas > caixasABeneficiar && !data.permitirExcedente) {
		return NextResponse.json(
			{
				error: 'Caixas processadas excedem o saldo a beneficiar do lote.',
				caixasABeneficiar,
			},
			{ status: 409 },
		);
	}

	const kgBrutoConsumido = data.caixasProcessadas * Number(lote.fatorConversao);
	if (
		kgBrutoConsumido > 0 &&
		data.kgLiquidoGerado > kgBrutoConsumido * TOLERANCIA_RENDIMENTO &&
		!data.confirmarRendimentoAtipico
	) {
		return NextResponse.json(
			{
				error: `A conversão não bate: ${data.kgLiquidoGerado.toFixed(1)} kg líquido é mais do que o bruto estimado para ${data.caixasProcessadas} caixas (${kgBrutoConsumido.toFixed(1)} kg, fator ${Number(lote.fatorConversao).toFixed(2)} kg/cx). Confira o peso das linhas antes de confirmar.`,
				kgBrutoConsumido,
				kgLiquidoGerado: data.kgLiquidoGerado,
				rendimentoInvalido: true,
			},
			{ status: 409 },
		);
	}

	const mermaCalculada = Math.max(
		0,
		data.caixasProcessadas * Number(lote.fatorConversao) - data.kgLiquidoGerado,
	);
	const kgMerma = data.kgMerma ?? mermaCalculada;

	const result = await prisma.$transaction(async (tx) => {
		const beneficiamento = await tx.beneficiamento.create({
			data: {
				companyId: ctx.companyId,
				loteId: lote.id,
				data: data.data ? new Date(data.data) : undefined,
				caixasProcessadas: data.caixasProcessadas,
				kgLiquidoGerado: data.kgLiquidoGerado,
				kgMerma,
				funcionarioNome: data.funcionarioNome ?? null,
				usuarioId: ctx.session.userId,
				observacoes: data.observacoes ?? null,
			},
		});

		// BRUTO baixa em caixas
		await registrarMovimento(tx, {
			companyId: ctx.companyId,
			produtoId: lote.produtoId,
			loteId: lote.id,
			camada: 'BRUTO',
			tipo: 'BENEF_SAIDA_BRUTO',
			quantidade: -data.caixasProcessadas,
			unidade: lote.produto.unidadeCompra,
			origemTipo: 'beneficiamento',
			origemId: beneficiamento.id,
			usuarioId: ctx.session.userId,
		});

		// BENEFICIADO sobe em kg
		if (data.kgLiquidoGerado > 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BENEFICIADO',
				tipo: 'BENEF_ENTRADA_LIQ',
				quantidade: data.kgLiquidoGerado,
				unidade: lote.produto.unidadeVenda,
				origemTipo: 'beneficiamento',
				origemId: beneficiamento.id,
				usuarioId: ctx.session.userId,
			});
		}

		const novasCaixasBeneficiadas =
			Number(lote.caixasBeneficiadas) + data.caixasProcessadas;
		const saldoCaixas =
			Number(lote.qtdCaixasRecebidas) - novasCaixasBeneficiadas;

		const loteAtualizado = await tx.lote.update({
			where: { id: lote.id },
			data: {
				caixasBeneficiadas: novasCaixasBeneficiadas,
				kgBeneficiadoTotal:
					Number(lote.kgBeneficiadoTotal) + data.kgLiquidoGerado,
				kgMermaTotal: Number(lote.kgMermaTotal) + kgMerma,
				status: saldoCaixas <= 0 ? 'BENEFICIADO' : 'EM_BENEFICIAMENTO',
			},
		});

		return { beneficiamento, lote: loteAtualizado };
	});

	return NextResponse.json(result, { status: 201 });
}

/* --------------------- caminho multi-item (bandejas) --------------------- */
type ItemInput = z.infer<typeof itemSchema>;

async function registrarComItens(
	ctx: AgroContext,
	id: string,
	data: {
		caixasProcessadas?: number;
		kgLiquidoGerado?: number;
		kgMerma?: number;
		data?: string;
		funcionarioNome?: string | null;
		observacoes?: string | null;
		permitirExcedente?: boolean;
		confirmarRendimentoAtipico?: boolean;
		itens: ItemInput[];
	},
) {
	const itens = data.itens;

	// loteId efetivo de cada linha: o da linha, ou o lote da URL (primário).
	const loteIds = new Set<string>([id]);
	for (const it of itens) if (it.loteId) loteIds.add(it.loteId);

	const lotes = await prisma.lote.findMany({
		where: { id: { in: [...loteIds] }, companyId: ctx.companyId },
		include: {
			produto: { select: { unidadeCompra: true, unidadeVenda: true } },
		},
	});
	const lotesMap = new Map(lotes.map((l) => [l.id, l]));
	const lotePrimario = lotesMap.get(id);

	// produtoId de saída efetivo de cada linha: o da linha, ou o do lote da linha.
	const produtoIds = new Set<string>();
	for (const it of itens) {
		const lote = it.loteId ? lotesMap.get(it.loteId) : lotePrimario;
		produtoIds.add(it.produtoId ?? lote?.produtoId ?? '');
	}
	produtoIds.delete('');
	const produtos = await prisma.produtoAgro.findMany({
		where: { id: { in: [...produtoIds] } },
		select: { id: true, unidadeCompra: true, unidadeVenda: true },
	});
	const produtosMap = new Map(produtos.map((p) => [p.id, p]));

	// normaliza cada linha em valores resolvidos
	const linhas = itens.map((it) => {
		const loteId = it.loteId ?? id;
		const lote = lotesMap.get(loteId);
		const produtoId = it.produtoId ?? lote?.produtoId ?? '';
		const produto = produtosMap.get(produtoId);
		const kgLiquido =
			it.kgLiquido ??
			(it.quantidadeBandejas && it.pesoBandejaG
				? (Number(it.quantidadeBandejas) * Number(it.pesoBandejaG)) / 1000
				: 0);
		const caixasConsumidas = it.caixasConsumidas ?? 0;
		return {
			loteId,
			lote,
			produtoId,
			produto,
			tipo: it.tipo,
			pesoBandejaG: it.pesoBandejaG,
			tipoBandejaId: it.tipoBandejaId,
			quantidadeBandejas: it.quantidadeBandejas ?? 0,
			caixasConsumidas,
			kgLiquido,
		};
	});

	// validações de lote
	for (const ln of linhas) {
		if (!ln.lote) {
			return NextResponse.json(
				{ error: `Lote ${ln.loteId} não encontrado` },
				{ status: 404 },
			);
		}
		if (ln.caixasConsumidas > 0 && ln.lote.status === 'ENCERRADO') {
			return NextResponse.json(
				{
					error: `Lote ${ln.lote.codigo ?? ln.loteId} encerrado não pode ser beneficiado`,
				},
				{ status: 409 },
			);
		}
		if (!ln.produto) {
			return NextResponse.json(
				{
					error: `Produto de saída não encontrado para a linha "${ln.tipo ?? ''}"`,
				},
				{ status: 400 },
			);
		}
	}

	// total de kg de saída da sessão (soma das linhas; cai pro pesado informado se vazio)
	const kgLiquidoTotal =
		linhas.reduce((s, ln) => s + ln.kgLiquido, 0) || data.kgLiquidoGerado || 0;

	// consumo de BRUTO por lote:
	//  - lote primário (da URL): recebe as "caixas processadas" do topo (a entrada).
	//  - demais lotes: somam as caixas consumidas informadas em cada linha daquele lote
	//    (caso multi-lote — "amarela do lote A, B2 do lote B"). Linhas do lote primário
	//    NÃO trazem caixas próprias (consomem do topo) para evitar dupla contagem.
	//    (caso multi-lote — "amarela do lote A, B2 do lote B"). Linhas do lote primário
	//    NÃO trazem caixas próprias (consomem do topo) para evitar dupla contagem.
	const caixasPorLote = new Map<string, number>();
	let caixasSecundarias = 0;
	for (const ln of linhas) {
		if (ln.caixasConsumidas > 0 && ln.loteId !== id) {
			caixasSecundarias += ln.caixasConsumidas;
			caixasPorLote.set(
				ln.loteId,
				(caixasPorLote.get(ln.loteId) ?? 0) + ln.caixasConsumidas,
			);
		}
	}
	const caixasTopo = data.caixasProcessadas ?? 0;
	if (caixasTopo > 0 && lotePrimario) {
		caixasPorLote.set(id, (caixasPorLote.get(id) ?? 0) + caixasTopo);
	}

	// conservação de massa: não dá pra gerar kg de saída sem consumir caixas de entrada
	if (kgLiquidoTotal > 0 && caixasPorLote.size === 0) {
		return NextResponse.json(
			{ error: 'Informe as caixas processadas (entrada) para esta sessão.' },
			{ status: 400 },
		);
	}

	// kg produzido por lote (para atualizar kgBeneficiadoTotal/merma por lote e
	// validar rendimento) — calculado antes da validação abaixo, que precisa dele
	const kgPorLote = new Map<string, number>();
	for (const ln of linhas) {
		kgPorLote.set(ln.loteId, (kgPorLote.get(ln.loteId) ?? 0) + ln.kgLiquido);
	}

	// validação de excedente e de rendimento por lote
	for (const [loteId, caixas] of caixasPorLote) {
		const lote = lotesMap.get(loteId);
		if (!lote) continue;
		const caixasABeneficiar =
			Number(lote.qtdCaixasRecebidas) - Number(lote.caixasBeneficiadas);
		if (caixas > caixasABeneficiar && !data.permitirExcedente) {
			return NextResponse.json(
				{
					error: `Caixas processadas excedem o saldo a beneficiar do lote ${lote.codigo ?? loteId}.`,
					caixasABeneficiar,
					loteId,
				},
				{ status: 409 },
			);
		}

		const kgDoLote = kgPorLote.get(loteId) ?? 0;
		const kgBrutoConsumido = caixas * Number(lote.fatorConversao);
		if (
			kgBrutoConsumido > 0 &&
			kgDoLote > kgBrutoConsumido * TOLERANCIA_RENDIMENTO &&
			!data.confirmarRendimentoAtipico
		) {
			return NextResponse.json(
				{
					error: `A conversão não bate no lote ${lote.codigo ?? loteId}: ${kgDoLote.toFixed(1)} kg líquido é mais do que o bruto estimado para ${caixas} caixas (${kgBrutoConsumido.toFixed(1)} kg, fator ${Number(lote.fatorConversao).toFixed(2)} kg/cx). Confira o peso das linhas de bandeja antes de confirmar.`,
					kgBrutoConsumido,
					kgLiquido: kgDoLote,
					loteId,
					rendimentoInvalido: true,
				},
				{ status: 409 },
			);
		}
	}

	// totais da sessão (agregados)
	const caixasTotal = caixasTopo + caixasSecundarias;

	// merma: se informada global, usa; senão calcula por lote (caixas*fator - kg do lote)
	let kgMermaTotal: number;
	if (data.kgMerma !== undefined) {
		kgMermaTotal = data.kgMerma;
	} else {
		kgMermaTotal = 0;
		for (const [loteId, caixas] of caixasPorLote) {
			const lote = lotesMap.get(loteId);
			if (!lote) continue;
			const kgDoLote = kgPorLote.get(loteId) ?? 0;
			kgMermaTotal += Math.max(
				0,
				caixas * Number(lote.fatorConversao) - kgDoLote,
			);
		}
	}

	// reconciliação de kg (bandejas vs pesado) — só avisa, não bloqueia
	let observacoesFinal = data.observacoes ?? null;
	if (data.kgLiquidoGerado !== undefined) {
		const diff = Math.abs(data.kgLiquidoGerado - kgLiquidoTotal);
		if (diff > 0.05) {
			const nota = `Bandejas somam ${kgLiquidoTotal.toFixed(2)} kg; pesado informado ${data.kgLiquidoGerado.toFixed(2)} kg.`;
			observacoesFinal = observacoesFinal
				? `${observacoesFinal} | ${nota}`
				: nota;
		}
	}

	const result = await prisma.$transaction(async (tx) => {
		const tiposBandeja = new Map<string, string>();
		for (const ln of linhas) {
			if (ln.tipoBandejaId) {
				const existente = await tx.tipoBandeja.findFirst({ where: { id: ln.tipoBandejaId, companyId: ctx.companyId, ativo: true } });
				if (!existente) throw new Error('TIPO_BANDEJA_INVALIDO');
				tiposBandeja.set(`${ln.tipo}|${ln.pesoBandejaG}`, existente.id);
			} else if (ln.tipo && ln.pesoBandejaG) {
				const tipo = await getOrCreateTipoBandeja(tx, ctx.companyId, ln.tipo, Number(ln.pesoBandejaG));
				tiposBandeja.set(`${ln.tipo}|${ln.pesoBandejaG}`, tipo.id);
			}
		}
		const beneficiamento = await tx.beneficiamento.create({
			data: {
				companyId: ctx.companyId,
				loteId: lotePrimario?.id ?? null,
				data: data.data ? new Date(data.data) : undefined,
				caixasProcessadas: caixasTotal,
				kgLiquidoGerado: kgLiquidoTotal,
				kgMerma: kgMermaTotal,
				funcionarioNome: data.funcionarioNome ?? null,
				usuarioId: ctx.session.userId,
				observacoes: observacoesFinal,
			},
		});

		// movimentos por linha
		for (const ln of linhas) {
			await tx.beneficiamentoItem.create({
				data: {
					companyId: ctx.companyId,
					beneficiamentoId: beneficiamento.id,
					loteId: ln.lote?.id ?? null,
					produtoId: ln.produtoId || null,
					tipoBandejaId: tiposBandeja.get(`${ln.tipo}|${ln.pesoBandejaG}`) ?? null,
					tipo: ln.tipo ?? null,
					pesoBandejaG: ln.pesoBandejaG ?? null,
					quantidadeBandejas: ln.quantidadeBandejas,
					caixasConsumidas:
						ln.caixasConsumidas > 0 ? ln.caixasConsumidas : null,
					kgLiquido: ln.kgLiquido,
				},
			});

			// BRUTO por linha: só para lotes além do primário (o primário consome do topo)
			if (ln.caixasConsumidas > 0 && ln.lote && ln.loteId !== id) {
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId: ln.lote.produtoId,
					loteId: ln.lote.id,
					camada: 'BRUTO',
					tipo: 'BENEF_SAIDA_BRUTO',
					quantidade: -ln.caixasConsumidas,
					unidade: ln.lote.produto.unidadeCompra,
					origemTipo: 'beneficiamento',
					origemId: beneficiamento.id,
					usuarioId: ctx.session.userId,
				});
			}

			if (ln.kgLiquido > 0 && ln.produto) {
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId: ln.produtoId,
					loteId: ln.lote?.id ?? null,
					camada: 'BENEFICIADO',
					tipo: 'BENEF_ENTRADA_LIQ',
					quantidade: ln.kgLiquido,
					unidade: ln.produto.unidadeVenda,
					origemTipo: 'beneficiamento',
					origemId: beneficiamento.id,
					usuarioId: ctx.session.userId,
				});
			}
		}

		// BRUTO "do topo" no lote primário (a entrada principal da sessão)
		if (caixasTopo > 0 && lotePrimario) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lotePrimario.produtoId,
				loteId: lotePrimario.id,
				camada: 'BRUTO',
				tipo: 'BENEF_SAIDA_BRUTO',
				quantidade: -caixasTopo,
				unidade: lotePrimario.produto.unidadeCompra,
				origemTipo: 'beneficiamento',
				origemId: beneficiamento.id,
				usuarioId: ctx.session.userId,
			});
		}

		// atualização de cada lote tocado (BRUTO consumido)
		const lotesAtualizados: { id: string; status: string }[] = [];
		for (const [loteId, caixas] of caixasPorLote) {
			const lote = lotesMap.get(loteId);
			if (!lote) continue;
			const kgDoLote = kgPorLote.get(loteId) ?? 0;
			const mermaDoLote =
				data.kgMerma !== undefined
					? // quando a merma veio global, distribui proporcional ao kg do lote
						kgLiquidoTotal > 0
						? (kgDoLote / kgLiquidoTotal) * data.kgMerma
						: 0
					: Math.max(0, caixas * Number(lote.fatorConversao) - kgDoLote);

			const novasCaixasBeneficiadas = Number(lote.caixasBeneficiadas) + caixas;
			const saldoCaixas =
				Number(lote.qtdCaixasRecebidas) - novasCaixasBeneficiadas;

			const atualizado = await tx.lote.update({
				where: { id: lote.id },
				data: {
					caixasBeneficiadas: novasCaixasBeneficiadas,
					kgBeneficiadoTotal: Number(lote.kgBeneficiadoTotal) + kgDoLote,
					kgMermaTotal: Number(lote.kgMermaTotal) + mermaDoLote,
					status: saldoCaixas <= 0 ? 'BENEFICIADO' : 'EM_BENEFICIAMENTO',
				},
			});
			lotesAtualizados.push({ id: atualizado.id, status: atualizado.status });
		}

		return { beneficiamento, lotes: lotesAtualizados };
	});

	return NextResponse.json(result, { status: 201 });
}
