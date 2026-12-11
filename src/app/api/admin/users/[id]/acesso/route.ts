import { type NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

function isTimeString(value: unknown): value is string {
	return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value);
}

export async function PUT(
	req: NextRequest,
	context: { params: Promise<{ id: string }> },
) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const body = await req.json();
	const { inicio, fim } = body as { inicio?: string; fim?: string };

	const data: Record<string, any> = { data_edicao: new Date() };
	if (inicio !== undefined) {
		if (inicio !== '' && !isTimeString(inicio))
			return NextResponse.json({ error: 'inicio inválido' }, { status: 400 });
		data.janelaAcessoInicio = inicio || null;
	}
	if (fim !== undefined) {
		if (fim !== '' && !isTimeString(fim))
			return NextResponse.json({ error: 'fim inválido' }, { status: 400 });
		data.janelaAcessoFim = fim || null;
	}

	const { id } = await context.params;

	await prisma.user_System.update({ where: { id }, data });

	return NextResponse.json({ ok: true });
}
