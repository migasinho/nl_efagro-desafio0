import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function POST(
	_: Request,
	context: { params: Promise<{ id: string }> },
) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const { id } = await context.params;

	await prisma.user_System.update({
		where: { id },
		data: {
			forcarLogout: false,
			bloqueadoAte: null,
			data_edicao: new Date(),
		},
	});

	return NextResponse.json({ ok: true });
}
