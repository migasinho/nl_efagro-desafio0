import { type NextRequest, NextResponse } from 'next/server';
import {
	extractTimestamp,
	validateAndNormalizeDate,
} from '@/lib/omni-date-utils';
import { downloadAndSaveMedia } from '@/lib/omni-media';
import prisma from '@/lib/prisma';

/** Valor padrão de is_active quando banco está indisponível (schema desatualizado) */
const DEFAULT_IA_ACTIVE = process.env.OMNI_IA_ACTIVE_DEFAULT !== 'false';

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();

		// Extrair messageId para verificar duplicação ANTES de enviar para N8N
		const messageId = extractMessageId(body);

		// Verificar se é uma mensagem e se já foi processada (evitar duplicação no N8N)
		const isMessageEvent =
			body.event === 'message' ||
			body.event === 'messages.upsert' ||
			body.event === 'MESSAGES_UPSERT' ||
			body.phone ||
			body.messageId;

		// Só enviar para N8N se não for mensagem duplicada
		if (isMessageEvent && messageId) {
			const existingMessage = await prisma.omniMessage.findUnique({
				where: { messageId },
			});

			if (existingMessage) {
				// Mensagem já processada, não enviar para N8N novamente
				console.log(`⚠️ Mensagem duplicada ignorada (messageId: ${messageId})`);
				return NextResponse.json({ success: true, duplicate: true });
			}
		}

		// Repassar webhook para n8n (não esperar resposta para não atrasar processamento)
		forwardToN8N(body, body.instance).catch((err) => {
			// Silencioso - não deve afetar o processamento principal
			console.warn('⚠️ Falha ao repassar webhook para n8n:', err.message);
		});

		// ZAPI pode enviar eventos em diferentes formatos
		// Verificar se é evento da ZAPI (formato pode variar)
		if (body.event) {
			// Processar eventos da ZAPI
			switch (body.event) {
				case 'message':
				case 'messages.upsert':
				case 'MESSAGES_UPSERT':
					await handleNewMessage(body, body.instance);
					break;

				case 'message-status':
				case 'messages.update':
				case 'MESSAGES_UPDATE':
					await handleMessageUpdate(body);
					break;

				case 'connection':
				case 'connection.update':
				case 'CONNECTION_UPDATE':
					await handleConnectionUpdate(body.instance, body);
					break;

				default:
					// Tentar processar como mensagem direta
					if (body.phone || body.messageId) {
						await handleNewMessage(body, body.instance);
					}
			}
		} else if (body.phone || body.messageId) {
			// ZAPI pode enviar mensagens diretamente sem campo "event"
			await handleNewMessage(body, body.instance);
		}

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error('Erro ao processar webhook:', error);
		return NextResponse.json({ success: false }, { status: 500 });
	}
}

/**
 * Extrai o messageId do payload do webhook
 * Suporta diferentes formatos da ZAPI
 */
function extractMessageId(data: any): string | null {
	// ZAPI formato direto
	if (data.messageId || data.id) {
		return data.messageId || data.id;
	}

	// Formato com array de mensagens
	const message = data.messages?.[0] || data;

	if (message.key?.id) {
		return message.key.id;
	}

	if (message.messageId || message.id) {
		return message.messageId || message.id;
	}

	return null;
}

/**
 * Repassar webhook para n8n (forward)
 * Envia exatamente o mesmo payload recebido da ZAPI
 * Só envia se a IA de atendimento estiver ativa (is_active = true)
 * Busca webhookUrl do banco (multi-tenant) com fallback para env var
 */
async function forwardToN8N(payload: any, instanceNameHint?: string) {
	let instance: { is_active: boolean; webhookUrl: string | null } | null = null;

	try {
		if (instanceNameHint) {
			instance = await prisma.omniInstance.findUnique({
				where: { instanceName: instanceNameHint },
				select: { is_active: true, webhookUrl: true },
			});
		}

		if (!instance) {
			const zapiId = payload?.instanceId || payload?.instance?.id;
			if (zapiId) {
				instance = await prisma.omniInstance.findFirst({
					where: { zapiInstanceId: zapiId },
					select: { is_active: true, webhookUrl: true },
				});
			}
		}

		if (!instance) {
			instance = await prisma.omniInstance.findFirst({
				where: { status: { not: 'deleted' } },
				orderBy: { updatedAt: 'desc' },
				select: { is_active: true, webhookUrl: true },
			});
		}
	} catch {
		// Schema desatualizado (P2022) ou tabela inexistente - usar fallback env
		instance = null;
	}

	const n8nWebhookUrl = instance?.webhookUrl || process.env.N8N_WEBHOOK_URL;

	if (!n8nWebhookUrl) {
		return;
	}

	const isActive = instance?.is_active ?? DEFAULT_IA_ACTIVE;
	if (!isActive) {
		console.log('🤖 [IA] Agente IA desativado - Webhook NÃO enviado para N8N');
		return;
	}

	try {
		await fetch(n8nWebhookUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(payload),
		});
		console.log('🤖 [IA] Webhook enviado para N8N - Agente IA ativo');
	} catch (error) {
		throw new Error(
			`N8N forward failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
		);
	}
}

async function handleNewMessage(data: any, instanceName?: string) {
	try {
		// ZAPI pode enviar mensagens em formato diferente
		const message = data.messages?.[0] || data;

		// Extrair dados da mensagem ZAPI
		let chatId: string | null = null;
		let messageId: string | null = null;
		let isFromMe = false;
		let pushName: string | null = null;

		// ZAPI formato direto
		if (data.phone) {
			chatId = data.phone.includes('@')
				? data.phone
				: `${data.phone}@s.whatsapp.net`;
			messageId = data.messageId || data.id;
			isFromMe = data.fromMe || false;
			pushName = data.pushName || data.chatName || null;
		} else if (message.key) {
			// Formato Evolution API (compatibilidade)
			chatId = message.key.remoteJid;
			messageId = message.key.id;
			isFromMe = message.key.fromMe;
			pushName = message.pushName || null;
		} else if (message.phone) {
			// Outro formato possível
			chatId = message.phone.includes('@')
				? message.phone
				: `${message.phone}@s.whatsapp.net`;
			messageId = message.messageId || message.id;
			isFromMe = message.fromMe || false;
			pushName = message.pushName || null;
		}

		if (!chatId || !messageId) {
			return;
		}

		// Ignorar mensagens de grupos (por enquanto)
		if (chatId.endsWith('@g.us')) {
			return;
		}

		// Buscar instância pelo nome (se fornecido)
		let instanceId: string | null = null;
		const instanceNameToUse =
			instanceName || process.env.ZAPI_INSTANCE_ID || 'default';
		try {
			const instance = await prisma.omniInstance.findUnique({
				where: { instanceName: instanceNameToUse },
				select: { id: true },
			});
			instanceId = instance?.id || null;
		} catch {
			// Schema desatualizado - continuar com instanceId=null
		}

		// Verificar se mensagem já existe
		const existingMessage = await prisma.omniMessage.findUnique({
			where: { messageId },
		});

		if (existingMessage) {
			return;
		}

		// Extrair conteúdo da mensagem
		let content = '';
		let mediaUrl = null;
		let mediaType = null;
		let fileName = null;
		let caption = null;

		// ZAPI envia text como objeto: { message: "texto" }
		if (data.text && typeof data.text === 'object' && data.text.message) {
			content = data.text.message;
		} else if (typeof data.text === 'string') {
			content = data.text;
		} else if (data.content) {
			content = data.content;
		} else if (data.body) {
			content = data.body;
		} else if (typeof data.message === 'string') {
			content = data.message;
		} else if (
			message.text &&
			typeof message.text === 'object' &&
			message.text.message
		) {
			content = message.text.message;
		} else if (typeof message.text === 'string') {
			content = message.text;
		} else if (message.content) {
			content = message.content;
		} else if (message.body) {
			content = message.body;
		} else if (typeof message.message === 'string') {
			content = message.message;
		} else {
			content = '';
		}

		// ZAPI não envia tipo específico no campo "type", detectar pela presença dos campos de mídia
		const _messageType =
			data.type || data.messageType || message.type || message.messageType;

		// ZAPI envia mídias como OBJETOS com propriedades específicas
		if (data.image || message.image) {
			mediaType = 'image';
			const imageObj = data.image || message.image;

			// Extrair URL do objeto de imagem
			if (typeof imageObj === 'object') {
				mediaUrl = imageObj.imageUrl || imageObj.url || null;
				caption = imageObj.caption || data.caption || message.caption || null;
			} else {
				mediaUrl = imageObj;
				caption = data.caption || message.caption || null;
			}

			content = caption || '[Imagem]';
		} else if (data.video || message.video) {
			mediaType = 'video';
			const videoObj = data.video || message.video;

			// Extrair URL do objeto de vídeo
			if (typeof videoObj === 'object') {
				mediaUrl = videoObj.videoUrl || videoObj.url || null;
				caption = videoObj.caption || data.caption || message.caption || null;
			} else {
				mediaUrl = videoObj;
				caption = data.caption || message.caption || null;
			}

			content = caption || '[Vídeo]';
		} else if (data.audio || message.audio || data.ptt || message.ptt) {
			mediaType = 'audio';
			const audioObj = data.audio || message.audio || data.ptt || message.ptt;

			// Extrair URL do objeto de áudio
			if (typeof audioObj === 'object') {
				mediaUrl = audioObj.audioUrl || audioObj.url || null;
			} else {
				mediaUrl = audioObj;
			}

			content = '[Áudio]';
		} else if (
			data.document ||
			message.document ||
			data.documentUrl ||
			message.documentUrl
		) {
			mediaType = 'document';
			const documentObj = data.document || message.document;

			// Extrair URL e nome do arquivo do objeto de documento
			if (typeof documentObj === 'object') {
				mediaUrl = documentObj.documentUrl || documentObj.url || null;
				fileName =
					documentObj.fileName ||
					documentObj.filename ||
					data.fileName ||
					data.filename ||
					'documento';
			} else {
				mediaUrl =
					documentObj || data.documentUrl || message.documentUrl || null;
				fileName =
					data.fileName ||
					data.filename ||
					message.fileName ||
					message.filename ||
					'documento';
			}

			content = `[Documento: ${fileName}]`;
		} else if (data.sticker || message.sticker) {
			mediaType = 'sticker';
			const stickerObj = data.sticker || message.sticker;

			// Extrair URL do objeto de sticker
			if (typeof stickerObj === 'object') {
				mediaUrl = stickerObj.stickerUrl || stickerObj.url || null;
			} else {
				mediaUrl = stickerObj;
			}

			content = '[Sticker]';
		}

		// Fallback para formato Evolution API (compatibilidade)
		if (!content && message.message) {
			if (message.message.conversation) {
				content = message.message.conversation;
			} else if (message.message.extendedTextMessage) {
				content = message.message.extendedTextMessage.text;
			} else if (message.message.imageMessage) {
				mediaType = 'image';
				caption = message.message.imageMessage.caption;
				content = caption || '[Imagem]';
				if (messageId) {
					mediaUrl =
						(await downloadAndSaveMedia(messageId, 'image', null, chatId)) ||
						null;
				}
			} else if (message.message.videoMessage) {
				mediaType = 'video';
				caption = message.message.videoMessage.caption;
				content = caption || '[Vídeo]';
				if (messageId) {
					mediaUrl =
						(await downloadAndSaveMedia(messageId, 'video', null, chatId)) ||
						null;
				}
			} else if (message.message.audioMessage) {
				mediaType = 'audio';
				content = '[Áudio]';
				if (messageId) {
					mediaUrl =
						(await downloadAndSaveMedia(messageId, 'audio', null, chatId)) ||
						null;
				}
			} else if (message.message.documentMessage) {
				mediaType = 'document';
				fileName = message.message.documentMessage.fileName;
				content = `[Documento: ${fileName}]`;
				if (messageId) {
					mediaUrl =
						(await downloadAndSaveMedia(
							messageId,
							'document',
							fileName,
							chatId,
						)) || null;
				}
			}
		}

		// Verificar/criar contato
		let contact = await prisma.omniContact.findUnique({
			where: { id: chatId },
		});

		// Extrair informações do contato - ZAPI envia no formato específico
		const contactName =
			data.chatName ||
			data.senderName ||
			pushName ||
			data.name ||
			data.pushName ||
			message.name ||
			message.pushName ||
			message.chatName ||
			message.senderName ||
			null;

		const contactPushName =
			data.senderName ||
			data.chatName ||
			pushName ||
			data.pushName ||
			message.pushName ||
			message.senderName ||
			message.chatName ||
			null;

		// ZAPI envia foto no campo "photo" (não profilePicture)
		const profilePicUrl =
			data.photo ||
			data.senderPhoto ||
			data.profilePicture ||
			data.profilePicUrl ||
			data.profilePic ||
			message.photo ||
			message.senderPhoto ||
			message.profilePicture ||
			message.profilePicUrl ||
			message.profilePic ||
			null;

		if (!contact) {
			contact = await prisma.omniContact.create({
				data: {
					id: chatId,
					name: contactName,
					pushName: contactPushName,
					profilePicUrl: profilePicUrl,
					instanceId: instanceId,
				},
			});
		} else {
			// Atualizar contato existente
			contact = await prisma.omniContact.update({
				where: { id: chatId },
				data: {
					name: contactName || contact.name,
					pushName: contactPushName || contact.pushName,
					profilePicUrl: profilePicUrl || contact.profilePicUrl,
					instanceId: instanceId || contact.instanceId,
				},
			});
		}

		// Verificar/criar chat
		let chat = await prisma.omniChat.findUnique({
			where: { id: chatId },
		});

		if (!chat) {
			// Extrair e validar data da última mensagem
			const rawNewChatTimestamp =
				data.momment ||
				data.moment ||
				data.timestamp ||
				extractTimestamp(message) ||
				extractTimestamp(data) ||
				Date.now();
			const newChatLastMessageTime =
				validateAndNormalizeDate(rawNewChatTimestamp);

			chat = await prisma.omniChat.create({
				data: {
					id: chatId,
					contactId: chatId,
					lastMessage: content || '[Mensagem]',
					lastMessageTime: newChatLastMessageTime,
					unreadCount: isFromMe ? 0 : 1,
					assignedTo: 'Agente IA',
					userId: null,
				},
			});
		} else {
			// Extrair e validar data da última mensagem
			const rawChatTimestamp =
				data.momment ||
				data.moment ||
				data.timestamp ||
				extractTimestamp(message) ||
				extractTimestamp(data) ||
				Date.now();
			const chatLastMessageTime = validateAndNormalizeDate(rawChatTimestamp);

			// Atualizar chat
			await prisma.omniChat.update({
				where: { id: chatId },
				data: {
					lastMessage: content || '[Mensagem]',
					lastMessageTime: chatLastMessageTime,
					unreadCount: isFromMe ? chat.unreadCount : chat.unreadCount + 1,
				},
			});
		}

		// Extrair e validar timestamp da mensagem
		// ZAPI envia como "momment" (typo deles) em milissegundos
		const rawMessageTimestamp =
			data.momment ||
			data.moment ||
			data.timestamp ||
			extractTimestamp(data) ||
			extractTimestamp(message) ||
			Date.now();
		const validatedTimestamp = validateAndNormalizeDate(rawMessageTimestamp);
		const senderName =
			data.senderName ||
			data.chatName ||
			pushName ||
			data.pushName ||
			message.pushName ||
			chatId.split('@')[0];

		const newMessage = await prisma.omniMessage.create({
			data: {
				chatId,
				messageId,
				sender: senderName,
				senderJid: chatId,
				content: content || '[Mensagem]',
				mediaUrl,
				mediaType,
				fileName,
				caption,
				status: data.status || message.status || 'DELIVERED',
				isFromMe,
				timestamp: validatedTimestamp,
			},
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');

		await emitToRoom('omni-updates', 'omni:new-message', {
			chatId,
			message: newMessage,
			isFromMe,
		});

		// Buscar chat com contato incluído para o evento
		chat = await prisma.omniChat.findUnique({
			where: { id: chatId },
			include: { contact: true },
		});

		await emitToRoom('omni-updates', 'omni:chat-update', {
			action: 'new-message',
			chat,
		});
	} catch (error) {
		console.error('❌ [Webhook] Erro ao processar mensagem:', error);
	}
}

async function handleMessageUpdate(data: any) {
	try {
		// ZAPI pode enviar atualizações de status em diferentes formatos
		const update = data.messages?.[0] || data;

		let messageId: string | null = null;
		let status: string | null = null;

		// ZAPI formato direto
		if (data.messageId || data.id) {
			messageId = data.messageId || data.id;
			status = data.status || null;
		} else if (update.key) {
			// Formato Evolution API (compatibilidade)
			messageId = update.key.id;
			status = update.update?.status || update.status;
		} else if (update.messageId) {
			messageId = update.messageId;
			status = update.status;
		}

		if (!messageId || !status) {
			return;
		}

		// Atualizar status da mensagem
		await prisma.omniMessage.updateMany({
			where: { messageId },
			data: { status: status.toUpperCase() },
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:message-status', {
			messageId,
			status: status.toUpperCase(),
		});
	} catch (error) {
		console.error('❌ Erro ao atualizar status da mensagem:', error);
	}
}

async function handleConnectionUpdate(instance: string, data: any) {
	try {
		// ZAPI pode enviar atualizações de conexão em diferentes formatos
		const state =
			data.status ||
			data.state ||
			data.connection?.state ||
			data.connectionStatus;
		const instanceName =
			instance || data.instance || process.env.ZAPI_INSTANCE_ID || 'default';

		if (!state) {
			return;
		}

		// Normalizar estado para comparação (case-insensitive)
		const normalizedState =
			typeof state === 'string' ? state.toLowerCase() : '';

		const isConnected =
			normalizedState === 'open' ||
			normalizedState === 'connected' ||
			normalizedState === 'ready';

		try {
			await prisma.omniInstance.updateMany({
				where: { instanceName: instanceName },
				data: {
					status: isConnected ? 'connected' : 'disconnected',
					qrCode: isConnected ? null : undefined, // Só limpa QR se conectado
					phoneNumber: data.phoneNumber || data.phone || null,
					profileName: data.profileName || data.name || null,
				},
			});
		} catch {
			// Schema desatualizado - apenas emitir evento, não atualizar banco
		}

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:instance-status', {
			status: state,
			connected: isConnected,
		});
	} catch (error) {
		console.error('❌ Erro ao atualizar conexão:', error);
	}
}
