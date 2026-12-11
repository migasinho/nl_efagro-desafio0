import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

// GET - Listar todos os usuários do sistema com seus status
export async function GET(_request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		// Buscar APENAS usuários de User_System (tabela atual do sistema)
		const usuarios = await prisma.user_System.findMany({
			where: {
				ativo: true,
			},
			select: {
				id: true,
				nome: true,
				email: true,
				cargo: true,
			},
			orderBy: {
				nome: 'asc',
			},
		});

		// Buscar status de todos os usuários
		const statusList = await prisma.chatStatus.findMany({
			where: {
				userId: {
					in: usuarios.map((u) => u.id),
				},
			},
		});

		// Criar mapa de status
		const statusMap = new Map(statusList.map((s) => [s.userId, s]));

		// Combinar usuários com status
		const usuariosComStatus = usuarios.map((usuario) => {
			const status = statusMap.get(usuario.id);

			return {
				id: usuario.id,
				nome: usuario.nome,
				email: usuario.email,
				cargo: usuario.cargo,
				status: status?.status || 'offline',
				ultimoAcesso: status?.ultimoAcesso || new Date(),
			};
		});

		return NextResponse.json(usuariosComStatus);
	} catch (error) {
		console.error('Erro ao buscar usuários:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar usuários' },
			{ status: 500 },
		);
	}
}
