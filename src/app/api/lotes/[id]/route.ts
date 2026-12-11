import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { isAdminCargo } from '@/lib/api-auth';
import { registrarMovimento } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

// produtoId não é editável: trocar de produto exigiria mover ledger e
// beneficiamentos já lançados para outra camada de estoque.
const updateSchema = z.object({
	fornecedorId: z.string().optional().nullable(),
	codigo: z.string().optional().nullable(),
	dataRecebimento: z.string().datetime().optional(),
	qtdCaixasRecebidas: z
		.number()
		.positive('Informe a quantidade de caixas')
		.optional(),
	precoCaixa: z.number().nonnegative().optional().nullable(),
	fatorConversao: z.number().nonnegative().optional(),
	observacoes: z.string().optional().nullable(),
});

// GET /api/lotes/:id — detalhe com acumulados, sessões e saldo a beneficiar
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const lote = await prisma.lote.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			produto: {
				select: { nome: true, unidadeVenda: true, unidadeCompra: true },
			},
			fornecedor: { select: { nome: true } },
			beneficiamentos: {
				orderBy: { data: 'desc' },
				include: { itens: true },
			},
		},
	});
	if (!lote) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}

	const caixasABeneficiar =
		Number(lote.qtdCaixasRecebidas) - Number(lote.caixasBeneficiadas);

	return NextResponse.json({ ...lote, caixasABeneficiar });
}

// PATCH /api/lotes/:id — edita os dados do lote (fornecedor, código, data,
// caixas recebidas, fator de conversão, observações).
//
// Alterar caixas recebidas e/ou fator de conversão recalcula o kg bruto
// estimado e corrige o ledger (camada BRUTO) com um movimento de AJUSTE —
// nunca editando saldo diretamente (ver docs/planejamento.md §7).
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const parsed = updateSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;

	const lote = await prisma.lote.findFirst({
		where: { id, companyId: ctx.companyId },
		include: { produto: { select: { unidadeCompra: true } } },
	});
	if (!lote) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}

	if (data.fornecedorId) {
		const fornecedor = await prisma.fornecedor.findFirst({
			where: { id: data.fornecedorId, companyId: ctx.companyId },
			select: { id: true },
		});
		if (!fornecedor) {
			return NextResponse.json(
				{ error: 'Fornecedor não encontrado' },
				{ status: 404 },
			);
		}
	}

	const novaQtd = data.qtdCaixasRecebidas ?? Number(lote.qtdCaixasRecebidas);
	const novoFator = data.fatorConversao ?? Number(lote.fatorConversao);
	const mudouQtdOuFator =
		data.qtdCaixasRecebidas !== undefined || data.fatorConversao !== undefined;

	if (mudouQtdOuFator && novaQtd < Number(lote.caixasBeneficiadas)) {
		return NextResponse.json(
			{
				error: `Caixas recebidas não pode ser menor que ${fmtNum(
					lote.caixasBeneficiadas,
				)} (já beneficiadas neste lote)`,
			},
			{ status: 400 },
		);
	}

	const atualizado = await prisma.$transaction(async (tx) => {
		if (mudouQtdOuFator) {
			const deltaCaixas = novaQtd - Number(lote.qtdCaixasRecebidas);
			if (deltaCaixas !== 0) {
				await registrarMovimento(tx, {
					companyId: ctx.companyId,
					produtoId: lote.produtoId,
					loteId: lote.id,
					camada: 'BRUTO',
					tipo: 'AJUSTE',
					quantidade: deltaCaixas,
					unidade: lote.produto.unidadeCompra,
					origemTipo: 'ajuste',
					origemId: lote.id,
					usuarioId: ctx.session.userId,
					observacao: 'Ajuste de recebimento (edição do lote)',
				});
			}
		}

		return tx.lote.update({
			where: { id },
			data: {
				...(data.fornecedorId !== undefined
					? { fornecedorId: data.fornecedorId || null }
					: {}),
				...(data.codigo !== undefined ? { codigo: data.codigo || null } : {}),
				...(data.precoCaixa !== undefined
					? { precoCaixa: data.precoCaixa }
					: {}),
				...(data.dataRecebimento
					? { dataRecebimento: new Date(data.dataRecebimento) }
					: {}),
				...(data.observacoes !== undefined
					? { observacoes: data.observacoes || null }
					: {}),
				...(mudouQtdOuFator
					? {
							qtdCaixasRecebidas: novaQtd,
							fatorConversao: novoFator,
							kgBrutoEstimado: novaQtd * novoFator,
						}
					: {}),
			},
		});
	});

	return NextResponse.json(atualizado);
}

// DELETE /api/lotes/:id — exclui o lote (só admin/gerência).
//
// Bloqueia se houver venda vinculada ao lote (registro comercial não pode
// sumir). Remove os movimentos de estoque do lote (a camada BRUTO/BENEFICIADO
// dele some do saldo do produto) e o lote em si — as sessões de
// beneficiamento e suas bandejas são removidas em cascata pelo schema.
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	if (!isAdminCargo(ctx.session.cargo)) {
		return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
	}
	const { id } = await params;

	const lote = await prisma.lote.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!lote) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}

	const vendasVinculadas = await prisma.vendaItem.count({
		where: { loteId: id },
	});
	if (vendasVinculadas > 0) {
		return NextResponse.json(
			{
				error:
					'Não é possível excluir: há vendas vinculadas a este lote. Cancele ou remova as vendas primeiro.',
			},
			{ status: 409 },
		);
	}

	await prisma.$transaction([
		prisma.movimentacaoEstoque.deleteMany({ where: { loteId: id } }),
		prisma.lote.delete({ where: { id } }),
	]);

	return NextResponse.json({ ok: true });
}

function fmtNum(v: unknown) {
	return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}
