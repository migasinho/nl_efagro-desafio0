import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { routeIntent } from '@/lib/ia-intent-router';

// POST: Router de intenção
export async function POST(request: NextRequest) {
	try {
		const session = await getSession();

		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const body = await request.json();
		const {
			message,
			hasImageAttachment = false,
			hasFileAttachment = false,
		} = body;

		if (!message || !message.trim()) {
			return NextResponse.json(
				{ error: 'Mensagem é obrigatória' },
				{ status: 400 },
			);
		}

		const intent = routeIntent(message, hasImageAttachment, hasFileAttachment);

		return NextResponse.json(intent);
	} catch (error: any) {
		console.error('Erro ao analisar intenção:', error);
		return NextResponse.json(
			{ error: error.message || 'Erro ao analisar intenção' },
			{ status: 500 },
		);
	}
}
