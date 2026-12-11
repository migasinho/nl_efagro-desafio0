import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const patchSchema = z.object({
	dataSaida: z.string().datetime(),
});

// GET /api/vendas/:id — detalhe
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const venda = await prisma.venda.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
		cliente: {
			select: {
				id: true,
				nome: true,
				cnpj: true,
				cpf: true,
				tipoPessoa: true,
				inscricaoEstadual: true,
				inscricaoMunicipal: true,
				telefone: true,
				email: true,
				cep: true,
				logradouro: true,
				numero: true,
				complemento: true,
				bairro: true,
				municipio: true,
				uf: true,
				codigoMunicipio: true,
				indicadorContribuinteICMS: true,
				suframa: true,
			},
		},
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});
	if (!venda) {
		return NextResponse.json(
			{ error: 'Venda não encontrada' },
			{ status: 404 },
		);
	}
	return NextResponse.json(venda);
}

// PATCH /api/vendas/:id — altera a data de saída do pedido.
//
// Só faz sentido corrigir a data de pedidos ainda em RASCUNHO ou DESPACHADO.
// Pedidos FATURADOS têm a data amarrada à nota fiscal e CANCELADOS estão
// congelados — nesses casos bloqueamos.
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const venda = await prisma.venda.findFirst({
		where: { id, companyId: ctx.companyId },
		select: { id: true, status: true },
	});
	if (!venda) {
		return NextResponse.json(
			{ error: 'Venda não encontrada' },
			{ status: 404 },
		);
	}
	if (venda.status !== 'RASCUNHO' && venda.status !== 'DESPACHADA') {
		return NextResponse.json(
			{
				error:
					'Só é possível alterar a data de pedidos em rascunho ou despachados',
			},
			{ status: 409 },
		);
	}

	const parsed = patchSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const atualizada = await prisma.venda.update({
		where: { id },
		data: { dataSaida: new Date(parsed.data.dataSaida) },
		include: {
			cliente: { select: { nome: true } },
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});
	return NextResponse.json(atualizada);
}

// DELETE /api/vendas/:id — exclui definitivamente um pedido já CANCELADO.
//
// Só cancelados: uma venda ativa/despachada/faturada precisa passar por
// "Cancelar" primeiro (que estorna o estoque via DEVOLUCAO). Uma vez
// cancelada, o estoque já está neutro — apagar o registro não deixa
// pendência no ledger. Itens da venda somem em cascata pelo schema.
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const venda = await prisma.venda.findFirst({
		where: { id, companyId: ctx.companyId },
		select: { id: true, status: true },
	});
	if (!venda) {
		return NextResponse.json(
			{ error: 'Venda não encontrada' },
			{ status: 404 },
		);
	}
	if (venda.status !== 'CANCELADA') {
		return NextResponse.json(
			{ error: 'Só é possível excluir pedidos já cancelados' },
			{ status: 409 },
		);
	}

	await prisma.venda.delete({ where: { id } });

	return NextResponse.json({ ok: true });
}
