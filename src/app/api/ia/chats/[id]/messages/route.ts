import { put } from '@vercel/blob';
import { type NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getSession } from '@/lib/auth';
import { type IntentResult, routeIntent } from '@/lib/ia-intent-router';
import prisma from '@/lib/prisma';

const client = new OpenAI({
	baseURL: 'https://openrouter.ai/api/v1',
	apiKey: process.env.OPENROUTER_API_KEY || 'not-configured',
});

const IMAGE_MODEL = 'google/gemini-3.1-flash-image-preview';
const TITLE_MODEL = 'google/gemini-2.5-flash-lite';

const OPENROUTER_HEADERS = {
	'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
	'X-Title': 'Porteira System - IA Completa',
};

type RouteContext = {
	params: Promise<{
		id: string;
	}>;
};

// POST: Adicionar mensagem e obter resposta da IA
export async function POST(
	request: NextRequest,
	context: RouteContext,
): Promise<Response> {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id: chatId } = await context.params;
		const body = await request.json();
		const { content = '', attachments = [], model, mode } = body;

		if (
			(!content || !content.trim()) &&
			(!attachments || attachments.length === 0)
		) {
			return NextResponse.json(
				{ error: 'Conteúdo da mensagem ou anexo é obrigatório' },
				{ status: 400 },
			);
		}

		// Verificar se a conversa pertence ao usuário
		const chat = await prisma.iAChat.findFirst({
			where: {
				id: chatId,
				userId: session.userId,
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

		// Obter próxima ordem de sequência
		const nextSequenceOrder =
			chat.messages.length > 0
				? Math.max(...chat.messages.map((m) => m.sequenceOrder)) + 1
				: 1;

		// Determinar modelo e tipo de intenção
		const hasImageAttachment = attachments.some(
			(att: any) => att.type === 'image',
		);
		const messageText =
			content?.trim() || (hasImageAttachment ? 'Analise esta imagem' : '');

		// =====================================================================
		// DETECÇÃO DE EDIÇÃO CONTEXTUAL
		// Busca imagem gerada anteriormente quando o usuário pede edição sem anexo
		// =====================================================================
		let contextualImageUrl: string | null = null;
		if (!hasImageAttachment) {
			const editKeywords = [
				'editar',
				'edite',
				'modifica',
				'modificar',
				'modificar',
				'alterar',
				'altere',
				'mudar',
				'mude',
				'muda',
				'transformar',
				'transforme',
				'remover',
				'remove',
				'remova',
				'adicionar',
				'adicione',
				'adiciona',
				'trocar',
				'troque',
				'troca',
				'colocar',
				'coloque',
				'coloca',
				'torna',
				'torne',
				'faça',
				'faz',
				'deixa',
				'deixe',
				'tirar',
				'tire',
				'tira',
				'bota',
				'bote',
				'bota',
				'ajusta',
				'ajuste',
				'corta',
				'corte',
				'aumenta',
				'aumente',
				'diminui',
				'diminua',
				'escurece',
				'escureça',
				'clareia',
				'clareie',
				'girar',
				'gira',
				'rotaciona',
				'rotacionar',
				'inverter',
				'inverte',
				// Cores (indicam edição visual)
				'vermelho',
				'vermelha',
				'azul',
				'verde',
				'amarelo',
				'amarela',
				'laranja',
				'roxo',
				'roxa',
				'rosa',
				'preto',
				'preta',
				'branco',
				'branca',
				'cinza',
				'dourado',
				'dourada',
				'prata',
				// Tamanho
				'maior',
				'menor',
				'tamanho',
				'grande',
				'pequeno',
				'pequena',
			];
			const hasEditIntent = editKeywords.some((keyword) =>
				messageText.toLowerCase().includes(keyword),
			);

			if (hasEditIntent) {
				// Procurar a última imagem gerada nas mensagens anteriores da IA
				for (let i = chat.messages.length - 1; i >= 0; i--) {
					const msg = chat.messages[i];
					if (msg.role === 'assistant') {
						// Primeiro tentar metadata (mais confiável)
						if (msg.metadata) {
							const metadata = msg.metadata as any;
							if (metadata.generatedImage) {
								contextualImageUrl = metadata.generatedImage;
								break;
							}
						}

						// Buscar URL markdown: ![alt](url)
						if (msg.content) {
							const markdownMatch = msg.content.match(/!\[.*?\]\(([^)]+)\)/);
							if (markdownMatch?.[1]) {
								const foundUrl = markdownMatch[1].trim();
								if (
									foundUrl.startsWith('http') ||
									foundUrl.startsWith('data:image')
								) {
									contextualImageUrl = foundUrl;
									break;
								}
							}

							// Buscar URL de imagem direta
							const urlMatch = msg.content.match(
								/(https?:\/\/[^\s"'<>]+\.(?:png|jpg|jpeg|gif|webp|webm))/i,
							);
							if (urlMatch?.[1]) {
								contextualImageUrl = urlMatch[1];
								break;
							}

							// Buscar URL do blob storage
							const blobMatch = msg.content.match(
								/(https:\/\/[^\s"'<>]*blob\.vercel-storage\.com[^\s"'<>]+)/i,
							);
							if (blobMatch?.[1]) {
								contextualImageUrl = blobMatch[1];
								break;
							}
						}
					}
				}
			}
		}

		// =====================================================================
		// DETERMINAR INTENÇÃO
		// Quando há imagem contextual (edição de imagem anterior), forçar edit_image
		// =====================================================================
		let intent: IntentResult;

		if (mode === 'image') {
			// Modo imagem explícito
			intent = {
				type:
					hasImageAttachment || contextualImageUrl
						? 'edit_image'
						: 'generate_image',
				model: IMAGE_MODEL,
				confidence: 1.0,
			} as const;
		} else if (mode === 'research') {
			intent = {
				type: 'chat',
				model: 'google/gemini-2.5-flash:online',
				confidence: 1.0,
			} as const;
		} else if (contextualImageUrl && !hasImageAttachment) {
			// FIX CRÍTICO: Quando há imagem contextual detectada automaticamente,
			// sempre forçar edição de imagem (não chat/analyze)
			intent = {
				type: 'edit_image',
				model: IMAGE_MODEL,
				confidence: 1.0,
			} as const;
		} else {
			intent = routeIntent(
				messageText,
				hasImageAttachment || !!contextualImageUrl,
			);
		}

		// Preparar anexos finais (incluindo imagem contextual se detectada)
		const finalAttachments = [...(attachments || [])];
		if (
			contextualImageUrl &&
			!finalAttachments.some((att: any) => att.url === contextualImageUrl)
		) {
			finalAttachments.push({
				type: 'image',
				url: contextualImageUrl,
				name: 'Imagem anterior',
				contextual: true,
			});
		}

		// Salvar mensagem do usuário
		const userMessage = await prisma.iAMessage.create({
			data: {
				chatId,
				role: 'user',
				content:
					content?.trim() ||
					(finalAttachments.length > 0 ? 'Analise esta imagem' : ''),
				attachments: finalAttachments,
				sequenceOrder: nextSequenceOrder,
				metadata: contextualImageUrl
					? { contextualImage: contextualImageUrl }
					: {},
			},
		});

		// Atualizar timestamp da conversa
		await prisma.iAChat.update({
			where: { id: chatId },
			data: { updatedAt: new Date() },
		});

		const selectedModel = model || intent.model;

		// =====================================================================
		// DETERMINAR SE É GERAÇÃO/EDIÇÃO DE IMAGEM
		// =====================================================================
		const isImageGeneration =
			intent.type === 'generate_image' || intent.type === 'mixed';
		const isImageEdit = intent.type === 'edit_image';

		// =====================================================================
		// PROMPTS DE SISTEMA MELHORADOS
		// =====================================================================
		const systemMessage =
			mode === 'research'
				? `Você é um assistente especialista em pesquisa e informações atualizadas. Responda sempre em português brasileiro.

INSTRUÇÕES:
- Busque e utilize informações atualizadas da web para responder com precisão
- Cite as fontes com links clicáveis quando disponível
- Para notícias/eventos recentes: priorize fontes das últimas 24-48h
- Organize a resposta com cabeçalhos e seções quando a resposta for longa
- Indique a data das informações quando relevante
- Se não encontrar informações recentes, deixe isso claro
- Use formatação markdown: **negrito**, _itálico_, listas, tabelas`
				: `Você é uma IA avançada, inteligente e prestativa — similar ao Gemini. Responda sempre em português brasileiro.

CAPACIDADES:
- Análise detalhada de imagens (elementos, cores, texto, contexto, emoções)
- Geração e edição de imagens sob demanda
- Resposta a perguntas complexas com raciocínio claro
- Escrita criativa e profissional
- Ajuda com código em qualquer linguagem

FORMATAÇÃO (sempre use markdown):
- Use **negrito** para enfatizar pontos importantes
- Use \`código\` para snippets e \`\`\`linguagem para blocos de código
- Use listas numeradas ou com marcadores quando listar itens
- Use tabelas para dados comparativos
- Use cabeçalhos (##) para organizar respostas longas
- Use > para citações

COMPORTAMENTO:
- Seja preciso, conciso e completo
- Dê exemplos concretos quando útil
- Se não souber algo, admita claramente
- Para código: sempre especifique a linguagem
- Para imagens recebidas: descreva detalhadamente o que vê`;

		// =====================================================================
		// GERAÇÃO / EDIÇÃO DE IMAGEM
		// =====================================================================
		if (isImageGeneration || isImageEdit) {
			let aiResponseContent = '';
			const aiMetadata: any = { model: IMAGE_MODEL, intent: intent.type };
			let generatedImageUrl: string | null = null;

			try {
				let imageMessages: any[];

				if (isImageEdit) {
					// Determinar imagem a editar
					let imageToEdit = '';
					if (hasImageAttachment) {
						const imageAttachment = attachments.find(
							(att: any) => att.type === 'image',
						);
						imageToEdit = imageAttachment?.url || '';
					} else if (contextualImageUrl) {
						imageToEdit = contextualImageUrl;
					}

					const editPrompt = `You are an expert image editor. Apply the following edit precisely.

EDIT REQUEST: ${messageText}

RULES:
1. Apply ONLY the requested change
2. Keep ALL other elements EXACTLY as they are
3. Maintain original image quality, composition, and style
4. Output the complete edited image — not a cropped version

EXECUTE NOW: ${messageText}`;

					imageMessages = [
						{
							role: 'user',
							content: [
								{ type: 'text', text: editPrompt },
								{
									type: 'image_url',
									image_url: { url: imageToEdit },
								},
							],
						},
					];
				} else {
					// Geração de nova imagem
					const genPrompt = `You are a professional AI image creator and graphic designer.

CREATE: ${messageText}

REQUIREMENTS:
- High quality, detailed, and visually stunning
- Professional composition with proper lighting and depth
- Rich textures and realistic details
- No watermarks, no text overlays unless specifically requested
- High resolution output

GENERATE NOW: ${messageText}`;

					imageMessages = [{ role: 'user', content: genPrompt }];
				}

				const imageCompletion = await client.chat.completions.create(
					{
						model: IMAGE_MODEL,
						messages: imageMessages,
					} as any,
					{
						headers: OPENROUTER_HEADERS,
					},
				);

				const imageMessage = imageCompletion.choices[0]?.message as any;

				console.log(
					'[IA] Resposta do modelo de imagem:',
					JSON.stringify({
						hasImages: !!imageMessage?.images,
						imagesCount: imageMessage?.images?.length,
						contentType: Array.isArray(imageMessage?.content)
							? 'array'
							: typeof imageMessage?.content,
						contentPreview:
							typeof imageMessage?.content === 'string'
								? imageMessage.content.substring(0, 200)
								: '[array]',
						keys: Object.keys(imageMessage || {}),
					}),
				);

				// =====================================================================
				// PARSING DA RESPOSTA DE IMAGEM (3 estratégias)
				// =====================================================================

				// Estratégia 1: message.images (formato oficial OpenRouter para Gemini)
				// Confirmado pelo usuário: message.images[i].image_url.url
				if (imageMessage?.images?.length > 0) {
					generatedImageUrl = imageMessage.images[0]?.image_url?.url ?? null;
					if (generatedImageUrl) {
						console.log('[IA] Imagem encontrada via message.images');
					}
				}

				// Estratégia 2: content como array de parts
				if (!generatedImageUrl && Array.isArray(imageMessage?.content)) {
					const imgPart = imageMessage.content.find(
						(p: any) => p.type === 'image_url' && p.image_url?.url,
					);
					if (imgPart) {
						generatedImageUrl = imgPart.image_url.url;
						console.log('[IA] Imagem encontrada via content array');
					}
				}

				// Estratégia 3: content como string (base64 ou markdown)
				if (!generatedImageUrl && typeof imageMessage?.content === 'string') {
					const content = imageMessage.content;

					// Base64 data URL
					const b64Match = content.match(
						/(data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)/i,
					);
					if (b64Match?.[1]) {
						generatedImageUrl = b64Match[1];
						console.log('[IA] Imagem encontrada via base64 em content');
					}

					// URL markdown: ![alt](url)
					if (!generatedImageUrl) {
						const mdMatch = content.match(/!\[.*?\]\(([^)]+)\)/);
						if (
							mdMatch?.[1] &&
							(mdMatch[1].startsWith('http') || mdMatch[1].startsWith('data:'))
						) {
							generatedImageUrl = mdMatch[1];
							console.log('[IA] Imagem encontrada via markdown em content');
						}
					}

					// URL direta de imagem
					if (!generatedImageUrl) {
						const urlMatch = content.match(
							/(https?:\/\/[^\s"'<>[\]()]+\.(?:png|jpg|jpeg|gif|webp|svg))/i,
						);
						if (urlMatch?.[1]) {
							generatedImageUrl = urlMatch[1];
							console.log('[IA] Imagem encontrada via URL em content');
						}
					}
				}

				console.log(
					'[IA] URL da imagem:',
					generatedImageUrl
						? `Encontrada (${generatedImageUrl.substring(0, 80)}...)`
						: 'NÃO ENCONTRADA',
				);

				if (generatedImageUrl) {
					// Salvar imagem no Vercel Blob para persistência
					let finalImageUrl = generatedImageUrl;
					try {
						let imageBlob: Blob;

						if (generatedImageUrl.startsWith('data:image/')) {
							const base64Data = generatedImageUrl.split(',')[1];
							const imageBuffer = Buffer.from(base64Data, 'base64');
							const contentType =
								generatedImageUrl.match(/data:image\/([^;]+)/)?.[1] || 'png';
							imageBlob = new Blob([imageBuffer], {
								type: `image/${contentType}`,
							});
						} else {
							const imageResponse = await fetch(generatedImageUrl);
							if (!imageResponse.ok) {
								throw new Error(
									`Falha ao baixar imagem: ${imageResponse.status}`,
								);
							}
							const imageBuffer = await imageResponse.arrayBuffer();
							const contentType =
								imageResponse.headers.get('content-type') || 'image/png';
							imageBlob = new Blob([imageBuffer], { type: contentType });
						}

						const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
						const blobFilename = `ia-completa/${uniqueSuffix}.png`;

						const blob = await put(blobFilename, imageBlob, {
							access: 'public',
							contentType: imageBlob.type,
						});

						finalImageUrl = blob.url;
						aiMetadata.generatedImage = blob.url;
					} catch (blobError: any) {
						console.error('[IA] Erro ao salvar imagem no blob:', blobError);
						aiMetadata.generatedImage = generatedImageUrl;
					}

					aiResponseContent = isImageEdit
						? `Aqui está a imagem editada conforme solicitado:\n\n![Imagem Editada](${finalImageUrl})`
						: `Aqui está a imagem gerada:\n\n![Imagem Gerada](${finalImageUrl})`;
				} else {
					console.error('[IA] Nenhuma imagem encontrada na resposta');
					console.error(
						'[IA] Mensagem completa:',
						JSON.stringify(imageMessage, null, 2),
					);

					const fallbackContent = imageMessage?.content;
					if (typeof fallbackContent === 'string' && fallbackContent.trim()) {
						aiResponseContent = `${fallbackContent}\n\n⚠️ Nota: A imagem foi gerada mas não pôde ser exibida corretamente. Tente novamente.`;
					} else {
						aiResponseContent = isImageEdit
							? '❌ Não foi possível editar a imagem. Tente novamente com uma descrição mais clara.'
							: '❌ Não foi possível gerar a imagem. Tente novamente com uma descrição diferente.';
					}
				}
			} catch (apiError: any) {
				console.error('[IA] Erro na API de imagem:', apiError);
				aiResponseContent = `❌ Erro ao ${isImageEdit ? 'editar' : 'gerar'} imagem: ${apiError.message || 'Erro desconhecido'}`;
				aiMetadata.error = apiError.message;
			}

			// Salvar resposta no DB
			const aiMessage = await prisma.iAMessage.create({
				data: {
					chatId,
					role: 'assistant',
					content: aiResponseContent,
					sequenceOrder: nextSequenceOrder + 1,
					metadata: aiMetadata,
				},
			});

			// Atualizar título se necessário
			await updateChatTitle(chat, messageText);

			return NextResponse.json({ userMessage, aiMessage, intent });
		}

		// =====================================================================
		// CHAT / PESQUISA WEB — COM STREAMING
		// =====================================================================

		// Preparar mensagens para a API
		const messagesForAPI: any[] = [
			{
				role: 'system',
				content: systemMessage,
			},
		];

		// Adicionar contexto do histórico (últimas 20 mensagens para não exceder context)
		const historyMessages = chat.messages.slice(-20);
		for (const msg of historyMessages) {
			const imageAttachments =
				(msg.attachments as any[])?.filter((att) => att.type === 'image') || [];

			if (imageAttachments.length > 0) {
				messagesForAPI.push({
					role: msg.role === 'user' ? 'user' : 'assistant',
					content: [
						{ type: 'text', text: msg.content },
						...imageAttachments.map((att) => ({
							type: 'image_url',
							image_url: { url: att.url },
						})),
					],
				});
			} else {
				messagesForAPI.push({
					role: msg.role === 'user' ? 'user' : 'assistant',
					content: msg.content,
				});
			}
		}

		// Adicionar mensagem atual com possíveis imagens
		const hasAnyImage = hasImageAttachment || !!contextualImageUrl;
		if (hasAnyImage) {
			const imageParts: any[] = [{ type: 'text', text: messageText }];

			if (attachments?.length > 0) {
				for (const att of attachments.filter((a: any) => a.type === 'image')) {
					imageParts.push({ type: 'image_url', image_url: { url: att.url } });
				}
			}

			if (contextualImageUrl && !hasImageAttachment) {
				imageParts.push({
					type: 'image_url',
					image_url: { url: contextualImageUrl },
				});
			}

			messagesForAPI.push({ role: 'user', content: imageParts });
		} else {
			messagesForAPI.push({ role: 'user', content: messageText });
		}

		// Config da completion
		const completionConfig: any = {
			model: selectedModel,
			messages: messagesForAPI,
			stream: true,
		};

		// Plugin web para pesquisa
		if (mode === 'research' && !selectedModel.includes(':online')) {
			completionConfig.plugins = [{ type: 'web' }];
		}

		// =====================================================================
		// STREAMING SSE
		// =====================================================================
		const encoder = new TextEncoder();

		const readable = new ReadableStream({
			async start(controller) {
				const send = (data: object) => {
					controller.enqueue(
						encoder.encode(`data: ${JSON.stringify(data)}\n\n`),
					);
				};

				try {
					// Enviar userMessage imediatamente
					send({ type: 'user', message: userMessage });

					const stream = await client.chat.completions.create(
						completionConfig,
						{ headers: OPENROUTER_HEADERS },
					);

					let fullContent = '';
					let usage: any = null;

					for await (const chunk of stream as any) {
						const delta = chunk.choices?.[0]?.delta?.content;
						if (delta) {
							fullContent += delta;
							send({ type: 'delta', content: delta });
						}
						if (chunk.usage) {
							usage = chunk.usage;
						}
					}

					// Salvar resposta completa no DB
					const aiMetadata: any = {
						model: selectedModel,
						intent: intent.type,
						mode: mode || 'chat',
					};
					if (usage) aiMetadata.usage = usage;

					const aiMessage = await prisma.iAMessage.create({
						data: {
							chatId,
							role: 'assistant',
							content: fullContent,
							sequenceOrder: nextSequenceOrder + 1,
							metadata: aiMetadata,
						},
					});

					// Atualizar título se necessário
					await updateChatTitle(chat, messageText);

					send({ type: 'done', message: aiMessage, intent });
					controller.close();
				} catch (err: any) {
					console.error('[IA] Erro no stream:', err);

					// Salvar mensagem de erro no DB
					const errMessage = await prisma.iAMessage.create({
						data: {
							chatId,
							role: 'assistant',
							content: `❌ Erro ao processar mensagem: ${err.message || 'Erro desconhecido'}`,
							sequenceOrder: nextSequenceOrder + 1,
							metadata: { error: err.message, model: selectedModel },
						},
					});

					send({ type: 'error', message: errMessage, error: err.message });
					controller.close();
				}
			},
		});

		return new Response(readable, {
			headers: {
				'Content-Type': 'text/event-stream',
				'Cache-Control': 'no-cache',
				Connection: 'keep-alive',
				'X-Accel-Buffering': 'no',
			},
		});
	} catch (error) {
		console.error('[IA] Erro ao processar mensagem:', error);
		return NextResponse.json(
			{ error: 'Erro ao processar mensagem' },
			{ status: 500 },
		);
	}
}

// =====================================================================
// HELPER: Atualizar título da conversa automaticamente
// =====================================================================
async function updateChatTitle(
	chat: { id: string; messages: { sequenceOrder: number }[]; title: string },
	messageText: string,
) {
	if (chat.messages.length > 0 && chat.title !== 'Nova Conversa') return;

	const titlePrompt = `Gere um título muito curto e descritivo (máximo 35 caracteres, sem aspas, sem pontuação final) que resuma esta conversa. Apenas o título, nada mais. Mensagem: "${messageText.substring(0, 150)}"`;

	try {
		const titleCompletion = await client.chat.completions.create(
			{
				model: TITLE_MODEL,
				messages: [{ role: 'user', content: titlePrompt }],
				max_tokens: 25,
			} as any,
			{ headers: OPENROUTER_HEADERS },
		);

		let generatedTitle =
			titleCompletion.choices[0]?.message?.content?.trim() ||
			messageText.substring(0, 35);

		generatedTitle = generatedTitle
			.replace(/["""'']/g, '')
			.replace(/[.!?]$/, '')
			.substring(0, 50);

		await prisma.iAChat.update({
			where: { id: chat.id },
			data: { title: generatedTitle || 'Nova Conversa' },
		});
	} catch {
		const fallbackTitle =
			messageText.substring(0, 40).trim() || 'Nova Conversa';
		await prisma.iAChat.update({
			where: { id: chat.id },
			data: { title: fallbackTitle },
		});
	}
}
