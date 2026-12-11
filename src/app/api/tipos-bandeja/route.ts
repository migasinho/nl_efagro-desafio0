import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getOrCreateTipoBandeja } from '@/lib/agro-codes';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const schema = z.object({
	nome: z.string().trim().min(1, 'Informe o nome da bandeja'),
	pesoBandejaG: z.number().positive('Informe o peso da bandeja em gramas'),
});

export async function GET() {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const itens = await prisma.tipoBandeja.findMany({
		where: { companyId: ctx.companyId, ativo: true },
		orderBy: { codigo: 'asc' },
	});
	return NextResponse.json(itens);
}

export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const tipo = await prisma.$transaction((tx) =>
		getOrCreateTipoBandeja(
			tx,
			ctx.companyId,
			parsed.data.nome,
			parsed.data.pesoBandejaG,
		),
	);
	return NextResponse.json(tipo, { status: 201 });
}
