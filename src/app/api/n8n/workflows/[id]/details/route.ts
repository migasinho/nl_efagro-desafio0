import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678';
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		if (!N8N_API_KEY) {
			return NextResponse.json(
				{ error: 'N8N_API_KEY não configurada' },
				{ status: 500 },
			);
		}

		const { id } = await params;
		const url = `${N8N_BASE_URL}/api/v1/workflows/${id}`;

		console.log('🔍 Buscando detalhes do workflow:', id);

		const response = await fetch(url, {
			method: 'GET',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.error('❌ Erro ao buscar workflow:', errorText);
			return NextResponse.json(
				{ error: 'Erro ao buscar workflow' },
				{ status: response.status },
			);
		}

		const workflow = await response.json();
		console.log('✅ Workflow encontrado:', workflow.name);

		return NextResponse.json(workflow);
	} catch (error) {
		console.error('💥 Erro na API de detalhes do workflow:', error);
		return NextResponse.json(
			{ error: 'Erro interno do servidor' },
			{ status: 500 },
		);
	}
}
