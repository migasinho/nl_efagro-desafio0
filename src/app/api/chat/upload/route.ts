import { put } from '@vercel/blob';
import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

interface ErrorResponse {
	error: string;
	details?: string;
}

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const formData = await request.formData();
		const file = formData.get('file') as File;

		if (!file) {
			return NextResponse.json<ErrorResponse>(
				{ error: 'Nenhum arquivo enviado' },
				{ status: 400 },
			);
		}

		// Gerar nome único e seguro para o blob
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		const safeFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
		// Usar prefixo 'chat/' para organizar os arquivos no blob storage
		const blobFilename = `chat/${uniqueSuffix}_${safeFilename}`;

		try {
			// Fazer upload para o Vercel Blob
			const blob = await put(blobFilename, file, {
				access: 'public', // Torna o arquivo publicamente acessível
				contentType: file.type, // Preserva o tipo de conteúdo original
			});

			// Retornar informações do arquivo com a URL do blob
			return NextResponse.json({
				nome: file.name,
				url: blob.url, // URL pública do blob storage
				tipo: file.type,
				tamanho: file.size,
			});
		} catch (uploadError) {
			console.error(
				'Erro ao fazer upload do arquivo para o Vercel Blob:',
				uploadError,
			);
			return NextResponse.json<ErrorResponse>(
				{ error: 'Falha ao fazer upload do arquivo para o blob storage.' },
				{ status: 500 },
			);
		}
	} catch (error) {
		console.error('Erro ao processar upload:', error);
		const errorMessage =
			error instanceof Error ? error.message : 'Erro desconhecido no servidor.';
		return NextResponse.json<ErrorResponse>(
			{ error: 'Erro ao fazer upload do arquivo', details: errorMessage },
			{ status: 500 },
		);
	}
}
