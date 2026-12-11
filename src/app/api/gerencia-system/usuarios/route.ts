import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET() {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	try {
		const usuarios = await prisma.user_System.findMany({
			orderBy: [{ data_criacao: 'desc' }],
		});
		return NextResponse.json(usuarios);
	} catch (error) {
		console.error('Erro ao buscar usuários:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar usuários' },
			{ status: 500 },
		);
	}
}
