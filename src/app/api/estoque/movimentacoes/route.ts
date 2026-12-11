import type { CamadaEstoque, TipoMovimento } from '@prisma/client';
import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import {
	registrarMovimento,
	saldoAvulso,
	saldoCamadaLote,
} from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

/**
 * GET /api/estoque/movimentacoes?produtoId=&loteId=&limit=
 * Extrato auditável do ledger (o "porquê" de cada saldo).
 */
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const produtoId = searchParams.get('produtoId') ?? undefined;
	const loteId = searchParams.get('loteId') ?? undefined;
	const limit = Math.min(
		Number.parseInt(searchParams.get('limit') ?? '200', 10) || 200,
		1000,
	);

	const movimentacoes = await prisma.movimentacaoEstoque.findMany({
		where: {
			companyId: ctx.companyId,
			...(produtoId ? { produtoId } : {}),
			...(loteId ? { loteId } : {}),
		},
		orderBy: { data: 'desc' },
		take: limit,
		include: {
			produto: { select: { nome: true } },
			lote: { select: { codigo: true } },
		},
	});

	return NextResponse.json({ movimentacoes });
}

const movSchema = z.object({
	produtoId: z.string().min(1, 'Produto é obrigatório'),
	loteId: z.string().min(1).optional().nullable(),
	camada: z.enum(['BRUTO', 'BENEFICIADO']),
	operacao: z.enum(['entrada', 'ajuste', 'saida']),
	quantidade: z.number().positive('Quantidade deve ser maior que zero'),
	direcao: z.enum(['positivo', 'negativo']).optional(), // só usado em ajuste
	motivo: z.string().min(1, 'Motivo é obrigatório').max(80),
	observacao: z.string().max(500).optional().nullable(),
	data: z.string().datetime().optional(),
});

/**
 * POST /api/estoque/movimentacoes
 * Lança entrada/ajuste/saída manual no ledger (append-only).
 *  - entrada → ENTRADA_MANUAL (+)
 *  - saida   → SAIDA_MANUAL (-)
 *  - ajuste  → AJUSTE (sinal conforme `direcao`)
 * Valida saldo suficiente DENTRO da transação para saída e ajuste negativo.
 */
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = movSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const d = parsed.data;

	const produto = await prisma.produtoAgro.findFirst({
		where: { id: d.produtoId, companyId: ctx.companyId },
		select: { id: true, unidadeCompra: true, unidadeVenda: true },
	});
	if (!produto) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}

	// Lote (opcional): se informado, deve pertencer à empresa e ao produto.
	let lote = null;
	if (d.loteId) {
		lote = await prisma.lote.findFirst({
			where: { id: d.loteId, companyId: ctx.companyId },
			select: { id: true, produtoId: true, status: true, codigo: true },
		});
		if (!lote) {
			return NextResponse.json(
				{ error: 'Lote não encontrado' },
				{ status: 404 },
			);
		}
		if (lote.produtoId !== d.produtoId) {
			return NextResponse.json(
				{ error: 'O lote não pertence a este produto' },
				{ status: 400 },
			);
		}
		// Lote encerrado: só permite ajuste (correção de fechamento).
		if (lote.status === 'ENCERRADO' && d.operacao !== 'ajuste') {
			return NextResponse.json(
				{ error: 'Lote encerrado só permite ajuste' },
				{ status: 400 },
			);
		}
	}

	const camada = d.camada as CamadaEstoque;
	const unidade =
		camada === 'BRUTO' ? produto.unidadeCompra : produto.unidadeVenda;

	// Sinal da quantidade conforme a operação.
	let quantidade: number;
	let tipo: TipoMovimento;
	if (d.operacao === 'entrada') {
		quantidade = d.quantidade;
		tipo = 'ENTRADA_MANUAL';
	} else if (d.operacao === 'saida') {
		quantidade = -d.quantidade;
		tipo = 'SAIDA_MANUAL';
	} else {
		// ajuste
		const sinal = d.direcao === 'negativo' ? -1 : 1;
		quantidade = d.quantidade * sinal;
		tipo = 'AJUSTE';
	}

	const observacao = [d.motivo, d.observacao].filter(Boolean).join(' — ');

	try {
		const movimento = await prisma.$transaction(async (tx) => {
			// Saída e ajuste negativo exigem saldo suficiente — validado dentro da tx.
			if (quantidade < 0) {
				const saldo = d.loteId
					? await saldoCamadaLote(ctx.companyId, d.loteId, camada, tx)
					: await saldoAvulso(ctx.companyId, d.produtoId, camada, tx);
				if (saldo + quantidade < 0) {
					throw new Error('Saldo insuficiente');
				}
			}

			return registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: d.produtoId,
				loteId: d.loteId ?? null,
				camada,
				tipo,
				quantidade,
				unidade,
				origemTipo: 'manual',
				usuarioId: ctx.session.userId,
				observacao,
				...(d.data ? { data: new Date(d.data) } : {}),
			});
		});

		return NextResponse.json({ movimento }, { status: 201 });
	} catch (err) {
		const msg = err instanceof Error ? err.message : 'Erro ao registrar';
		const status = msg === 'Saldo insuficiente' ? 400 : 500;
		return NextResponse.json({ error: msg }, { status });
	}
}
