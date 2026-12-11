import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678';
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function GET(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		if (!N8N_API_KEY) {
			return NextResponse.json(
				{ error: 'N8N_API_KEY não configurada' },
				{ status: 500 },
			);
		}

		const { searchParams } = new URL(request.url);
		const workflowId = searchParams.get('workflowId');
		const limit = searchParams.get('limit') || '10';

		let url = `${N8N_BASE_URL}/api/v1/executions?limit=${limit}`;

		if (workflowId) {
			url += `&workflowId=${workflowId}`;
		}

		const response = await fetch(url, {
			method: 'GET',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.error('Erro ao buscar execuções do n8n:', errorText);
			return NextResponse.json(
				{ error: 'Erro ao conectar com n8n' },
				{ status: response.status },
			);
		}

		const data = await response.json();
		return NextResponse.json(data);
	} catch (error) {
		console.error('Erro na API de execuções:', error);
		return NextResponse.json(
			{ error: 'Erro interno do servidor' },
			{ status: 500 },
		);
	}
}
