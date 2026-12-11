import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678';
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function GET(_request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		console.log('🔍 Iniciando busca de workflows do n8n...');
		console.log('📍 N8N_BASE_URL:', N8N_BASE_URL);
		console.log('🔑 N8N_API_KEY configurada:', !!N8N_API_KEY);

		if (!N8N_API_KEY) {
			console.error('❌ N8N_API_KEY não configurada');
			return NextResponse.json(
				{
					error: 'N8N_API_KEY não configurada',
					details: 'Configure a variável N8N_API_KEY no arquivo .env',
				},
				{ status: 500 },
			);
		}

		const url = `${N8N_BASE_URL}/api/v1/workflows`;
		console.log('🌐 Fazendo requisição para:', url);

		const response = await fetch(url, {
			method: 'GET',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
		});

		console.log('📊 Status da resposta:', response.status);
		console.log(
			'📊 Headers da resposta:',
			Object.fromEntries(response.headers.entries()),
		);

		if (!response.ok) {
			const errorText = await response.text();
			console.error('❌ Erro ao buscar workflows do n8n:');
			console.error('Status:', response.status);
			console.error('Response:', errorText);

			return NextResponse.json(
				{
					error: 'Erro ao conectar com n8n',
					status: response.status,
					details: errorText,
					url: url,
				},
				{ status: response.status },
			);
		}

		const data = await response.json();
		console.log('✅ Workflows encontrados:', data?.data?.length || 0);
		return NextResponse.json(data);
	} catch (error) {
		console.error('💥 Erro na API de workflows:', error);
		return NextResponse.json(
			{
				error: 'Erro interno do servidor',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
				stack: error instanceof Error ? error.stack : undefined,
			},
			{ status: 500 },
		);
	}
}
