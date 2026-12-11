import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678';
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function PATCH(
	request: NextRequest,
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
		const body = await request.json();

		console.log('🔄 Atualizando workflow:', id);
		console.log('📝 Dados enviados:', JSON.stringify(body, null, 2));

		const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows/${id}`, {
			method: 'PATCH',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(body),
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.error('❌ Erro ao atualizar workflow:', errorText);
			return NextResponse.json(
				{
					error: 'Erro ao atualizar workflow',
					details: errorText,
					status: response.status,
				},
				{ status: response.status },
			);
		}

		const data = await response.json();
		console.log('✅ Workflow atualizado com sucesso');
		return NextResponse.json(data);
	} catch (error) {
		console.error('💥 Erro na API de atualização de workflow:', error);
		return NextResponse.json(
			{
				error: 'Erro interno do servidor',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}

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

		const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows/${id}`, {
			method: 'GET',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.error('Erro ao buscar workflow do n8n:', errorText);
			return NextResponse.json(
				{ error: 'Erro ao conectar com n8n' },
				{ status: response.status },
			);
		}

		const data = await response.json();
		return NextResponse.json(data);
	} catch (error) {
		console.error('Erro na API de busca de workflow:', error);
		return NextResponse.json(
			{ error: 'Erro interno do servidor' },
			{ status: 500 },
		);
	}
}
