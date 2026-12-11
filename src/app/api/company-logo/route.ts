import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

/**
 * Logo da empresa.
 *
 * No sistema agro ainda não há personalização visual persistida (a antiga
 * ConfiguracaoLoja foi descartada). A UI usa o logo padrão como fallback.
 * Mantemos o contrato (GET/PUT) para não quebrar topbar/sidebar/login.
 */
export async function GET() {
	return NextResponse.json({ logoUrl: null, logoUrlWhite: null });
}

export async function PUT(request: Request) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	// Persistência de logo desativada nesta fase — ecoamos os valores recebidos.
	const data = await request.json().catch(() => ({}));
	return NextResponse.json({
		logoUrl: data?.logoUrl ?? null,
		logoUrlWhite: data?.logoUrlWhite ?? null,
	});
}
