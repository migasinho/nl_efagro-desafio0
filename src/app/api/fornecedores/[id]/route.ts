import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const updateSchema = z.object({
	nome: z.string().min(1).optional(),
	documento: z.string().nullable().optional(),
	ativo: z.boolean().optional(),
});

// GET /api/fornecedores/[id]?with=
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
			include: {
				produto: { select: { nome: true, unidadeVenda: true } },
			},
		};
	}
	if (withParam === 'full') {
		include.pagamentos = {
			orderBy: { dataPagamento: 'desc' },
		};
	}

	const fornecedor = await prisma.fornecedor.findFirst({
		where: { id, companyId: ctx.companyId },
		...(Object.keys(include).length > 0 ? { include } : {}),
	});
	if (!fornecedor) {
		return NextResponse.json(
			{ error: 'Fornecedor não encontrado' },
			{ status: 404 },
		);
	}
	return NextResponse.json(fornecedor);
}

export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await prisma.fornecedor.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!existing) {
		return NextResponse.json(
			{ error: 'Fornecedor não encontrado' },
			{ status: 404 },
		);
	}

	const parsed = updateSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const fornecedor = await prisma.fornecedor.update({
		where: { id },
		data: parsed.data,
	});
	return NextResponse.json(fornecedor);
}

export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const existing = await prisma.fornecedor.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!existing) {
		return NextResponse.json(
			{ error: 'Fornecedor não encontrado' },
			{ status: 404 },
		);
	}

	await prisma.fornecedor.update({ where: { id }, data: { ativo: false } });
	return NextResponse.json({ ok: true });
}
