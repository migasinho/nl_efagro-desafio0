import type {
	CamadaEstoque,
	Prisma,
	PrismaClient,
	TipoMovimento,
} from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * Ledger de estoque — coração do sistema agro.
 *
 * O estoque NUNCA é um campo mutável: ele é sempre a soma das movimentações
 * (append-only) em `movimentacoes_estoque`. Duas camadas:
 *  - BRUTO       → caixas recebidas, ainda a beneficiar
 *  - BENEFICIADO → kg disponíveis para venda
 *
 * Invariantes (ver docs/planejamento.md §7):
 *  1. Emitir nota NUNCA cria movimento de estoque.
 *  2. Beneficiamento conserva massa: BRUTO baixa em caixas, BENEFICIADO sobe em kg.
 *  3. Despacho de venda gera exatamente um SAIDA_VENDA; cancelamento gera DEVOLUCAO.
 *  4. Nada de edição direta de saldo — toda correção é um AJUSTE.
 */

/** Cliente Prisma OU um transaction client (`$transaction(async (tx) => ...)`). */
export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface MovimentoInput {
	companyId: string;
	produtoId: string;
	loteId?: string | null;
	camada: CamadaEstoque;
	tipo: TipoMovimento;
	/** sinal explícito: positivo entra, negativo sai. */
	quantidade: number;
	unidade: string; // 'caixa' | 'kg'
	origemTipo?: string | null; // 'venda' | 'beneficiamento' | 'lote' | 'ajuste' | 'fatura'
	origemId?: string | null;
	usuarioId?: string | null;
	observacao?: string | null;
	data?: Date;
}

/**
 * Registra um movimento no ledger. Deve ser chamado dentro de uma transação
 * quando faz parte de uma operação composta (ex.: beneficiamento gera 3 movimentos).
 */
export async function registrarMovimento(db: DbClient, mov: MovimentoInput) {
	return db.movimentacaoEstoque.create({
		data: {
			companyId: mov.companyId,
			produtoId: mov.produtoId,
			loteId: mov.loteId ?? null,
			camada: mov.camada,
			tipo: mov.tipo,
			quantidade: mov.quantidade,
			unidade: mov.unidade,
			origemTipo: mov.origemTipo ?? null,
			origemId: mov.origemId ?? null,
			usuarioId: mov.usuarioId ?? null,
			observacao: mov.observacao ?? null,
			...(mov.data ? { data: mov.data } : {}),
		},
	});
}

/** Soma assinada das movimentações de um produto numa camada (saldo atual). */
async function saldoCamada(
	companyId: string,
	produtoId: string,
	camada: CamadaEstoque,
	db: DbClient = prisma,
): Promise<number> {
	const r = await db.movimentacaoEstoque.aggregate({
		where: { companyId, produtoId, camada },
		_sum: { quantidade: true },
	});
	return Number(r._sum.quantidade ?? 0);
}

/** kg disponíveis para venda (camada BENEFICIADO) de um produto. */
export function saldoDisponivel(
	companyId: string,
	produtoId: string,
	db: DbClient = prisma,
): Promise<number> {
	return saldoCamada(companyId, produtoId, 'BENEFICIADO', db);
}

/** caixas a beneficiar (camada BRUTO) de um produto. */
export function saldoBruto(
	companyId: string,
	produtoId: string,
	db: DbClient = prisma,
): Promise<number> {
	return saldoCamada(companyId, produtoId, 'BRUTO', db);
}

/** Saldo de uma camada para um lote específico (ex.: caixas BRUTO restantes do lote). */
export async function saldoCamadaLote(
	companyId: string,
	loteId: string,
	camada: CamadaEstoque,
	db: DbClient = prisma,
): Promise<number> {
	const r = await db.movimentacaoEstoque.aggregate({
		where: { companyId, loteId, camada },
		_sum: { quantidade: true },
	});
	return Number(r._sum.quantidade ?? 0);
}

export interface SaldoProduto {
	produtoId: string;
	bruto: number; // caixas a beneficiar
	disponivel: number; // kg disponíveis (beneficiado - vendido)
}

/**
 * Saldo avulso (sem lote) de um produto numa camada — soma apenas das
 * movimentações com `loteId` nulo. NÃO inclui o saldo amarrado a lotes.
 */
export async function saldoAvulso(
	companyId: string,
	produtoId: string,
	camada: CamadaEstoque,
	db: DbClient = prisma,
): Promise<number> {
	const r = await db.movimentacaoEstoque.aggregate({
		where: { companyId, produtoId, camada, loteId: null },
		_sum: { quantidade: true },
	});
	return Number(r._sum.quantidade ?? 0);
}

export interface SaldoLoteCamada {
	produtoId: string;
	loteId: string | null; // null = avulso (sem lote)
	camada: CamadaEstoque;
	saldo: number;
}

/**
 * Saldo de estoque por produto da empresa, lido direto do ledger.
 * Agrupa por (produtoId, camada) e separa BRUTO/BENEFICIADO.
 */
export async function saldoPorProduto(
	companyId: string,
	db: DbClient = prisma,
): Promise<SaldoProduto[]> {
	const linhas = await db.movimentacaoEstoque.groupBy({
		by: ['produtoId', 'camada'],
		where: { companyId },
		_sum: { quantidade: true },
	});

	const mapa = new Map<string, SaldoProduto>();
	for (const l of linhas) {
		const cur = mapa.get(l.produtoId) ?? {
			produtoId: l.produtoId,
			bruto: 0,
			disponivel: 0,
		};
		const total = Number(l._sum.quantidade ?? 0);
		if (l.camada === 'BRUTO') cur.bruto = total;
		else cur.disponivel = total;
		mapa.set(l.produtoId, cur);
	}
	return Array.from(mapa.values());
}

/**
 * Saldo de estoque por (produto, lote, camada), lido direto do ledger.
 * Agrupa por `loteId` — linhas com `loteId === null` representam o saldo
 * avulso (sem lote) do produto naquela camada.
 */
export async function saldoPorProdutoELote(
	companyId: string,
	db: DbClient = prisma,
): Promise<SaldoLoteCamada[]> {
	const linhas = await db.movimentacaoEstoque.groupBy({
		by: ['produtoId', 'loteId', 'camada'],
		where: { companyId },
		_sum: { quantidade: true },
	});

	return linhas.map((l) => ({
		produtoId: l.produtoId,
		loteId: l.loteId,
		camada: l.camada,
		saldo: Number(l._sum.quantidade ?? 0),
	}));
}
