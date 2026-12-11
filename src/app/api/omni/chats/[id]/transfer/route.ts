import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import prisma from '@/lib/prisma';

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id: chatId } = await params;
		const { userId } = await request.json();

		// Verificar se chat existe
		const chat = await prisma.omniChat.findUnique({
			where: { id: chatId },
		});

		if (!chat) {
			return NextResponse.json(
				{ error: 'Chat não encontrado' },
				{ status: 404 },
			);
		}

		let assignedTo = 'Agente IA';
		let targetUserId = null;

		// Se userId fornecido, buscar dados do usuário
		if (userId) {
			const user = await prisma.user_System.findUnique({
				where: { id: userId },
				select: { id: true, nome: true },
			});

			if (!user) {
				return NextResponse.json(
					{ error: 'Usuário não encontrado' },
					{ status: 404 },
				);
			}

			assignedTo = user.nome;
			targetUserId = user.id;
		}

		// Atualizar chat
		const updatedChat = await prisma.omniChat.update({
			where: { id: chatId },
			data: {
				assignedTo,
				userId: targetUserId,
			},
			include: {
				contact: true,
			},
		});

		// Buscar usuário manualmente se houver
		let userInfo = null;
		if (targetUserId) {
			userInfo = await prisma.user_System.findUnique({
				where: { id: targetUserId },
				select: { id: true, nome: true },
			});
		}

		const chatWithUser = {
			...updatedChat,
			user: userInfo,
		};

		// Disparar evento Socket.IO
		const { emitToRoom, emitSocketEvent } = await import(
			'@/lib/socket-emitter'
		);
		await emitToRoom('omni-updates', 'omni:chat-update', {
			action: 'transfer',
			chat: chatWithUser,
		});

		// Notificar usuário específico se houver
		if (targetUserId) {
			await emitSocketEvent(
				'omni-user',
				'omni:chat-assigned',
				{
					chat: chatWithUser,
				},
				targetUserId,
			);
		}

		return NextResponse.json({
			success: true,
			chat: chatWithUser,
		});
	} catch (error) {
		console.error('Erro ao transferir chat:', error);
		return NextResponse.json(
			{ error: 'Erro ao transferir chat' },
			{ status: 500 },
		);
	}
}
