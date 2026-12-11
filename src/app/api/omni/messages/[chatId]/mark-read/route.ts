import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ chatId: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient } = await getZapiClientForInstance();
		const { chatId } = await params;

		// Buscar última mensagem não lida do chat para marcar na ZAPI
		const lastUnreadMessage = await prisma.omniMessage.findFirst({
			where: {
				chatId,
				isFromMe: false,
				status: { not: 'READ' },
			},
			orderBy: { timestamp: 'desc' },
		});

		// Marcar como lida na ZAPI se houver mensagem
		if (lastUnreadMessage?.messageId) {
			try {
				await zapiClient.markAsRead(chatId, lastUnreadMessage.messageId);
			} catch (error) {
				console.error('Erro ao marcar como lida na ZAPI:', error);
				// Continua mesmo com erro na ZAPI
			}
		}

		// Atualizar contador de não lidas
		await prisma.omniChat.update({
			where: { id: chatId },
			data: {
				unreadCount: 0,
			},
		});

		// Atualizar status das mensagens para READ
		await prisma.omniMessage.updateMany({
			where: {
				chatId,
				isFromMe: false,
				status: { not: 'READ' },
			},
			data: {
				status: 'READ',
			},
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:messages-read', {
			chatId,
		});

		return NextResponse.json({
			success: true,
		});
	} catch (error) {
		console.error('Erro ao marcar mensagens como lidas:', error);
		return NextResponse.json(
			{ error: 'Erro ao marcar mensagens como lidas' },
			{ status: 500 },
		);
	}
}
