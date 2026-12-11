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
		const { message } = await request.json();

		if (!message || !message.trim()) {
			return NextResponse.json({ error: 'Mensagem vazia' }, { status: 400 });
		}

		const isAIAgent = userPayload.nome?.trim().toLowerCase() === 'agente ia';

		// Adicionar nome do remetente em negrito (exceto para o Agente IA)
		const formattedMessage = isAIAgent
			? message
			: `*${userPayload.nome}:*\n${message}`;

		// Enviar via ZAPI
		const response = await zapiClient.sendText(chatId, formattedMessage);

		// Atualizar chat no banco
		await prisma.omniChat.update({
			where: { id: chatId },
			data: {
				lastMessage: message,
				lastMessageTime: new Date(),
			},
		});

		// Criar mensagem no banco
		const newMessage = await prisma.omniMessage.create({
			data: {
				chatId,
				messageId: response.messageId || response.id || null,
				sender: userPayload.nome,
				senderJid: chatId,
				content: message,
				status: 'SENT',
				isFromMe: true,
				timestamp: new Date(),
			},
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:new-message', {
			chatId,
			message: newMessage,
		});

		return NextResponse.json({
			success: true,
			message: newMessage,
			response,
		});
	} catch (error: any) {
		console.error('Erro ao enviar mensagem:', error);

		// Retornar mensagem de erro mais descritiva
		const errorMessage = error.message || 'Erro ao enviar mensagem';
		const statusCode =
			error.message?.includes('401') ||
			error.message?.includes('Não autorizado')
				? 401
				: error.message?.includes('400') ||
						error.message?.includes('Bad Request')
					? 400
					: 500;

		return NextResponse.json(
			{
				error: errorMessage,
				details: error.message,
			},
			{ status: statusCode },
		);
	}
}
