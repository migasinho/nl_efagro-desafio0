// /app/api/upload/route.ts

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
			// ❌ Remova o 'addRandomSuffix: true,' daqui, caso ainda exista
			onBeforeGenerateToken: async (_pathname: string) => {
				return {
					// ✅ A opção vai AQUI DENTRO do objeto de retorno
					addRandomSuffix: true,

					allowedContentTypes: [
						'image/jpeg',
						'image/png',
						'image/gif',
						'image/webp',
						'application/pdf',
						'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
						'application/vnd.ms-excel', // xls
						'text/csv',
					],
					tokenPayload: JSON.stringify({}),
				};
			},
			onUploadCompleted: async ({ blob, tokenPayload: _tokenPayload }) => {
				console.log('Upload do blob concluído', blob);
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
