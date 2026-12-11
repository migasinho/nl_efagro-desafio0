import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

type RouteContext = {
	params: Promise<{
		id: string;
	}>;
};

// GET: Obter conversa com mensagens
export async function GET(
	_request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id } = await context.params;

		const chat = await prisma.iAChat.findFirst({
			where: {
				id,
				userId: session.userId, // Garantir que o usuário só acessa suas conversas
			},
			include: {
				messages: {
					orderBy: {
						sequenceOrder: 'asc',
					},
				},
			},
		});

		if (!chat) {
			return NextResponse.json(
				{ error: 'Conversa não encontrada' },
				{ status: 404 },
			);
		}

		return NextResponse.json(chat);
	} catch (error) {
		console.error('Erro ao obter conversa:', error);
		return NextResponse.json(
			{ error: 'Erro ao obter conversa' },
			{ status: 500 },
		);
	}
}

// PUT: Atualizar conversa (título, metadata, arquivar)
export async function PUT(
	request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id } = await context.params;
		const body = await request.json();
		const { title, metadata, isArchived } = body;

		// Verificar se a conversa pertence ao usuário
		const existingChat = await prisma.iAChat.findFirst({
			where: {
				id,
				userId: session.userId,
			},
		});

		if (!existingChat) {
			return NextResponse.json(
				{ error: 'Conversa não encontrada' },
				{ status: 404 },
			);
		}

		// Atualizar apenas campos fornecidos
		const updateData: any = {};
		if (title !== undefined) updateData.title = title;
		if (metadata !== undefined) updateData.metadata = metadata;
		if (isArchived !== undefined) updateData.isArchived = isArchived;

		const chat = await prisma.iAChat.update({
			where: { id },
			data: updateData,
			select: {
				id: true,
				title: true,
				createdAt: true,
				updatedAt: true,
				isArchived: true,
				metadata: true,
			},
		});

		return NextResponse.json(chat);
	} catch (error) {
		console.error('Erro ao atualizar conversa:', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar conversa' },
			{ status: 500 },
		);
	}
}

// DELETE: Deletar conversa
export async function DELETE(
	_request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id } = await context.params;

		// Verificar se a conversa pertence ao usuário
		const existingChat = await prisma.iAChat.findFirst({
			where: {
				id,
				userId: session.userId,
			},
		});

		if (!existingChat) {
			return NextResponse.json(
				{ error: 'Conversa não encontrada' },
				{ status: 404 },
			);
		}

		// Deletar conversa (mensagens serão deletadas em cascade)
		await prisma.iAChat.delete({
			where: { id },
		});

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error('Erro ao deletar conversa:', error);
		return NextResponse.json(
			{ error: 'Erro ao deletar conversa' },
			{ status: 500 },
		);
	}
}
