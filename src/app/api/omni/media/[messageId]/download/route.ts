import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

const MIME_BY_EXT: Record<string, string> = {
	pdf: 'application/pdf',
	doc: 'application/msword',
	docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	xls: 'application/vnd.ms-excel',
	xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	txt: 'text/plain',
};

function getMimeFromFileName(fileName: string | null): string {
	if (!fileName) return 'application/octet-stream';
	const ext = fileName.split('.').pop()?.toLowerCase();
	return MIME_BY_EXT[ext || ''] || 'application/octet-stream';
}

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

		const fileName = message.fileName || 'documento';
		const mimeType = getMimeFromFileName(fileName);

		// Se já tiver URL pública (Vercel Blob ou /uploads/omni/)
		if (
			message.mediaUrl.startsWith('http') ||
			message.mediaUrl.startsWith('/')
		) {
			let buffer: Buffer;

			if (message.mediaUrl.startsWith('/')) {
				// Arquivo local em public/
				const filePath = join(process.cwd(), 'public', message.mediaUrl);
				try {
					buffer = await readFile(filePath);
				} catch {
					return NextResponse.json(
						{ error: 'Arquivo não disponível' },
						{ status: 404 },
					);
				}
			} else {
				// URL externa (Vercel Blob)
				const res = await fetch(message.mediaUrl);
				if (!res.ok) {
					return NextResponse.json(
						{ error: 'Arquivo não disponível' },
						{ status: 404 },
					);
				}
				buffer = Buffer.from(await res.arrayBuffer());
			}
			const safeFileName = encodeURIComponent(fileName);

			return new NextResponse(new Uint8Array(buffer), {
				headers: {
					'Content-Type': mimeType,
					'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${safeFileName}`,
					'Content-Length': buffer.length.toString(),
				},
			});
		}

		// Buscar base64 da ZAPI
		const base64 = await zapiClient.getMediaBase64(messageId, message.chatId);

		if (!base64) {
			return NextResponse.json(
				{ error: 'Mídia não encontrada' },
				{ status: 404 },
			);
		}

		const buffer = Buffer.from(base64, 'base64');

		return new NextResponse(new Uint8Array(buffer), {
			headers: {
				'Content-Type': mimeType,
				'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
				'Content-Length': buffer.length.toString(),
			},
		});
	} catch (error) {
		console.error('Erro ao fazer download da mídia:', error);
		return NextResponse.json(
			{ error: 'Erro ao fazer download' },
			{ status: 500 },
		);
	}
}
