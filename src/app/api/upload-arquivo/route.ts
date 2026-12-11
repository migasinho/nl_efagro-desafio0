// /app/api/upload-arquivo/route.ts

import { type HandleUploadBody, handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

export async function POST(request: Request): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	const body = (await request.json()) as HandleUploadBody;

	try {
		const jsonResponse = await handleUpload({
			body,
			request,
			onBeforeGenerateToken: async (_pathname: string) => {
				return {
					addRandomSuffix: true,
					allowedContentTypes: [
						'image/jpeg',
						'image/jpg',
						'image/png',
						'image/gif',
						'image/webp',
						'image/svg+xml',
						'application/pdf',
						'application/msword',
						'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
						'application/vnd.ms-excel',
						'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
					],
					tokenPayload: JSON.stringify({}),
				};
			},
			onUploadCompleted: async ({ blob, tokenPayload: _tokenPayload }) => {
				console.log('Upload do arquivo concluído', blob);
			},
		});

		return NextResponse.json(jsonResponse);
	} catch (error) {
		return NextResponse.json(
			{ error: (error as Error).message },
			{ status: 400 },
		);
	}
}
