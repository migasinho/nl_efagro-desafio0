import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import prisma from '@/lib/prisma';

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id: chatId } = await params;

		const chat = await prisma.omniChat.findUnique({
			where: { id: chatId },
			include: {
				contact: true,
			},
		});

		if (!chat) {
			return NextResponse.json(
				{ error: 'Chat não encontrado' },
				{ status: 404 },
			);
		}

		// Buscar usuário manualmente se houver userId
		let user = null;
		if (chat.userId) {
			user = await prisma.user_System.findUnique({
				where: { id: chat.userId },
				select: { id: true, nome: true },
			});
		}

		return NextResponse.json({
			chat: {
				...chat,
				user,
			},
		});
	} catch (error) {
		console.error('Erro ao buscar chat:', error);
		return NextResponse.json({ error: 'Erro ao buscar chat' }, { status: 500 });
	}
}

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id: chatId } = await params;
		const body = await request.json();

		const chat = await prisma.omniChat.update({
			where: { id: chatId },
			data: body,
			include: {
				contact: true,
			},
		});

		// Buscar usuário manualmente se houver userId
		let user = null;
		if (chat.userId) {
			user = await prisma.user_System.findUnique({
				where: { id: chat.userId },
				select: { id: true, nome: true },
			});
		}

		return NextResponse.json({
			chat: {
				...chat,
				user,
			},
		});
	} catch (error) {
		console.error('Erro ao atualizar chat:', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar chat' },
			{ status: 500 },
		);
	}
}
