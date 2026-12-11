import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import {
	extractTimestamp,
	validateAndNormalizeDate,
} from '@/lib/omni-date-utils';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import { downloadAndSaveMedia } from '@/lib/omni-media';
import prisma from '@/lib/prisma';
import type { ZAPIMessage } from '@/lib/zapi-client';

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ chatId: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		await getZapiClientForInstance();
		const { chatId } = await params;
		const { searchParams } = new URL(request.url);
		const page = parseInt(searchParams.get('page') || '1', 10);
		const limit = parseInt(searchParams.get('limit') || '50', 10);
		const skip = (page - 1) * limit;

		// IMPORTANTE: A ZAPI não possui endpoint para buscar mensagens antigas
		// As mensagens chegam apenas via webhook e são armazenadas no banco
		// Portanto, buscamos APENAS do banco de dados

		const _totalMessages = await prisma.omniMessage.count({
			where: { chatId },
		});

		// A ZAPI não tem endpoint de mensagens antigas
		// Todas as mensagens vêm via webhook e são salvas no banco
		// Portanto, buscamos apenas do banco de dados

		const zapiMessages: ZAPIMessage[] = [];

		// Este bloco nunca será executado pois ZAPI não tem esse endpoint
		if (zapiMessages && zapiMessages.length > 0) {
			for (const zapiMsg of zapiMessages) {
				try {
					// Extrair messageId de diferentes campos possíveis
					const messageId =
						zapiMsg.messageId ||
						(zapiMsg as any).id ||
						(zapiMsg as any)._id ||
						`${chatId}_${zapiMsg.timestamp}_${Math.random()}`; // Fallback

					if (!messageId) {
						console.warn(`⚠️ [Messages] Mensagem sem ID, pulando:`, zapiMsg);
						continue;
					}

					// Extrair conteúdo da mensagem
					let content = '';
					let mediaUrl = null;
					let mediaType = null;
					let fileName = null;
					let caption = null;

					// ZAPI pode retornar mensagens em diferentes formatos
					if (zapiMsg.message || zapiMsg.text) {
						content = zapiMsg.message || zapiMsg.text || '';
					} else if (
						zapiMsg.type === 'image' ||
						zapiMsg.type === 'photo' ||
						zapiMsg.type === 'IMAGE'
					) {
						mediaType = 'image';
						caption = zapiMsg.caption || null;
						content = caption || '[Imagem]';
						// Baixar e salvar imagem localmente apenas se necessário
						if (zapiMsg.mediaUrl || zapiMsg.url) {
							mediaUrl = zapiMsg.mediaUrl || zapiMsg.url;
						} else {
							mediaUrl =
								(await downloadAndSaveMedia(
									messageId,
									'image',
									null,
									chatId,
								)) || null;
						}
					} else if (zapiMsg.type === 'video' || zapiMsg.type === 'VIDEO') {
						mediaType = 'video';
						caption = zapiMsg.caption || null;
						content = caption || '[Vídeo]';
						if (zapiMsg.mediaUrl || zapiMsg.url) {
							mediaUrl = zapiMsg.mediaUrl || zapiMsg.url;
						} else {
							mediaUrl =
								(await downloadAndSaveMedia(
									messageId,
									'video',
									null,
									chatId,
								)) || null;
						}
					} else if (
						zapiMsg.type === 'audio' ||
						zapiMsg.type === 'ptt' ||
						zapiMsg.type === 'AUDIO' ||
						zapiMsg.type === 'PTT'
					) {
						mediaType = 'audio';
						content = '[Áudio]';
						if (zapiMsg.mediaUrl || zapiMsg.url) {
							mediaUrl = zapiMsg.mediaUrl || zapiMsg.url;
						} else {
							mediaUrl =
								(await downloadAndSaveMedia(
									messageId,
									'audio',
									null,
									chatId,
								)) || null;
						}
					} else if (
						zapiMsg.type === 'document' ||
						zapiMsg.type === 'DOCUMENT'
					) {
						mediaType = 'document';
						fileName = zapiMsg.fileName || (zapiMsg as any).name || 'documento';
						content = `[Documento: ${fileName}]`;
						if (zapiMsg.mediaUrl || zapiMsg.url) {
							mediaUrl = zapiMsg.mediaUrl || zapiMsg.url;
						} else {
							mediaUrl =
								(await downloadAndSaveMedia(
									messageId,
									'document',
									fileName,
									chatId,
								)) || null;
						}
					} else {
						// Tipo desconhecido, usar conteúdo padrão
						content = zapiMsg.message || zapiMsg.text || '[Mensagem]';
					}

					// Verificar se mensagem já existe antes de criar (evitar duplicatas)
					const existingMsg = await prisma.omniMessage.findUnique({
						where: { messageId },
					});

					if (!existingMsg) {
						// Extrair e validar timestamp da mensagem
						const rawTimestamp =
							extractTimestamp(zapiMsg) ||
							zapiMsg.timestamp ||
							Date.now() / 1000;
						const messageTimestamp = validateAndNormalizeDate(rawTimestamp);

						// Extrair informações do remetente
						const senderName =
							zapiMsg.pushName ||
							zapiMsg.name ||
							(zapiMsg.phone ? zapiMsg.phone.split('@')[0] : null) ||
							'Desconhecido';

						const senderJid =
							zapiMsg.phone || (zapiMsg.from ? zapiMsg.from : chatId);

						// Criar mensagem no banco
						await prisma.omniMessage.create({
							data: {
								chatId,
								messageId,
								sender: senderName,
								senderJid: senderJid,
								content,
								mediaUrl,
								mediaType,
								fileName,
								caption,
								status: zapiMsg.status || 'DELIVERED',
								isFromMe: zapiMsg.fromMe || false,
								timestamp: messageTimestamp,
							},
						});
					}
				} catch (msgError) {
					console.error(`❌ [Messages] Erro ao processar mensagem:`, msgError);
				}
			}

			// Atualizar último chat com a última mensagem sincronizada
			// Buscar a mensagem mais recente (com maior timestamp)
			if (zapiMessages.length > 0) {
				let mostRecentMessage = zapiMessages[0];
				let mostRecentTimestamp =
					extractTimestamp(mostRecentMessage) ||
					(typeof mostRecentMessage.timestamp === 'number'
						? mostRecentMessage.timestamp
						: 0);

				for (const msg of zapiMessages) {
					const msgTimestamp =
						extractTimestamp(msg) ||
						(typeof msg.timestamp === 'number' ? msg.timestamp : 0);
					if (msgTimestamp > mostRecentTimestamp) {
						mostRecentTimestamp = msgTimestamp;
						mostRecentMessage = msg;
					}
				}

				const lastMessageContent =
					mostRecentMessage.message ||
					mostRecentMessage.text ||
					mostRecentMessage.caption ||
					'[Mensagem]';
				const lastMessageTimestamp = validateAndNormalizeDate(
					extractTimestamp(mostRecentMessage) ||
						mostRecentMessage.timestamp ||
						Date.now() / 1000,
				);

				// Atualizar chat com última mensagem
				try {
					await prisma.omniChat.update({
						where: { id: chatId },
						data: {
							lastMessage: lastMessageContent,
							lastMessageTime: lastMessageTimestamp,
						},
					});
				} catch (chatUpdateError) {
					console.warn(`⚠️ [Messages] Erro ao atualizar chat:`, chatUpdateError);
				}
			}
		}

		// Buscar mensagens do banco com paginação
		const messages = await prisma.omniMessage.findMany({
			where: { chatId },
			orderBy: { timestamp: 'desc' },
			skip,
			take: limit,
		});

		const total = await prisma.omniMessage.count({
			where: { chatId },
		});

		return NextResponse.json({
			messages: messages.reverse(), // Inverter para ordem cronológica
			pagination: {
				page,
				limit,
				total,
				hasMore: skip + limit < total,
			},
		});
	} catch (error) {
		console.error('Erro ao buscar mensagens:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar mensagens' },
			{ status: 500 },
		);
	}
}
