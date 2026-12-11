import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

// tolerância acima de 100% de rendimento antes de exigir confirmação
// explícita — mesma regra de POST /api/lotes/:id/beneficiamentos
const TOLERANCIA_RENDIMENTO = 1.05;

const itemSchema = z.object({
	tipo: z.string().trim().min(1).optional(),
	pesoBandejaG: z.number().positive().optional(),
	quantidadeBandejas: z.number().nonnegative().optional(),
	produtoId: z.string().min(1).optional(),
	kgLiquido: z.number().nonnegative().optional(),
});

const patchSchema = z.object({
	caixasProcessadas: z
		.number()
		.positive('Informe as caixas processadas')
		.optional(),
	kgLiquidoGerado: z.number().nonnegative().optional(),
	// merma opcional: se não vier, é recalculada como (caixas*fator - kgLiquido)
	kgMerma: z.number().nonnegative().optional(),
	funcionarioNome: z.string().trim().optional().nullable(),
	observacoes: z.string().optional().nullable(),
	// permite salvar rendimento > 100% do bruto estimado com confirmação
	// explícita — sem isso, a rota bloqueia por engano de digitação
	confirmarRendimentoAtipico: z.boolean().optional(),
	// linhas de bandeja da sessão — quando vem, SUBSTITUI todas as linhas
	// existentes (mesmo comportamento do POST de criação) e o kg líquido vira
	// a soma das linhas, não o valor de kgLiquidoGerado
	itens: z.array(itemSchema).optional(),
});

/**
 * Carrega a sessão de beneficiamento (com lote + itens) e valida se ela pode
 * ser editada/excluída por essa rota: precisa ter um lote primário único (o
 * caminho multi-lote, com itens apontando pra lotes diferentes do primário,
 * não é suportado aqui — a reversão segura desse caso é mais complexa e fica
 * pra uma iteração futura).
 */
async function carregarSessaoEditavel(companyId: string, id: string) {
	const benef = await prisma.beneficiamento.findFirst({
		where: { id, companyId },
		include: {
			itens: true,
			lote: {
				include: {
					produto: { select: { unidadeCompra: true, unidadeVenda: true } },
				},
			},
		},
	});
	if (!benef) {
		return {
			error: NextResponse.json(
				{ error: 'Sessão não encontrada' },
				{ status: 404 },
			),
		};
	}
	if (!benef.lote) {
		return {
			error: NextResponse.json(
				{ error: 'Sessão sem lote associado não pode ser editada por aqui' },
				{ status: 400 },
			),
		};
	}
	if (benef.lote.status === 'ENCERRADO') {
		return {
			error: NextResponse.json(
				{ error: 'Lote encerrado — a sessão não pode mais ser editada' },
				{ status: 409 },
			),
		};
	}
	const itemDeOutroLote = benef.itens.some(
		(it) => it.loteId && it.loteId !== benef.loteId,
	);
	if (itemDeOutroLote) {
		return {
			error: NextResponse.json(
				{
					error:
						'Sessão com bandejas de mais de um lote ainda não pode ser editada por aqui',
				},
				{ status: 400 },
			),
		};
	}
	return { benef };
}

// PATCH /api/beneficiamentos/:id — corrige caixas/kg líquido/merma de uma
// sessão já lançada, ajustando o ledger (AJUSTE) e os acumulados do lote pela
// diferença — nunca editando saldo diretamente.
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const parsed = patchSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;

	const carregado = await carregarSessaoEditavel(ctx.companyId, id);
	if ('error' in carregado) return carregado.error;
	const { benef } = carregado;
	// biome-ignore lint/style/noNonNullAssertion: validado em carregarSessaoEditavel
	const lote = benef.lote!;

	const novaCaixas = data.caixasProcessadas ?? Number(benef.caixasProcessadas);

	// quando vêm linhas, elas substituem as existentes e o kg líquido vira a
	// soma delas (mesma regra do POST de criação) — cai pro kgLiquidoGerado
	// informado só se a soma das linhas der 0 (ex.: todas as linhas zeradas)
	const itensNormalizados = data.itens?.map((it) => {
		const kgLiquido =
			it.kgLiquido ??
			(it.quantidadeBandejas && it.pesoBandejaG
				? (it.quantidadeBandejas * it.pesoBandejaG) / 1000
				: 0);
		return {
			tipo: it.tipo ?? null,
			pesoBandejaG: it.pesoBandejaG ?? null,
			quantidadeBandejas: it.quantidadeBandejas ?? 0,
			produtoId: it.produtoId ?? lote.produtoId,
			kgLiquido,
		};
	});
	const novoKg = itensNormalizados
		? itensNormalizados.reduce((s, it) => s + it.kgLiquido, 0) ||
			data.kgLiquidoGerado ||
			0
		: (data.kgLiquidoGerado ?? Number(benef.kgLiquidoGerado));

	const caixasABeneficiarSemEssaSessao =
		Number(lote.qtdCaixasRecebidas) -
		Number(lote.caixasBeneficiadas) +
		Number(benef.caixasProcessadas);
	if (novaCaixas > caixasABeneficiarSemEssaSessao) {
		return NextResponse.json(
			{
				error: `Caixas processadas excedem o saldo do lote (máx. ${fmtNum(
					caixasABeneficiarSemEssaSessao,
				)})`,
			},
			{ status: 409 },
		);
	}

	const kgBrutoConsumido = novaCaixas * Number(lote.fatorConversao);
	if (
		kgBrutoConsumido > 0 &&
		novoKg > kgBrutoConsumido * TOLERANCIA_RENDIMENTO &&
		!data.confirmarRendimentoAtipico
	) {
		return NextResponse.json(
			{
				error: `A conversão não bate: ${novoKg.toFixed(1)} kg líquido é mais do que o bruto estimado para ${novaCaixas} caixas (${kgBrutoConsumido.toFixed(1)} kg, fator ${Number(lote.fatorConversao).toFixed(2)} kg/cx). Confira o peso antes de confirmar.`,
				kgBrutoConsumido,
				kgLiquidoGerado: novoKg,
				rendimentoInvalido: true,
			},
			{ status: 409 },
		);
	}

	const mermaAuto = Math.max(
		0,
		novaCaixas * Number(lote.fatorConversao) - novoKg,
	);
	const novaMerma = data.kgMerma ?? mermaAuto;

	const deltaCaixas = novaCaixas - Number(benef.caixasProcessadas);
	const deltaKg = novoKg - Number(benef.kgLiquidoGerado);
	const deltaMerma = novaMerma - Number(benef.kgMerma);

	const atualizado = await prisma.$transaction(async (tx) => {
		if (deltaCaixas !== 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BRUTO',
				tipo: 'AJUSTE',
				quantidade: -deltaCaixas,
				unidade: lote.produto.unidadeCompra,
				origemTipo: 'ajuste',
				origemId: benef.id,
				usuarioId: ctx.session.userId,
				observacao: 'Ajuste de sessão de beneficiamento (edição)',
			});
		}
		if (deltaKg !== 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BENEFICIADO',
				tipo: 'AJUSTE',
				quantidade: deltaKg,
				unidade: lote.produto.unidadeVenda,
				origemTipo: 'ajuste',
				origemId: benef.id,
				usuarioId: ctx.session.userId,
				observacao: 'Ajuste de sessão de beneficiamento (edição)',
			});
		}

		const novasCaixasBeneficiadas =
			Number(lote.caixasBeneficiadas) + deltaCaixas;
		const saldoCaixas =
			Number(lote.qtdCaixasRecebidas) - novasCaixasBeneficiadas;

		await tx.lote.update({
			where: { id: lote.id },
			data: {
				caixasBeneficiadas: novasCaixasBeneficiadas,
				kgBeneficiadoTotal: Number(lote.kgBeneficiadoTotal) + deltaKg,
				kgMermaTotal: Number(lote.kgMermaTotal) + deltaMerma,
				status:
					saldoCaixas <= 0
						? 'BENEFICIADO'
						: novasCaixasBeneficiadas > 0
							? 'EM_BENEFICIAMENTO'
							: 'RECEBIDO',
			},
		});

		if (itensNormalizados) {
			// substitui todas as linhas da sessão pelas informadas
			await tx.beneficiamentoItem.deleteMany({
				where: { beneficiamentoId: benef.id },
			});
			const linhasValidas = itensNormalizados.filter(
				(it) => it.quantidadeBandejas > 0,
			);
			if (linhasValidas.length > 0) {
				await tx.beneficiamentoItem.createMany({
					data: linhasValidas.map((it) => ({
						companyId: ctx.companyId,
						beneficiamentoId: benef.id,
						loteId: lote.id,
						produtoId: it.produtoId,
						tipo: it.tipo,
						pesoBandejaG: it.pesoBandejaG,
						quantidadeBandejas: it.quantidadeBandejas,
						kgLiquido: it.kgLiquido,
					})),
				});
			}
		} else if (benef.itens.length === 1) {
			// compatibilidade: edição só dos totais (sem enviar linhas) — sincroniza
			// o kg da única linha existente pra não ficar com números divergentes
			await tx.beneficiamentoItem.update({
				where: { id: benef.itens[0].id },
				data: { kgLiquido: novoKg },
			});
		}

		return tx.beneficiamento.update({
			where: { id: benef.id },
			data: {
				caixasProcessadas: novaCaixas,
				kgLiquidoGerado: novoKg,
				kgMerma: novaMerma,
				...(data.funcionarioNome !== undefined
					? { funcionarioNome: data.funcionarioNome || null }
					: {}),
				...(data.observacoes !== undefined
					? { observacoes: data.observacoes || null }
					: {}),
			},
			include: { itens: true },
		});
	});

	return NextResponse.json(atualizado);
}

// DELETE /api/beneficiamentos/:id — desfaz uma sessão lançada por engano:
// reverte o ledger (BRUTO devolve as caixas, BENEFICIADO remove o kg) e
// remove a sessão (e suas linhas de bandeja, em cascata).
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const carregado = await carregarSessaoEditavel(ctx.companyId, id);
	if ('error' in carregado) return carregado.error;
	const { benef } = carregado;
	// biome-ignore lint/style/noNonNullAssertion: validado em carregarSessaoEditavel
	const lote = benef.lote!;

	await prisma.$transaction(async (tx) => {
		const caixas = Number(benef.caixasProcessadas);
		const kg = Number(benef.kgLiquidoGerado);

		if (caixas !== 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BRUTO',
				tipo: 'AJUSTE',
				quantidade: caixas,
				unidade: lote.produto.unidadeCompra,
				origemTipo: 'ajuste',
				origemId: benef.id,
				usuarioId: ctx.session.userId,
				observacao: 'Estorno de sessão de beneficiamento (exclusão)',
			});
		}
		if (kg !== 0) {
			await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: lote.produtoId,
				loteId: lote.id,
				camada: 'BENEFICIADO',
				tipo: 'AJUSTE',
				quantidade: -kg,
				unidade: lote.produto.unidadeVenda,
				origemTipo: 'ajuste',
				origemId: benef.id,
				usuarioId: ctx.session.userId,
				observacao: 'Estorno de sessão de beneficiamento (exclusão)',
			});
		}

		const novasCaixasBeneficiadas = Number(lote.caixasBeneficiadas) - caixas;
		const saldoCaixas =
			Number(lote.qtdCaixasRecebidas) - novasCaixasBeneficiadas;

		await tx.lote.update({
			where: { id: lote.id },
			data: {
				caixasBeneficiadas: novasCaixasBeneficiadas,
				kgBeneficiadoTotal: Number(lote.kgBeneficiadoTotal) - kg,
				kgMermaTotal: Number(lote.kgMermaTotal) - Number(benef.kgMerma),
				status:
					saldoCaixas <= 0
						? 'BENEFICIADO'
						: novasCaixasBeneficiadas > 0
							? 'EM_BENEFICIAMENTO'
							: 'RECEBIDO',
			},
		});

		await tx.beneficiamento.delete({ where: { id: benef.id } });
	});

	return NextResponse.json({ ok: true });
}

function fmtNum(v: unknown) {
	return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}
