import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Transferir todos os chats para Agente IA
		const result = await prisma.omniChat.updateMany({
			data: {
				assignedTo: 'Agente IA',
				userId: null,
			},
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:chats-reset', {
			action: 'transfer-all-to-ia',
			count: result.count,
		});

		return NextResponse.json({
			success: true,
			message: `${result.count} chats transferidos para Agente IA`,
			transferredCount: result.count,
		});
	} catch (error) {
		console.error('Erro ao transferir chats:', error);
		return NextResponse.json(
			{ error: 'Erro ao transferir chats' },
			{ status: 500 },
		);
	}
}
