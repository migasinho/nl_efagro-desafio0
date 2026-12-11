import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const createSchema = z.object({
	loteId: z.string().min(1).optional().nullable(),
	valor: z.number().positive('Informe o valor pago'),
	dataPagamento: z.string().datetime().optional(),
	metodo: z.string().trim().min(1).optional().nullable(),
	observacoes: z.string().optional().nullable(),
});

// GET /api/fornecedores/:id/pagamentos — lista os pagamentos do fornecedor
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fornecedor = await prisma.fornecedor.findFirst({
		where: { id, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!fornecedor) {
		return NextResponse.json(
			{ error: 'Fornecedor não encontrado' },
			{ status: 404 },
		);
	}

	const pagamentos = await prisma.fornecedorPagamento.findMany({
		where: { fornecedorId: id, companyId: ctx.companyId },
		orderBy: { dataPagamento: 'desc' },
	});
	return NextResponse.json(pagamentos);
}

// POST /api/fornecedores/:id/pagamentos — registra um pagamento ao fornecedor
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fornecedor = await prisma.fornecedor.findFirst({
		where: { id, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!fornecedor) {
		return NextResponse.json(
			{ error: 'Fornecedor não encontrado' },
			{ status: 404 },
		);
	}

	const parsed = createSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const data = parsed.data;

	// Pagamento da roça de um lote: valida o vínculo e que não excede o devido.
	if (data.loteId) {
		const lote = await prisma.lote.findFirst({
			where: {
				id: data.loteId,
				companyId: ctx.companyId,
				fornecedorId: id,
			},
			select: { qtdCaixasRecebidas: true, precoCaixa: true },
		});
		if (!lote) {
			return NextResponse.json(
				{ error: 'Lote não encontrado para este fornecedor' },
				{ status: 404 },
			);
		}
		const total = Number(lote.qtdCaixasRecebidas) * Number(lote.precoCaixa ?? 0);
		const pago = await prisma.fornecedorPagamento.aggregate({
			where: { loteId: data.loteId, companyId: ctx.companyId },
			_sum: { valor: true },
		});
		const restante = total - Number(pago._sum.valor ?? 0);
		if (data.valor > restante + 0.005) {
			return NextResponse.json(
				{ error: `Valor acima do saldo do lote (R$ ${restante.toFixed(2)})` },
				{ status: 400 },
			);
		}
	}

	const pagamento = await prisma.fornecedorPagamento.create({
		data: {
			companyId: ctx.companyId,
			fornecedorId: id,
			loteId: data.loteId || null,
			valor: data.valor,
			dataPagamento: data.dataPagamento
				? new Date(data.dataPagamento)
				: new Date(),
			metodo: data.metodo || null,
			observacoes: data.observacoes || null,
		},
	});

	return NextResponse.json(pagamento, { status: 201 });
}
