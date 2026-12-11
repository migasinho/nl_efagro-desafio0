import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import {
	extractTimestamp,
	validateAndNormalizeDate,
} from '@/lib/omni-date-utils';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import { requirePlan } from '@/lib/plan-auth';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
	try {
		const planAuth = await requirePlan(request, 'omni');
		if (!planAuth.authorized) return planAuth.response;

		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient, instance: resolvedInstance } =
			await getZapiClientForInstance();
		const { searchParams } = new URL(request.url);
		const filter = searchParams.get('filter') || 'all';
		const search = searchParams.get('search') || '';
		const forceSync = searchParams.get('sync') === 'true'; // Sincronizar forçado

		// Filtros avançados
		const dateFrom = searchParams.get('dateFrom');
		const dateTo = searchParams.get('dateTo');
		const leadSteps =
			searchParams.get('leadSteps')?.split(',').filter(Boolean) || [];
		const attendants =
			searchParams.get('attendants')?.split(',').filter(Boolean) || [];
		const hasUnread = searchParams.get('hasUnread') === 'true';
		const isPinned = searchParams.get('isPinned') === 'true';
		const timeRange = searchParams.get('timeRange'); // today, yesterday, week, month
		const noLeadStep = searchParams.get('noLeadStep') === 'true';

		// Verificar se precisa sincronizar com ZAPI
		let totalChats: number;
		try {
			totalChats = await prisma.omniChat.count();
		} catch {
			// Tabelas Omni inexistentes ou schema desatualizado (ex: P2022)
			return NextResponse.json({ chats: [], stats: null });
		}
		const shouldSync = totalChats === 0 || forceSync;

		// Função para extrair texto da mensagem
		const _extractMessageText = (lastMessage: any): string | null => {
			if (!lastMessage) return null;

			// Se já for string, retorna
			if (typeof lastMessage === 'string') return lastMessage;

			// Se for objeto, extrair o texto
			if (typeof lastMessage === 'object') {
				if (lastMessage.conversation) return lastMessage.conversation;
				if (lastMessage.extendedTextMessage?.text)
					return lastMessage.extendedTextMessage.text;
				if (lastMessage.imageMessage?.caption)
					return lastMessage.imageMessage.caption || '[Imagem]';
				if (lastMessage.videoMessage?.caption)
					return lastMessage.videoMessage.caption || '[Vídeo]';
				if (lastMessage.audioMessage) return '[Áudio]';
				if (lastMessage.documentMessage?.fileName)
					return `[Documento: ${lastMessage.documentMessage.fileName}]`;
				if (lastMessage.contactMessage?.displayName)
					return `[Contato: ${lastMessage.contactMessage.displayName}]`;
				return '[Mensagem]';
			}

			return null;
		};

		if (shouldSync) {
			// Buscar instância padrão (primeira instância conectada ou pela variável de ambiente)
			const instanceName = resolvedInstance?.instanceName || 'default';
			let instanceId: string | null = null;
			try {
				const instance = await prisma.omniInstance.findUnique({
					where: { instanceName },
					select: { id: true },
				});
				instanceId = instance?.id || null;
			} catch {
				// Tabela OmniInstance inexistente; continuar com instanceId=null
			}

			// Buscar chats da ZAPI
			const zapiChats = await zapiClient.fetchChats();

			// Sincronizar com banco de dados apenas se houver chats
			if (zapiChats.length > 0) {
				for (const zapiChat of zapiChats) {
					try {
						// ZAPI usa phone diretamente, precisamos adicionar @s.whatsapp.net
						const phone = zapiChat.phone;
						if (!phone) {
							console.warn(
								`⚠️ [ZAPI Sync] Chat sem phone, pulando...`,
								zapiChat,
							);
							continue;
						}

						const chatId = phone.includes('@')
							? phone
							: `${phone}@s.whatsapp.net`;

						// Pular se chatId for null, inválido ou status@broadcast
						if (!chatId || chatId === 'null' || chatId === 'status@broadcast') {
							continue;
						}

						// Pular grupos por enquanto (terminam com @g.us)
						if (chatId.endsWith('@g.us')) {
							continue;
						}

						// Extrair texto da última mensagem
						// A ZAPI pode retornar a última mensagem em diferentes formatos
						let lastMessageText: string | null = null;

						if (typeof zapiChat.lastMessage === 'string') {
							lastMessageText = zapiChat.lastMessage;
						} else if (
							zapiChat.lastMessage &&
							typeof zapiChat.lastMessage === 'object'
						) {
							// Se for objeto, extrair o texto
							const lastMsg = zapiChat.lastMessage as any;
							if (lastMsg.text) {
								lastMessageText = lastMsg.text;
							} else if (lastMsg.message) {
								lastMessageText = lastMsg.message;
							} else if (lastMsg.conversation) {
								lastMessageText = lastMsg.conversation;
							} else if (lastMsg.body) {
								lastMessageText = lastMsg.body;
							}
						}

						// Se ainda não tiver mensagem, tentar extrair de campos alternativos do objeto chat
						// A ZAPI pode retornar a última mensagem em diferentes campos
						if (!lastMessageText && zapiChat.phone) {
							// Verificar outros campos possíveis no objeto chat
							const chatObj = zapiChat as any;
							if (chatObj.lastMessageText) {
								lastMessageText = chatObj.lastMessageText;
							} else if (chatObj.preview) {
								lastMessageText = chatObj.preview;
							} else if (chatObj.previewMessage) {
								lastMessageText = chatObj.previewMessage;
							}

							// Se ainda não tiver, buscar a última mensagem do BANCO DE DADOS
							// A ZAPI não tem endpoint para buscar mensagens antigas
							if (!lastMessageText) {
								try {
									const lastMessageFromDB = await prisma.omniMessage.findFirst({
										where: { chatId },
										orderBy: { timestamp: 'desc' },
										select: {
											content: true,
											timestamp: true,
											mediaType: true,
										},
									});

									if (lastMessageFromDB) {
										lastMessageText =
											lastMessageFromDB.content ||
											(lastMessageFromDB.mediaType
												? `[${lastMessageFromDB.mediaType}]`
												: null);

										// Usar timestamp do banco se não houver outro
										if (!zapiChat.lastMessageTime) {
											zapiChat.lastMessageTime =
												lastMessageFromDB.timestamp.getTime() / 1000;
										}
									} else {
										lastMessageText = null;
									}
								} catch (dbError) {
									console.warn(
										`⚠️ [ZAPI Sync] Erro ao buscar última mensagem do banco:`,
										dbError,
									);
									lastMessageText = null;
								}
							}
						}

						// Buscar informações do contato
						let contactName = zapiChat.name || null;
						const pushName = zapiChat.pushName || null;
						const profilePicUrl = zapiChat.profilePicture || null;

						// Se não tiver nome, usar o número do telefone
						if (!contactName) {
							contactName = phone.split('@')[0];
						}

						// Usar upsert para criar ou atualizar contato
						await prisma.omniContact.upsert({
							where: { id: chatId },
							create: {
								id: chatId,
								name: contactName,
								pushName: pushName,
								profilePicUrl: profilePicUrl,
								instanceId: instanceId,
							},
							update: {
								name: contactName,
								pushName: pushName,
								profilePicUrl: profilePicUrl,
								instanceId: instanceId || undefined, // Só atualiza se instanceId for fornecido
							},
						});

						// Extrair e validar timestamp da última mensagem
						// A ZAPI pode retornar em diferentes formatos
						const rawTimestamp =
							extractTimestamp(zapiChat) || zapiChat.lastMessageTime;
						const lastMessageTime = validateAndNormalizeDate(rawTimestamp);

						// Debug apenas para timestamps problemáticos
						if (
							rawTimestamp &&
							typeof rawTimestamp === 'string' &&
							rawTimestamp.includes('+057')
						) {
							console.warn(
								`⚠️ [ZAPI Sync] Chat ${phone}: timestamp problemático detectado: ${rawTimestamp}, usando data atual`,
							);
						}

						// Usar upsert para criar ou atualizar chat
						await prisma.omniChat.upsert({
							where: { id: chatId },
							create: {
								id: chatId,
								contactId: chatId,
								lastMessage: lastMessageText,
								lastMessageTime: lastMessageTime,
								unreadCount: zapiChat.unreadCount || 0,
								assignedTo: 'Agente IA',
								userId: null,
							},
							update: {
								lastMessage: lastMessageText,
								lastMessageTime: lastMessageTime,
								unreadCount: zapiChat.unreadCount || 0,
							},
						});
					} catch (syncError: any) {
						// Log mais detalhado para erros de data
						if (
							syncError?.message?.includes('DateTime') ||
							syncError?.message?.includes('Could not convert')
						) {
							console.error(
								`⚠️ [ZAPI Sync] Erro de data ao sincronizar chat ${zapiChat.phone}:`,
								{
									error: syncError.message,
									lastMessageTime: zapiChat.lastMessageTime,
									chatData: {
										phone: zapiChat.phone,
										name: zapiChat.name,
										lastMessage: zapiChat.lastMessage,
									},
								},
							);
						} else {
							console.error(
								`❌ [ZAPI Sync] Erro ao sincronizar chat ${zapiChat.phone}:`,
								syncError,
							);
						}
						// Continua com o próximo chat
					}
				}
			}
		}

		// Buscar chats do banco com filtros
		const whereClause: any = {};
		const andConditions: any[] = [];

		// Filtro básico (all, mine, ia)
		if (filter === 'mine') {
			whereClause.userId = userPayload.id;
		} else if (filter === 'ia') {
			whereClause.userId = null;
			whereClause.assignedTo = 'Agente IA';
		} else if (filter === 'unassigned') {
			whereClause.userId = null;
		}

		// Filtro de busca por texto
		if (search) {
			whereClause.OR = [
				{ contact: { name: { contains: search, mode: 'insensitive' } } },
				{ contact: { pushName: { contains: search, mode: 'insensitive' } } },
				{ lastMessage: { contains: search, mode: 'insensitive' } },
			];
		}

		// Filtro por intervalo de tempo predefinido
		if (timeRange) {
			const now = new Date();
			let startDate: Date;
			let endDate = new Date(now);

			switch (timeRange) {
				case 'today':
					startDate = new Date(
						now.getFullYear(),
						now.getMonth(),
						now.getDate(),
					);
					break;
				case 'yesterday':
					startDate = new Date(
						now.getFullYear(),
						now.getMonth(),
						now.getDate() - 1,
					);
					endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
					break;
				case 'week':
					startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
					break;
				case 'month':
					startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
					break;
				default:
					startDate = new Date(0); // Início do tempo Unix
			}

			andConditions.push({
				lastMessageTime: {
					gte: startDate,
					lte: endDate,
				},
			});
		}

		// Filtro por data personalizada
		if (dateFrom || dateTo) {
			const dateFilter: any = {};
			if (dateFrom) {
				dateFilter.gte = new Date(dateFrom);
			}
			if (dateTo) {
				const endDate = new Date(dateTo);
				endDate.setHours(23, 59, 59, 999);
				dateFilter.lte = endDate;
			}
			andConditions.push({ lastMessageTime: dateFilter });
		}

		// Filtro por lead_step
		if (leadSteps.length > 0 || noLeadStep) {
			const leadStepConditions: any[] = [];

			if (leadSteps.length > 0) {
				leadStepConditions.push({ lead_step: { in: leadSteps } });
			}

			if (noLeadStep) {
				leadStepConditions.push({ lead_step: null });
			}

			if (leadStepConditions.length > 0) {
				andConditions.push({ OR: leadStepConditions });
			}
		}

		// Filtro por atendentes
		if (attendants.length > 0) {
			const attendantConditions: any[] = [];

			if (attendants.includes('ia')) {
				attendantConditions.push({ assignedTo: 'Agente IA' });
			}

			const humanAttendants = attendants.filter((a) => a !== 'ia');
			if (humanAttendants.length > 0) {
				attendantConditions.push({ userId: { in: humanAttendants } });
			}

			if (attendantConditions.length > 0) {
				andConditions.push({ OR: attendantConditions });
			}
		}

		// Filtro por mensagens não lidas
		if (hasUnread) {
			andConditions.push({ unreadCount: { gt: 0 } });
		}

		// Filtro por fixados
		if (isPinned) {
			andConditions.push({ isPinned: true });
		}

		// Combinar todos os filtros AND
		if (andConditions.length > 0) {
			whereClause.AND = andConditions;
		}

		let chats: Awaited<ReturnType<typeof prisma.omniChat.findMany>>;
		try {
			chats = await prisma.omniChat.findMany({
				where: whereClause,
				include: {
					contact: true,
				},
				orderBy: [{ isPinned: 'desc' }, { lastMessageTime: 'desc' }],
			});
		} catch {
			// Tabelas Omni inexistentes ou schema desatualizado (ex: P2022)
			return NextResponse.json({ chats: [], stats: null });
		}

		// Buscar informações dos usuários manualmente
		const userIds = chats
			.map((c) => c.userId)
			.filter((id): id is string => id !== null);

		const users =
			userIds.length > 0
				? await prisma.user_System.findMany({
						where: { id: { in: userIds } },
						select: { id: true, nome: true },
					})
				: [];

		// Adicionar dados do usuário aos chats
		const chatsWithUsers = chats.map((chat) => ({
			...chat,
			user: chat.userId
				? users.find((u) => u.id === chat.userId) || null
				: null,
		}));

		// Buscar estatísticas para o painel de filtros (apenas se solicitado)
		const includeStats = searchParams.get('includeStats') === 'true';
		let stats = null;

		if (includeStats) {
			try {
				const now = new Date();
				const todayStart = new Date(
					now.getFullYear(),
					now.getMonth(),
					now.getDate(),
				);
				const yesterdayStart = new Date(
					now.getFullYear(),
					now.getMonth(),
					now.getDate() - 1,
				);
				const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
				const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

				// Estatísticas por período
				const [
					totalChatsCount,
					todayChats,
					yesterdayChats,
					weekChats,
					monthChats,
					unreadChats,
					pinnedChats,
					iaChats,
					leadStepStats,
					attendantStats,
				] = await Promise.all([
					prisma.omniChat.count(),
					prisma.omniChat.count({
						where: { lastMessageTime: { gte: todayStart } },
					}),
					prisma.omniChat.count({
						where: {
							lastMessageTime: {
								gte: yesterdayStart,
								lt: todayStart,
							},
						},
					}),
					prisma.omniChat.count({
						where: { lastMessageTime: { gte: weekAgo } },
					}),
					prisma.omniChat.count({
						where: { lastMessageTime: { gte: monthAgo } },
					}),
					prisma.omniChat.count({
						where: { unreadCount: { gt: 0 } },
					}),
					prisma.omniChat.count({
						where: { isPinned: true },
					}),
					prisma.omniChat.count({
						where: { assignedTo: 'Agente IA' },
					}),
					prisma.omniChat.groupBy({
						by: ['lead_step'],
						_count: { id: true },
					}),
					prisma.omniChat.groupBy({
						by: ['userId', 'assignedTo'],
						_count: { id: true },
					}),
				]);

				// Formatar estatísticas de lead_step
				const leadStepsFormatted = leadStepStats.reduce(
					(acc: Record<string, number>, item) => {
						const step = item.lead_step || 'Sem etapa';
						acc[step] = item._count.id;
						return acc;
					},
					{},
				);

				// Formatar estatísticas de atendentes
				const attendantsCount = attendantStats.reduce(
					(acc: Record<string, { count: number; name: string }>, item) => {
						if (item.assignedTo === 'Agente IA') {
							acc.ia = { count: item._count.id, name: 'Agente IA' };
						} else if (item.userId) {
							const user = users.find((u) => u.id === item.userId);
							acc[item.userId] = {
								count: item._count.id,
								name: user?.nome || 'Desconhecido',
							};
						}
						return acc;
					},
					{},
				);

				stats = {
					total: totalChatsCount,
					byPeriod: {
						today: todayChats,
						yesterday: yesterdayChats,
						week: weekChats,
						month: monthChats,
					},
					unread: unreadChats,
					pinned: pinnedChats,
					ia: iaChats,
					leadSteps: leadStepsFormatted,
					attendants: attendantsCount,
				};
			} catch {
				// Stats opcional; em caso de erro nas tabelas Omni, continuar sem stats
			}
		}

		return NextResponse.json({ chats: chatsWithUsers, stats });
	} catch (error) {
		console.error('Erro ao buscar chats:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar chats' },
			{ status: 500 },
		);
	}
}
