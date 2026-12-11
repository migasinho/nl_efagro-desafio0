import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET() {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const users = await prisma.user_System.findMany({
		orderBy: { data_criacao: 'desc' },
	});

	return NextResponse.json({
		users: users.map((u) => ({
			id: u.id,
			nome: u.nome,
			email: u.email,
			cargo: u.cargo,
			ativo: u.ativo,
			dataCriacao: u.data_criacao ?? undefined,
			janelaAcessoInicio: u.janelaAcessoInicio ?? null,
			janelaAcessoFim: u.janelaAcessoFim ?? null,
			forcarLogout: u.forcarLogout ?? false,
			bloqueadoAte: u.bloqueadoAte ?? null,
		})),
	});
}
