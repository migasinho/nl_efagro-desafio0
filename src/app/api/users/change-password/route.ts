import bcrypt from 'bcryptjs';
import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { userId, currentPassword, newPassword } = await request.json();

		if (!userId || !currentPassword || !newPassword) {
			return NextResponse.json({ error: 'Dados incompletos' }, { status: 400 });
		}

		// Buscar usuário
		const user = await prisma.user_System.findUnique({
			where: { id: userId },
		});

		if (!user) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		// Verificar senha atual
		const isPasswordValid = await bcrypt.compare(currentPassword, user.senha);

		if (!isPasswordValid) {
			return NextResponse.json(
				{ error: 'Senha atual incorreta' },
				{ status: 401 },
			);
		}

		// Hash da nova senha
		const hashedPassword = await bcrypt.hash(newPassword, 10);

		// Atualizar senha
		await prisma.user_System.update({
			where: { id: userId },
			data: {
				senha: hashedPassword,
				data_edicao: new Date(),
			},
		});

		return NextResponse.json(
			{ message: 'Senha alterada com sucesso' },
			{ status: 200 },
		);
	} catch (error) {
		console.error('Erro ao alterar senha:', error);
		return NextResponse.json(
			{ error: 'Erro ao alterar senha' },
			{ status: 500 },
		);
	}
}
