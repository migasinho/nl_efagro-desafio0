import { put } from '@vercel/blob';
import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

const MAX_IMAGE_SIZE_BYTES = 16 * 1024 * 1024; // 16 MB

function extractFileNameFromUrl(url: string): string | null {
	try {
		const pathname = new URL(url).pathname;
		const lastSegment = pathname.split('/').pop();
		if (lastSegment?.includes('.')) return lastSegment;
		return null;
	} catch {
		return null;
	}
}

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ chatId: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient } = await getZapiClientForInstance();
		const { chatId } = await params;
		const contentType = request.headers.get('content-type') || '';

		let buffer: Buffer;
		let base64Content: string;
		let mimeType: string;
		let mediaType: 'image' | 'video' | 'audio' | 'document';
		let fileName: string;
		let caption: string | null;

		if (contentType.includes('application/json')) {
			// === Novo caminho: envio via URL ===
			const body = await request.json();

			if (!body.imageUrl) {
				return NextResponse.json(
					{ error: 'imageUrl é obrigatório' },
					{ status: 400 },
				);
			}

			// Validar formato da URL
			try {
				new URL(body.imageUrl);
			} catch {
				return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
			}

			// Baixar imagem da URL
			let imageResponse: Response;
			try {
				imageResponse = await fetch(body.imageUrl, {
					signal: AbortSignal.timeout(30_000),
				});
			} catch (fetchError: any) {
				return NextResponse.json(
					{
						error: 'Não foi possível acessar a URL da imagem',
						details: fetchError.message,
					},
					{ status: 400 },
				);
			}

			if (!imageResponse.ok) {
				return NextResponse.json(
					{
						error: `Falha ao baixar imagem da URL (HTTP ${imageResponse.status})`,
					},
					{ status: 400 },
				);
			}

			mimeType = imageResponse.headers.get('content-type') || 'image/png';
			// Aceitar image/* e também application/octet-stream (CDNs podem retornar isso)
			if (
				!mimeType.startsWith('image/') &&
				mimeType !== 'application/octet-stream'
			) {
				return NextResponse.json(
					{ error: 'URL não aponta para uma imagem válida' },
					{ status: 400 },
				);
			}

			const arrayBuffer = await imageResponse.arrayBuffer();
			buffer = Buffer.from(arrayBuffer);

			if (buffer.byteLength > MAX_IMAGE_SIZE_BYTES) {
				return NextResponse.json(
					{
						error: `Imagem muito grande (${(buffer.byteLength / 1024 / 1024).toFixed(1)} MB). Máximo: 16 MB`,
					},
					{ status: 413 },
				);
			}

			base64Content = buffer.toString('base64');
			mediaType = 'image';
			fileName =
				body.fileName || extractFileNameFromUrl(body.imageUrl) || 'image.png';
			caption = body.caption || null;
		} else if (contentType.includes('multipart/form-data')) {
			// === Caminho existente: upload via FormData ===
			const formData = await request.formData();
			const file = formData.get('file') as File;
			caption = formData.get('caption') as string;

			if (!file) {
				return NextResponse.json(
					{ error: 'Arquivo não encontrado' },
					{ status: 400 },
				);
			}

			mimeType = file.type || 'application/octet-stream';
			mediaType = 'document';

			if (mimeType.startsWith('image/')) {
				mediaType = 'image';
			} else if (mimeType.startsWith('video/')) {
				mediaType = 'video';
			} else if (mimeType.startsWith('audio/')) {
				mediaType = 'audio';
			}

			const bytes = await file.arrayBuffer();
			buffer = Buffer.from(bytes);
			base64Content = buffer.toString('base64');
			fileName = file.name;
		} else {
			return NextResponse.json(
				{
					error:
						'Content-Type não suportado. Use multipart/form-data ou application/json',
				},
				{ status: 400 },
			);
		}

		// === Caminho compartilhado ===

		// Fazer upload para o Vercel Blob (persistência na nuvem)
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
		const blobFilename = `omni/${mediaType}/${uniqueSuffix}_${safeFileName}`;

		console.log(
			`📤 [SendMedia] Fazendo upload para Vercel Blob: ${blobFilename}`,
		);

		const blob = await put(blobFilename, buffer, {
			access: 'public',
			contentType: mimeType,
		});

		// URL do arquivo no Vercel Blob (para exibição no chat)
		const fileUrl = blob.url;

		const isAIAgent = userPayload.nome?.trim().toLowerCase() === 'agente ia';

		// Adicionar nome do remetente no caption (exceto para o Agente IA)
		const formattedCaption = isAIAgent
			? caption || ''
			: caption
				? `*${userPayload.nome}:*\n${caption}`
				: `*${userPayload.nome}*`;

		console.log(
			`📤 [SendMedia] Enviando ${mediaType} (${mimeType}) para chat ${chatId}`,
			{
				fileName,
				fileSize: buffer.length,
				base64Length: base64Content.length,
				hasCaption: !!caption,
			},
		);

		// Enviar via ZAPI usando base64 (não depende de URL pública acessível)
		const response = await zapiClient.sendMedia(
			chatId,
			base64Content, // base64 sem prefixo
			mediaType,
			mimeType, // MIME type para montar data URI
			formattedCaption,
			fileName,
			true, // isBase64 = true
		);

		// Atualizar chat no banco
		await prisma.omniChat.update({
			where: { id: chatId },
			data: {
				lastMessage: caption || `[${mediaType}]`,
				lastMessageTime: new Date(),
			},
		});

		// Criar mensagem no banco
		const newMessage = await prisma.omniMessage.create({
			data: {
				chatId,
				messageId: response.messageId || response.id || null,
				sender: userPayload.nome,
				senderJid: chatId,
				content: caption || `[${mediaType}]`,
				mediaUrl: fileUrl,
				mediaType,
				fileName,
				caption: formattedCaption,
				status: 'SENT',
				isFromMe: true,
				timestamp: new Date(),
			},
		});

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:new-message', {
			chatId,
			message: newMessage,
		});

		return NextResponse.json({
			success: true,
			message: newMessage,
			response,
		});
	} catch (error: any) {
		console.error('Erro ao enviar mídia:', error);

		// Retornar mensagem de erro mais descritiva
		const errorMessage = error.message || 'Erro ao enviar mídia';
		const statusCode =
			error.message?.includes('401') ||
			error.message?.includes('Não autorizado')
				? 401
				: error.message?.includes('400') ||
						error.message?.includes('Bad Request')
					? 400
					: 500;

		return NextResponse.json(
			{
				error: errorMessage,
				details: error.message,
			},
			{ status: statusCode },
		);
	}
}
