import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getZapiClientForInstance } from './omni-instance-resolver';
import prisma from './prisma';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

/**
 * Baixa mídia da ZAPI e salva localmente
 * @param messageId ID da mensagem
 * @param mediaType Tipo de mídia (image, video, audio, document)
 * @param fileName Nome do arquivo (opcional)
 * @returns URL pública do arquivo salvo ou null em caso de erro
 */
export async function downloadAndSaveMedia(
	messageId: string,
	mediaType: string,
	fileName?: string | null,
	remoteJid?: string | null,
): Promise<string | null> {
	try {
		const { client: zapiClient } = await getZapiClientForInstance();

		// Se não tiver remoteJid, tentar buscar a mensagem primeiro
		let chatId = remoteJid;

		if (!chatId && messageId) {
			// Tentar buscar o chatId da mensagem no banco
			try {
				const message = await prisma.omniMessage.findUnique({
					where: { messageId },
					select: { chatId: true },
				});
				if (message) {
					chatId = message.chatId;
				}
			} catch (dbError) {
				console.warn('Não foi possível buscar chatId do banco:', dbError);
			}
		}

		// Buscar mídia base64 da ZAPI
		const base64 = await zapiClient.getMediaBase64(
			messageId,
			chatId || undefined,
		);

		if (!base64) {
			console.error(`Mídia ${messageId} não possui base64`);
			return null;
		}

		// Converter base64 para buffer
		const buffer = Buffer.from(base64, 'base64');

		// Criar diretório se não existir
		const uploadsDir = join(process.cwd(), 'public', 'uploads', 'omni');
		if (!existsSync(uploadsDir)) {
			await mkdir(uploadsDir, { recursive: true });
		}

		// Determinar extensão do arquivo
		let extension = '';
		if (mediaType === 'image') {
			// Tentar detectar formato pela assinatura do arquivo
			if (buffer[0] === 0xff && buffer[1] === 0xd8) {
				extension = '.jpg';
			} else if (buffer[0] === 0x89 && buffer[1] === 0x50) {
				extension = '.png';
			} else if (buffer[0] === 0x47 && buffer[1] === 0x49) {
				extension = '.gif';
			} else {
				extension = '.jpg'; // Default para imagens
			}
		} else if (mediaType === 'video') {
			extension = '.mp4';
		} else if (mediaType === 'audio') {
			// WhatsApp geralmente usa OGG para áudio
			extension = '.ogg';
		} else if (mediaType === 'document') {
			extension = fileName?.split('.').pop()
				? `.${fileName.split('.').pop()}`
				: '.pdf';
		} else {
			extension = fileName?.split('.').pop()
				? `.${fileName.split('.').pop()}`
				: '.bin';
		}

		// Gerar nome único para o arquivo
		const timestamp = Date.now();
		const randomSuffix = Math.round(Math.random() * 1e9);
		const safeFileName = fileName
			? `${timestamp}_${randomSuffix}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`
			: `${timestamp}_${randomSuffix}_${messageId}${extension}`;

		const filePath = join(uploadsDir, safeFileName);

		// Salvar arquivo
		await writeFile(filePath, buffer);

		// Retornar URL pública
		const publicUrl = `${APP_URL}/uploads/omni/${safeFileName}`;
		return publicUrl;
	} catch (error) {
		console.error(`Erro ao baixar e salvar mídia ${messageId}:`, error);
		return null;
	}
}

/**
 * Verifica se a URL da mídia é local ou externa
 * @param url URL da mídia
 * @returns true se for URL local, false caso contrário
 */
export function isLocalMediaUrl(url: string | null): boolean {
	if (!url) return false;
	return url.startsWith(APP_URL) || url.startsWith('/uploads/omni/');
}
