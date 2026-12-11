import type { CamadaEstoque } from '@prisma/client';
import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import { registrarMovimento, saldoCamadaLote } from '@/lib/estoque-ledger';
import prisma from '@/lib/prisma';

const transferSchema = z.object({
	produtoId: z.string().min(1, 'Produto é obrigatório'),
	loteOrigemId: z.string().min(1, 'Lote de origem é obrigatório'),
	loteDestinoId: z.string().min(1, 'Lote de destino é obrigatório'),
	camada: z.enum(['BRUTO', 'BENEFICIADO']),
	quantidade: z.number().positive('Quantidade deve ser maior que zero'),
	observacao: z.string().max(500).optional().nullable(),
});

/**
 * POST /api/estoque/transferencia
 * Transfere saldo entre dois lotes do MESMO produto: emite um SAIDA_MANUAL no
 * lote de origem e um ENTRADA_MANUAL no lote de destino, ambas amarradas pelo
 * mesmo `origemId` (transferId). Ledger permanece append-only.
 */
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = transferSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const d = parsed.data;

	if (d.loteOrigemId === d.loteDestinoId) {
		return NextResponse.json(
			{ error: 'Lote de origem e destino devem ser diferentes' },
			{ status: 400 },
		);
	}

	const [origem, destino] = await Promise.all([
		prisma.lote.findFirst({
			where: { id: d.loteOrigemId, companyId: ctx.companyId },
			select: { id: true, produtoId: true, status: true, codigo: true },
		}),
		prisma.lote.findFirst({
			where: { id: d.loteDestinoId, companyId: ctx.companyId },
			select: { id: true, produtoId: true, status: true, codigo: true },
		}),
	]);

	if (!origem || !destino) {
		return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });
	}
	if (origem.produtoId !== d.produtoId || destino.produtoId !== d.produtoId) {
		return NextResponse.json(
			{ error: 'Os lotes devem pertencer ao produto informado' },
			{ status: 400 },
		);
	}
	if (origem.status === 'ENCERRADO' || destino.status === 'ENCERRADO') {
		return NextResponse.json(
			{ error: 'Não é possível transferir de/para lote encerrado' },
			{ status: 400 },
		);
	}

	const camada = d.camada as CamadaEstoque;
	const produto = await prisma.produtoAgro.findFirst({
		where: { id: d.produtoId, companyId: ctx.companyId },
		select: { unidadeCompra: true, unidadeVenda: true },
	});
	if (!produto) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}
	const unidade =
		camada === 'BRUTO' ? produto.unidadeCompra : produto.unidadeVenda;
	const transferId = crypto.randomUUID();
	const obs = d.observacao
		? `Transferência ${origem.codigo ?? origem.id} → ${destino.codigo ?? destino.id} — ${d.observacao}`
		: `Transferência ${origem.codigo ?? origem.id} → ${destino.codigo ?? destino.id}`;

	try {
		const result = await prisma.$transaction(async (tx) => {
			const saldoOrigem = await saldoCamadaLote(
				ctx.companyId,
				origem.id,
				camada,
				tx,
			);
			if (saldoOrigem < d.quantidade) {
				throw new Error('Saldo insuficiente no lote de origem');
			}

			const saida = await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: d.produtoId,
				loteId: origem.id,
				camada,
				tipo: 'SAIDA_MANUAL',
				quantidade: -d.quantidade,
				unidade,
				origemTipo: 'transferencia',
				origemId: transferId,
				usuarioId: ctx.session.userId,
				observacao: obs,
			});

			const entrada = await registrarMovimento(tx, {
				companyId: ctx.companyId,
				produtoId: d.produtoId,
				loteId: destino.id,
				camada,
				tipo: 'ENTRADA_MANUAL',
				quantidade: d.quantidade,
				unidade,
				origemTipo: 'transferencia',
				origemId: transferId,
				usuarioId: ctx.session.userId,
				observacao: obs,
			});

			return { saida, entrada };
		});

		return NextResponse.json({ transferId, ...result }, { status: 201 });
	} catch (err) {
		const msg = err instanceof Error ? err.message : 'Erro ao transferir';
		const status = msg === 'Saldo insuficiente no lote de origem' ? 400 : 500;
		return NextResponse.json({ error: msg }, { status });
	}
}
