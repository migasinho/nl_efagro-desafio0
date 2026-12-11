import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';
import { emitToUsers } from '@/lib/socket-emitter';

// POST - Enviar uma mensagem
export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { destinatarioId, conteudo, arquivo } = await request.json();

		// SEGURANÇA: o remetente é sempre o usuário da sessão. Qualquer remetenteId
		// enviado no body é ignorado para impedir spoofing.
		const remetenteId = auth.userId;

		if (!destinatarioId || (!conteudo && !arquivo)) {
			return NextResponse.json(
				{
					error: 'destinatarioId e (conteudo ou arquivo) são obrigatórios',
				},
				{ status: 400 },
			);
		}

		const mensagem = await prisma.chatMensagem.create({
			data: {
				remetenteId,
				destinatarioId,
				conteudo: conteudo || '',
				lida: false,
				arquivo: arquivo || null,
			},
		});

		if (destinatarioId === 'grupo') {
			const usuariosAtivos = await prisma.user_System.findMany({
				where: { ativo: true },
				select: { id: true },
			});
			const userIds = usuariosAtivos
				.map((u) => u.id)
				.filter((id) => id !== remetenteId);
			await emitToUsers(userIds, 'message:received', mensagem);
		}

		return NextResponse.json(mensagem);
	} catch (error) {
		console.error('Erro ao enviar mensagem:', error);
		return NextResponse.json(
			{ error: 'Erro ao enviar mensagem' },
			{ status: 500 },
		);
	}
}

// GET - Buscar mensagens de uma conversa
export async function GET(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const outroUsuarioId = searchParams.get('outroUsuarioId');
		const limit = searchParams.get('limit') || '100';

		// SEGURANÇA: usuarioId vem da sessão, não da querystring (evita IDOR).
		const usuarioId = auth.userId;

		if (!outroUsuarioId) {
			return NextResponse.json(
				{ error: 'outroUsuarioId é obrigatório' },
				{ status: 400 },
			);
		}

		if (outroUsuarioId === 'grupo') {
			const mensagens = await prisma.chatMensagem.findMany({
				where: { destinatarioId: 'grupo' },
				orderBy: { createdAt: 'asc' },
				take: parseInt(limit, 10),
			});
			return NextResponse.json(mensagens);
		}

		const mensagens = await prisma.chatMensagem.findMany({
			where: {
				OR: [
					{
						remetenteId: usuarioId,
						destinatarioId: outroUsuarioId,
					},
					{
						remetenteId: outroUsuarioId,
						destinatarioId: usuarioId,
					},
				],
			},
			orderBy: {
				createdAt: 'asc',
			},
			take: parseInt(limit, 10),
		});

		await prisma.chatMensagem.updateMany({
			where: {
				remetenteId: outroUsuarioId,
				destinatarioId: usuarioId,
				lida: false,
			},
			data: {
				lida: true,
			},
		});

		return NextResponse.json(mensagens);
	} catch (error) {
		console.error('Erro ao buscar mensagens:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar mensagens' },
			{ status: 500 },
		);
	}
}
