import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

const N8N_BASE_URL = process.env.N8N_BASE_URL || 'http://localhost:5678';
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function GET(_request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		console.log('🧪 Testando conexão com n8n...');
		console.log('📍 N8N_BASE_URL:', N8N_BASE_URL);
		console.log('🔑 N8N_API_KEY configurada:', !!N8N_API_KEY);

		if (!N8N_API_KEY) {
			return NextResponse.json({
				success: false,
				error: 'N8N_API_KEY não configurada',
				details: 'Configure a variável N8N_API_KEY no arquivo .env',
			});
		}

		// Teste básico de conectividade
		const testUrl = `${N8N_BASE_URL}/api/v1/workflows`;
		console.log('🌐 Testando URL:', testUrl);

		const response = await fetch(testUrl, {
			method: 'GET',
			headers: {
				'X-N8N-API-KEY': N8N_API_KEY,
				'Content-Type': 'application/json',
			},
		});

		console.log('📊 Status:', response.status);
		console.log('📊 Headers:', Object.fromEntries(response.headers.entries()));

		if (response.ok) {
			const data = await response.json();
			return NextResponse.json({
				success: true,
				message: 'Conexão com n8n estabelecida com sucesso!',
				workflows: data?.data?.length || 0,
				url: testUrl,
				status: response.status,
			});
		} else {
			const errorText = await response.text();
			return NextResponse.json({
				success: false,
				error: 'Erro ao conectar com n8n',
				status: response.status,
				details: errorText,
				url: testUrl,
			});
		}
	} catch (error) {
		console.error('💥 Erro no teste de conexão:', error);
		return NextResponse.json({
			success: false,
			error: 'Erro de conectividade',
			details: error instanceof Error ? error.message : 'Erro desconhecido',
			url: N8N_BASE_URL,
		});
	}
}
