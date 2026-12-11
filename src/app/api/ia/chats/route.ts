import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET: Listar conversas do usuário
export async function GET(request: NextRequest) {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { searchParams } = new URL(request.url);
		const search = searchParams.get('search') || '';
		const archived = searchParams.get('archived') === 'true';
		const limit = parseInt(searchParams.get('limit') || '50', 10);
		const offset = parseInt(searchParams.get('offset') || '0', 10);

		// Construir filtros
		const where: any = {
			userId: session.userId,
			isArchived: archived,
		};

		if (search) {
			where.title = {
				contains: search,
				mode: 'insensitive',
			};
		}

		// Buscar conversas
		const [chats, total] = await Promise.all([
			prisma.iAChat.findMany({
				where,
				orderBy: {
					updatedAt: 'desc',
				},
				take: limit,
				skip: offset,
				select: {
					id: true,
					title: true,
					createdAt: true,
					updatedAt: true,
					isArchived: true,
					metadata: true,
					_count: {
						select: {
							messages: true,
						},
					},
				},
			}),
			prisma.iAChat.count({ where }),
		]);

		return NextResponse.json({
			chats,
			total,
			limit,
			offset,
		});
	} catch (error) {
		console.error('Erro ao listar conversas:', error);
		return NextResponse.json(
			{ error: 'Erro ao listar conversas' },
			{ status: 500 },
		);
	}
}

// POST: Criar nova conversa
export async function POST(request: NextRequest) {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const body = await request.json();
		const { title, metadata } = body;

		const chat = await prisma.iAChat.create({
			data: {
				userId: session.userId,
				title: title || 'Nova Conversa',
				metadata: metadata || {},
			},
			select: {
				id: true,
				title: true,
				createdAt: true,
				updatedAt: true,
				isArchived: true,
				metadata: true,
			},
		});

		return NextResponse.json(chat, { status: 201 });
	} catch (error) {
		console.error('Erro ao criar conversa:', error);
		return NextResponse.json(
			{ error: 'Erro ao criar conversa' },
			{ status: 500 },
		);
	}
}
