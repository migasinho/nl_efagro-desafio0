import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

// Alias compatível para chamadas em /api/chat-status (com hífen)

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { status } = await request.json();

		// SEGURANÇA: userId vem da sessão — ignora qualquer userId do body.
		const userId = auth.userId;

		if (!status) {
			return NextResponse.json(
				{ error: 'status é obrigatório' },
				{ status: 400 },
			);
		}

		if (!['online', 'offline', 'ausente'].includes(status)) {
			return NextResponse.json(
				{ error: 'Status inválido. Use: online, offline ou ausente' },
				{ status: 400 },
			);
		}

		const chatStatus = await prisma.chatStatus.upsert({
			where: { userId },
			update: { status, ultimoAcesso: new Date() },
			create: { userId, status, ultimoAcesso: new Date() },
		});

		return NextResponse.json(chatStatus);
	} catch (error) {
		console.error('Erro ao atualizar status (alias):', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar status' },
			{ status: 500 },
		);
	}
}
