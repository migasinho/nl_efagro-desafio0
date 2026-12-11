import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ messageId: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient } = await getZapiClientForInstance();
		const { messageId } = await params;

		// Buscar mensagem no banco primeiro
		const message = await prisma.omniMessage.findUnique({
			where: { messageId },
		});

		if (!message) {
			return NextResponse.json(
				{ error: 'Mensagem não encontrada' },
				{ status: 404 },
			);
		}

		if (!message.mediaUrl) {
			return NextResponse.json(
				{ error: 'Mensagem não possui mídia' },
				{ status: 404 },
			);
		}

		// Se já tiver URL local, retornar diretamente
		if (
			message.mediaUrl.startsWith('http') ||
			message.mediaUrl.startsWith('/')
		) {
			return NextResponse.json({
				url: message.mediaUrl,
				mediaType: message.mediaType || 'image',
			});
		}

		// Usar a ZAPI para baixar a mídia base64
		const base64 = await zapiClient.getMediaBase64(messageId, message.chatId);

		// Retornar base64
		if (base64) {
			// Detectar tipo MIME correto baseado no conteúdo
			let mimeType = message.mediaType || 'image/jpeg';

			// Mapear tipos de mídia para MIME types
			if (message.mediaType === 'audio') {
				mimeType = 'audio/ogg';
			} else if (message.mediaType === 'video') {
				mimeType = 'video/mp4';
			} else if (message.mediaType === 'image') {
				mimeType = 'image/jpeg';
			} else if (message.mediaType === 'document') {
				// Inferir MIME pela extensão do fileName
				const ext = message.fileName?.split('.').pop()?.toLowerCase();
				const docMimes: Record<string, string> = {
					pdf: 'application/pdf',
					doc: 'application/msword',
					docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
					xls: 'application/vnd.ms-excel',
					xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
					txt: 'text/plain',
				};
				mimeType = (ext && docMimes[ext]) || 'application/pdf';
			}

			return NextResponse.json({
				base64: base64,
				mediaType: mimeType,
			});
		}

		return NextResponse.json(
			{ error: 'Mídia não encontrada' },
			{ status: 404 },
		);
	} catch (error) {
		console.error('Erro ao buscar mídia:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar mídia' },
			{ status: 500 },
		);
	}
}
