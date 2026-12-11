import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Buscar todos os usuários ativos do sistema
		const users = await prisma.user_System.findMany({
			where: {
				ativo: true,
			},
			select: {
				id: true,
				nome: true,
				email: true,
				cargo: true,
				ativo: true,
			},
			orderBy: {
				nome: 'asc',
			},
		});

		return NextResponse.json({ users });
	} catch (error) {
		console.error('Erro ao buscar usuários:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar usuários' },
			{ status: 500 },
		);
	}
}
