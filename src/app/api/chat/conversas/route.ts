import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

// GET - Listar conversas recentes do usuário
export async function GET(_request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		// SEGURANÇA: ignorar querystring. Usar sempre o userId da sessão para evitar IDOR.
		const usuarioId = auth.userId;

		// Buscar todas as mensagens do usuário (1-on-1)
		const mensagens = await prisma.chatMensagem.findMany({
			where: {
				OR: [{ remetenteId: usuarioId }, { destinatarioId: usuarioId }],
			},
			orderBy: {
				createdAt: 'desc',
			},
		});

		// Buscar mensagens do grupo
		const mensagensGrupo = await prisma.chatMensagem.findMany({
			where: { destinatarioId: 'grupo' },
			orderBy: { createdAt: 'desc' },
		});

		// Organizar por conversa
		const conversasMap = new Map<
			string,
			{
				usuarioId: string;
				ultimaMensagem: (typeof mensagens)[0];
				mensagensNaoLidas: number;
			}
		>();

		for (const mensagem of mensagens) {
			const outroUsuarioId =
				mensagem.remetenteId === usuarioId
					? mensagem.destinatarioId
					: mensagem.remetenteId;

			if (!conversasMap.has(outroUsuarioId)) {
				conversasMap.set(outroUsuarioId, {
					usuarioId: outroUsuarioId,
					ultimaMensagem: mensagem,
					mensagensNaoLidas: 0,
				});
			}

			// Contar mensagens não lidas (1-on-1)
			if (mensagem.destinatarioId === usuarioId && !mensagem.lida) {
				// biome-ignore lint/style/noNonNullAssertion: entrada garantida pelo `!conversasMap.has(...)` acima, no mesmo loop
				const conversa = conversasMap.get(outroUsuarioId)!;
				conversa.mensagensNaoLidas++;
			}
		}

		// Adicionar conversa do grupo (sempre primeiro item)
		const ultimaMensagemGrupo = mensagensGrupo[0];
		const grupoNaoLidas = mensagensGrupo.filter(
			(m) => m.remetenteId !== usuarioId,
		).length;
		const grupoUltimaMsg =
			ultimaMensagemGrupo ??
			({
				conteudo: '',
				createdAt: new Date(0),
				remetenteId: '',
			} as (typeof mensagens)[0]);
		conversasMap.set('grupo', {
			usuarioId: 'grupo',
			ultimaMensagem: grupoUltimaMsg,
			mensagensNaoLidas: grupoNaoLidas,
		});

		// Converter para array: grupo primeiro, depois ordenar por última mensagem (mais recente no topo)
		const conversas = Array.from(conversasMap.values());
		const grupoConversa = conversas.find((c) => c.usuarioId === 'grupo');
		const outrasConversas = conversas
			.filter((c) => c.usuarioId !== 'grupo')
			.sort(
				(a, b) =>
					new Date(b.ultimaMensagem.createdAt).getTime() -
					new Date(a.ultimaMensagem.createdAt).getTime(),
			);
		const conversasOrdenadas = grupoConversa
			? [grupoConversa, ...outrasConversas]
			: outrasConversas;

		// Buscar informações dos usuários (excluir grupo)
		const usuariosIds = conversasOrdenadas
			.map((c) => c.usuarioId)
			.filter((id) => id !== 'grupo');
		const usuarios = await prisma.user_System.findMany({
			where: {
				id: {
					in: usuariosIds,
				},
			},
			select: {
				id: true,
				nome: true,
				cargo: true,
			},
		});

		// Buscar status dos usuários
		const statusList = await prisma.chatStatus.findMany({
			where: {
				userId: {
					in: usuariosIds,
				},
			},
		});

		type UsuarioTipo = {
			id: string;
			nome: string | null;
			cargo: string | null;
		};
		type StatusTipo = { userId: string; status?: string; ultimoAcesso?: Date };

		const usuariosMap = new Map<string, UsuarioTipo>(
			usuarios.map((u: UsuarioTipo) => [u.id, u]),
		);
		const statusMap = new Map<string, StatusTipo>(
			statusList.map((s: StatusTipo) => [s.userId, s]),
		);

		// Combinar informações
		const conversasCompletas = conversasOrdenadas.map((conversa) => {
			if (conversa.usuarioId === 'grupo') {
				return {
					usuarioId: 'grupo',
					usuarioNome: 'Grupo - Todos',
					usuarioCargo: '',
					status: 'online' as const,
					ultimoAcesso: conversa.ultimaMensagem.createdAt,
					ultimaMensagem: {
						conteudo: conversa.ultimaMensagem.conteudo,
						createdAt: conversa.ultimaMensagem.createdAt,
						enviada: conversa.ultimaMensagem.remetenteId === usuarioId,
					},
					mensagensNaoLidas: conversa.mensagensNaoLidas,
				};
			}
			const usuario = usuariosMap.get(conversa.usuarioId);
			const status = statusMap.get(conversa.usuarioId);

			return {
				usuarioId: conversa.usuarioId,
				usuarioNome: usuario?.nome || 'Usuário Desconhecido',
				usuarioCargo: usuario?.cargo || '',
				status: status?.status || 'offline',
				ultimoAcesso: status?.ultimoAcesso || new Date(),
				ultimaMensagem: {
					conteudo: conversa.ultimaMensagem.conteudo,
					createdAt: conversa.ultimaMensagem.createdAt,
					enviada: conversa.ultimaMensagem.remetenteId === usuarioId,
				},
				mensagensNaoLidas: conversa.mensagensNaoLidas,
			};
		});

		return NextResponse.json(conversasCompletas);
	} catch (error) {
		console.error('Erro ao buscar conversas:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar conversas' },
			{ status: 500 },
		);
	}
}
