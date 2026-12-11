import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import type { SessionPayload } from '@/lib/auth';
import prisma from '@/lib/prisma';

export interface AgroContext {
	session: SessionPayload;
	companyId: string;
}

/**
 * Garante sessão autenticada e resolve a empresa (tenant) do usuário.
 *
 * Usa `session.companyId`; se ausente (instalação single-tenant), cai para a
 * primeira Company cadastrada. Retorna NextResponse de erro quando não há
 * sessão ou empresa.
 */
export async function requireAgroContext(): Promise<
	AgroContext | NextResponse
> {
	const session = await requireApiSession();
	if (session instanceof NextResponse) return session;
	// Perfil contador só usa as rotas fiscais dedicadas.
	if ((session.cargo ?? '').toLowerCase() === 'contador') {
		return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
	}

	let companyId = session.companyId ?? null;
	if (!companyId) {
		const first = await prisma.company.findFirst({ select: { id: true } });
		companyId = first?.id ?? null;
	}
	if (!companyId) {
		return NextResponse.json(
			{ error: 'Nenhuma empresa configurada.' },
			{ status: 400 },
		);
	}

	return { session, companyId };
}
