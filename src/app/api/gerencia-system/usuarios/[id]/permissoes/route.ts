import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id;

	try {
		if (!prisma) {
			throw new Error('Prisma client não inicializado');
		}

		const user = await prisma.user_System.findUnique({
			where: { id },
		});
		return NextResponse.json(user?.permissoes);
	} catch (err) {
		console.error('Erro ao buscar permissões do usuário:', err);
		return NextResponse.json(
			{ error: 'Erro ao buscar permissões do usuário' },
			{ status: 500 },
		);
	}
}
