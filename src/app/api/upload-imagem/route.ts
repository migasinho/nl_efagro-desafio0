// /app/api/upload-imagem/route.ts
// Upload simples de imagem (ex.: logo da empresa) para o Vercel Blob.

import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

export async function POST(request: Request): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const formData = await request.formData();
		const file = formData.get('file') as File | null;
		const pasta = (formData.get('pasta') as string) || 'geral';

		if (!file) {
			return NextResponse.json(
				{ error: 'Nenhum arquivo fornecido' },
				{ status: 400 },
			);
		}

		if (!file.type.startsWith('image/')) {
			return NextResponse.json(
				{ error: 'Apenas imagens são permitidas' },
				{ status: 400 },
			);
		}

		const fileExtension = file.name.split('.').pop() || 'png';
		const fileName = `${pasta}/${Date.now()}.${fileExtension}`;

		const blob = await put(fileName, file, {
			access: 'public',
			addRandomSuffix: true,
			contentType: file.type,
		});

		return NextResponse.json({
			success: true,
			url: blob.url,
			path: blob.pathname,
			fileName: file.name,
			size: file.size,
			type: file.type,
		});
	} catch (error) {
		console.error('Erro no upload de imagem:', error);
		return NextResponse.json(
			{ error: 'Erro ao fazer upload', details: (error as Error).message },
			{ status: 500 },
		);
	}
}
