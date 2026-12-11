import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

// tolerância acima de 100% de rendimento antes de exigir confirmação explícita
// (mesma regra do POST /api/lotes/:id/beneficiamentos)
const TOLERANCIA_RENDIMENTO = 1.05;

const itemSchema = z.object({
	tipo: z.string().trim().min(1).optional(),
	pesoBandejaG: z.number().positive().optional(),
	quantidadeBandejas: z.number().nonnegative().optional(),
	produtoId: z.string().min(1).optional(),
	kgLiquido: z.number().nonnegative().optional(),
});

const schema = z.object({
	produtoId: z.string().min(1, 'Produto é obrigatório'),
	caixasProcessadas: z.number().positive('Informe as caixas processadas'),
	kgLiquidoGerado: z.number().nonnegative().optional(),
	kgMerma: z.number().nonnegative().optional(),
	data: z.string().datetime().optional(),
	funcionarioNome: z.string().trim().min(1).optional().nullable(),
	observacoes: z.string().optional().nullable(),
	permitirExcedente: z.boolean().optional(),
	confirmarRendimentoAtipico: z.boolean().optional(),
	// bandejas de saída — cada linha vira estoque beneficiado no produto escolhido
	itens: z.array(itemSchema).optional(),
});

/**
 * POST /api/beneficiamentos
 * Beneficiamento FIFO por PRODUTO — resolve o caso em que as caixas de vários
 * lotes/fornecedores estão fisicamente misturadas e não dá pra separar de quem
 * é cada caixa.
 *
 * A usuária informa só o produto cru (ex.: BATATA BAROA ROÇA) e o TOTAL de
 * caixas processadas. O sistema consome dos lotes abertos daquele produto do
 * mais antigo pro mais novo (FIFO), atravessando fornecedores sozinho, e
 * distribui kg líquido/merma proporcional ao bruto de cada lote — assim cada
 * fornecedor recebe sua parte de rendimento/merma automaticamente.
 *
 * (O endpoint per-lote `/api/lotes/:id/beneficiamentos` continua existindo pra
 * quem quer beneficiar um lote específico.)
 */
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;

	const produto = await prisma.produtoAgro.findFirst({
		where: { id: data.produtoId, companyId: ctx.companyId },
		select: { id: true, unidadeCompra: true, unidadeVenda: true },
	});
	if (!produto) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}

	// lotes abertos do produto, mais antigos primeiro (FIFO por data de recebimento)
	const lotesAbertos = await prisma.lote.findMany({
		where: {
			companyId: ctx.companyId,
			produtoId: data.produtoId,
			status: { not: 'ENCERRADO' },
		},
		orderBy: { dataRecebimento: 'asc' },
	});
	const comSaldo = lotesAbertos
		.map((l) => ({
			lote: l,
			saldo: Number(l.qtdCaixasRecebidas) - Number(l.caixasBeneficiadas),
			fator: Number(l.fatorConversao),
		}))
		.filter((x) => x.saldo > 0);

	if (comSaldo.length === 0) {
		return NextResponse.json(
			{ error: 'Nenhum lote aberto desse produto para beneficiar.' },
			{ status: 409 },
		);
	}

	const totalDisponivel = comSaldo.reduce((a, x) => a + x.saldo, 0);
	if (data.caixasProcessadas > totalDisponivel && !data.permitirExcedente) {
		return NextResponse.json(
			{
				error: `Caixas processadas excedem o total a beneficiar do produto (máx. ${fmtNum(
					totalDisponivel,
				)}).`,
				caixasABeneficiar: totalDisponivel,
			},
			{ status: 409 },
		);
	}

	// espalha as caixas processadas FIFO: enche o lote mais antigo, passa pro
	// próximo, e joga o excedente (se houver) no último lote
	const consumo: Array<{ loteId: string; caixas: number; fator: number }> = [];
	let restante = data.caixasProcessadas;
	for (let i = 0; i < comSaldo.length && restante > 0; i++) {
		const x = comSaldo[i];
		const ehUltimo = i === comSaldo.length - 1;
		// no último lote, absorve todo o restante (permite excedente confirmado)
		const caixas = ehUltimo ? restante : Math.min(restante, x.saldo);
		if (caixas > 0) {
			consumo.push({ loteId: x.lote.id, caixas, fator: x.fator });
			restante -= caixas;
		}
	}

	// kg líquido total = soma das bandejas (cai pro pesado informado se vazio)
	const itens = data.itens ?? [];
	const kgLiquidoTotal =
		itens.reduce((s, it) => {
			const kg =
				it.kgLiquido ??
				(it.quantidadeBandejas && it.pesoBandejaG
					? (it.quantidadeBandejas * it.pesoBandejaG) / 1000
					: 0);
			return s + kg;
		}, 0) ||
		data.kgLiquidoGerado ||
		0;

	// bruto estimado de cada lote consumido (caixas × fator do lote)
	const brutoTotal = consumo.reduce((a, c) => a + c.caixas * c.fator, 0);

	// guarda de rendimento: kg de saída não pode passar de ~105% do bruto
	if (
		brutoTotal > 0 &&
		kgLiquidoTotal > brutoTotal * TOLERANCIA_RENDIMENTO &&
		!data.confirmarRendimentoAtipico
	) {
		return NextResponse.json(
			{
				error: `A conversão não bate: ${kgLiquidoTotal.toFixed(1)} kg líquido é mais do que o bruto estimado para ${data.caixasProcessadas} caixas (${brutoTotal.toFixed(1)} kg). Confira o peso das linhas antes de confirmar.`,
				kgBrutoConsumido: brutoTotal,
				kgLiquidoGerado: kgLiquidoTotal,
				rendimentoInvalido: true,
			},
			{ status: 409 },
		);
	}

	// atribuição por lote: kg proporcional ao bruto do lote; merma = bruto − kg
	const porLote = consumo.map((c) => {
		const bruto = c.caixas * c.fator;
		const kg = brutoTotal > 0 ? (kgLiquidoTotal * bruto) / brutoTotal : 0;
		// se merma global veio, distribui proporcional; senão bruto − kg
		const merma =
			data.kgMerma !== undefined
				? brutoTotal > 0
					? (bruto / brutoTotal) * data.kgMerma
					: 0
				: Math.max(0, bruto - kg);
		return { ...c, bruto, kg, merma };
	});

	const loteById = new Map(comSaldo.map((x) => [x.lote.id, x.lote]));

	const result = await prisma.$transaction(async (tx) => {
		const beneficiamento = await tx.beneficiamento.create({
			data: {
				companyId: ctx.companyId,
				loteId: consumo[0]?.loteId ?? null,
				data: data.data ? new Date(data.data) : undefined,
				caixasProcessadas: data.caixasProcessadas,
				kgLiquidoGerado: kgLiquidoTotal,
				kgMerma: porLote.reduce((a, c) => a + c.merma, 0),
				funcionarioNome: data.funcionarioNome ?? null,
				usuarioId: ctx.session.userId,
				observacoes: data.observacoes ?? null,
			},
		});

		// bandejas de saída (BENEFICIADO +kg no produto de cada linha)
		for (const it of itens) {
			const kg =
				it.kgLiquido ??
				(it.quantidadeBandejas && it.pesoBandejaG
					? (it.quantidadeBandejas * it.pesoBandejaG) / 1000
					: 0);
			const produtoSaidaId = it.produtoId ?? data.produtoId;
			await tx.beneficiamentoItem.create({
				data: {
					companyId: ctx.companyId,
					beneficiamentoId: beneficiamento.id,
					loteId: consumo[0]?.loteId ?? null,
					produtoId: produtoSaidaId,
					tipo: it.tipo ?? null,
					pesoBandejaG: it.pesoBandejaG ?? null,
					quantidadeBandejas: it.quantidadeBandejas ?? 0,
					kgLiquido: kg,
				},
			});
			if (kg > 0) {
				const prodSaida = await tx.produtoAgro.findFirst({
					where: { id: produtoSaidaId, companyId: ctx.companyId },
					select: { unidadeVenda: true },
				});
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId: produtoSaidaId,
					loteId: consumo[0]?.loteId ?? null,
					camada: 'BENEFICIADO',
					tipo: 'BENEF_ENTRADA_LIQ',
					quantidade: kg,
					unidade: prodSaida?.unidadeVenda ?? produto.unidadeVenda,
					origemTipo: 'beneficiamento',
					origemId: beneficiamento.id,
					usuarioId: ctx.session.userId,
				});
			}
		}

		// consumo BRUTO por lote (FIFO) + acumuladores de cada lote/fornecedor
		const lotesTocados: Array<{ id: string; status: string }> = [];
		for (const c of porLote) {
			const lote = loteById.get(c.loteId);
			if (!lote) continue;

			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: data.produtoId,
				loteId: c.loteId,
				camada: 'BRUTO',
				tipo: 'BENEF_SAIDA_BRUTO',
				quantidade: -c.caixas,
				unidade: produto.unidadeCompra,
				origemTipo: 'beneficiamento',
				origemId: beneficiamento.id,
				usuarioId: ctx.session.userId,
			});

			const novasCaixasBeneficiadas =
				Number(lote.caixasBeneficiadas) + c.caixas;
			const saldoCaixas =
				Number(lote.qtdCaixasRecebidas) - novasCaixasBeneficiadas;

			const atualizado = await tx.lote.update({
				where: { id: c.loteId },
				data: {
					caixasBeneficiadas: novasCaixasBeneficiadas,
					kgBeneficiadoTotal: Number(lote.kgBeneficiadoTotal) + c.kg,
					kgMermaTotal: Number(lote.kgMermaTotal) + c.merma,
					status: saldoCaixas <= 0 ? 'BENEFICIADO' : 'EM_BENEFICIAMENTO',
				},
			});
			lotesTocados.push({ id: atualizado.id, status: atualizado.status });
		}

		return { beneficiamento, lotes: lotesTocados };
	});

	return NextResponse.json(result, { status: 201 });
}

function fmtNum(v: unknown) {
	return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}
