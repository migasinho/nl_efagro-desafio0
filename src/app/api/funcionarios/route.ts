import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

// GET /api/funcionarios — quadro de funcionários (produtores) ativos
export async function GET() {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const funcionarios = await prisma.funcionario.findMany({
		where: { companyId: ctx.companyId, ativo: true },
		select: { id: true, nome: true },
		orderBy: { nome: 'asc' },
	});
	return NextResponse.json(funcionarios);
}

const createSchema = z.object({
	nome: z.string().trim().min(1, 'Informe o nome'),
});

// POST /api/funcionarios — cadastra (ou reativa) um funcionário pelo nome
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = createSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const nome = parsed.data.nome;

	// evita duplicado por nome (reativa se estava inativo)
	const existente = await prisma.funcionario.findFirst({
		where: {
			companyId: ctx.companyId,
			nome: { equals: nome, mode: 'insensitive' },
		},
	});
	if (existente) {
		const f = existente.ativo
			? existente
			: await prisma.funcionario.update({
					where: { id: existente.id },
					data: { ativo: true },
				});
		return NextResponse.json({ id: f.id, nome: f.nome }, { status: 200 });
	}

	const f = await prisma.funcionario.create({
		data: { companyId: ctx.companyId, nome },
		select: { id: true, nome: true },
	});
	return NextResponse.json(f, { status: 201 });
}
