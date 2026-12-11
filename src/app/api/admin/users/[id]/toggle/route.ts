import { type NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function POST(
	req: NextRequest,
	context: { params: Promise<{ id: string }> },
) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const { ativo } = await req.json();
	if (typeof ativo !== 'boolean') {
		return NextResponse.json({ error: 'ativo inválido' }, { status: 400 });
	}

	const { id } = await context.params;

	if (auth.userId === id) {
		return NextResponse.json(
			{ error: 'Não é permitido alterar o próprio status de ativação.' },
			{ status: 403 },
		);
	}

	await prisma.user_System.update({
		where: { id },
		data: { ativo, data_edicao: new Date() },
	});

	return NextResponse.json({ ok: true });
}
