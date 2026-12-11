import 'server-only';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSession, type SessionPayload } from '@/lib/auth';

const ADMIN_CARGOS = new Set([
	'admin',
	'dono',
	'administrador',
	'gerencia',
	'gerente',
]);

const PL_API_URL =
	process.env.NEXT_PUBLIC_PL_API_URL ??
	process.env.NEXT_PUBLIC_API_URL ??
	process.env.PL_API_URL ??
	'';

const COURSE_ONLY =
	process.env.NEXT_PUBLIC_TENANT_MODE === 'course_only' ||
	process.env.TENANT_MODE === 'course_only';

interface PLJwtPayload {
	sub?: string;
	email?: string;
	role?: string;
	exp?: number;
}

function decodeJwtPayloadUnsafe(token: string): PLJwtPayload | null {
	try {
		const part = token.split('.')[1];
		if (!part) return null;
		const json = Buffer.from(
			part.replace(/-/g, '+').replace(/_/g, '/'),
			'base64',
		).toString('utf-8');
		return JSON.parse(json) as PLJwtPayload;
	} catch {
		return null;
	}
}

/**
 * Em modo course_only, valida o Bearer token do PL chamando a API central.
 * Retorna SessionPayload "guest" baseada no JWT decoded se válido, ou null
 * se inválido/ausente.
 *
 * Como o tenant não tem DB local em course_only, não há `Users` ou
 * `Customers` locais — montamos uma session minimalista a partir do JWT
 * (sub=userId, email, role).
 */
async function tryBearerSessionCourseOnly(): Promise<SessionPayload | null> {
	if (!COURSE_ONLY) return null;
	if (!PL_API_URL) return null;

	const h = await headers();
	const authHeader = h.get('authorization');
	if (!authHeader?.startsWith('Bearer ')) return null;
	const token = authHeader.replace('Bearer ', '').trim();
	if (!token) return null;

	// Valida via API central — qualquer endpoint autenticado serve.
	// `/me/subscription` requer authenticateCustomer. Aceitamos:
	//  - 200 (subscription ativa)
	//  - 404 (sem subscription mas autenticado)
	// Rejeitamos 401 (token inválido/expirado).
	let res: Response;
	try {
		res = await fetch(`${PL_API_URL}/me/subscription`, {
			headers: { Authorization: `Bearer ${token}` },
			cache: 'no-store',
		});
	} catch {
		return null;
	}
	if (res.status === 401) return null;

	const payload = decodeJwtPayloadUnsafe(token);
	if (!payload?.sub) return null;

	return {
		userId: payload.sub,
		email: payload.email ?? '',
		nome: '',
		cargo: payload.role ?? 'customer',
		expiresAt: payload.exp
			? new Date(payload.exp * 1000)
			: new Date(Date.now() + 3600_000),
		companyId: null,
		plan: null,
	};
}

export async function requireApiSession(): Promise<
	SessionPayload | NextResponse
> {
	// 1. Cookie de sessão local (modo full)
	const session = await getSession();
	if (session?.userId) return session;

	// 2. Em course_only, tenta Bearer token do PL
	const bearer = await tryBearerSessionCourseOnly();
	if (bearer) return bearer;

	return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
}

export async function requireAdmin(): Promise<SessionPayload | NextResponse> {
	const session = await getSession();
	if (!session?.userId) {
		// Em course_only, admin endpoints continuam fechados — exige sessão
		// local de staff (cookie). Bearer token de customer nunca é admin.
		return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
	}
	const cargo = (session.cargo || '').toLowerCase();
	if (!ADMIN_CARGOS.has(cargo)) {
		return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
	}
	return session;
}

export function isAdminCargo(cargo: string | null | undefined): boolean {
	return ADMIN_CARGOS.has((cargo || '').toLowerCase());
}
