import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const updateSchema = z.object({
	nome: z.string().min(1).optional(),
	categoria: z.string().nullable().optional(),
	unidadeCompra: z.string().optional(),
	unidadeVenda: z.string().optional(),
	fatorConversao: z.number().nonnegative().optional(),
	estoqueMinimo: z.number().nonnegative().optional(),
	ativo: z.boolean().optional(),
});

async function getOwned(companyId: string, id: string) {
	return prisma.produtoAgro.findFirst({ where: { id, companyId } });
}

// GET /api/produtos/:id?with=
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const { searchParams } = new URL(request.url);
	const withParam = searchParams.get('with') ?? '';

	const include: Record<string, unknown> = {};
	if (withParam === 'lotes' || withParam === 'full') {
		include.lotes = {
			orderBy: { dataRecebimento: 'desc' },
			take: 50,
			include: { fornecedor: { select: { nome: true } } },
		};
	}
	if (withParam === 'movs' || withParam === 'full') {
		include.movimentacoes = {
			orderBy: { data: 'desc' },
			take: 20,
		};
	}
	if (withParam === 'vendas' || withParam === 'full') {
		include.vendaItens = {
			orderBy: { venda: { dataSaida: 'desc' } },
			take: 10,
			include: {
				venda: {
					select: {
						id: true,
						dataSaida: true,
						status: true,
						cliente: { select: { nome: true } },
					},
				},
			},
		};
	}
	if (withParam === 'faturas' || withParam === 'full') {
		include.faturaItens = {
			orderBy: { fatura: { dataEmissao: 'desc' } },
			take: 10,
			include: {
				fatura: {
					select: {
						id: true,
						numeroNfe: true,
						status: true,
						dataEmissao: true,
					},
				},
			},
		};
	}

	const produto = await prisma.produtoAgro.findFirst({
		where: { id, companyId: ctx.companyId },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});
	if (!produto) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}
	return NextResponse.json(produto);
}

// PUT /api/produtos/:id
export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await getOwned(ctx.companyId, id);
	if (!existing) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}

	const body = await request.json().catch(() => null);
	const parsed = updateSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const produto = await prisma.produtoAgro.update({
		where: { id },
		data: parsed.data,
	});
	return NextResponse.json(produto);
}

// DELETE /api/produtos/:id — soft delete (ativo=false) para preservar histórico do ledger
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await getOwned(ctx.companyId, id);
	if (!existing) {
		return NextResponse.json(
			{ error: 'Produto não encontrado' },
			{ status: 404 },
		);
	}

	await prisma.produtoAgro.update({ where: { id }, data: { ativo: false } });
	return NextResponse.json({ ok: true });
}
