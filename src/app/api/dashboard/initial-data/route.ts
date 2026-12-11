// /app/api/dashboard/initial-data/route.ts
// Fallback client-side do carregamento inicial do contexto (estoque-context).
// Reaproveita a mesma função usada server-side no dashboard/layout.

import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import { getInitialData } from '@/lib/initial-data';

export async function GET(): Promise<NextResponse> {
	const session = await requireApiSession();
	if (session instanceof NextResponse) return session;

	try {
		const data = await getInitialData(session.userId);
		return NextResponse.json(data);
	} catch (error) {
		console.error('Erro ao carregar initial-data:', error);
		return NextResponse.json(
			{ error: 'Erro ao carregar dados iniciais' },
			{ status: 500 },
		);
	}
}
