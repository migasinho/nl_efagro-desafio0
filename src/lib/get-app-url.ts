import type { NextRequest } from 'next/server';

/**
 * Resolve a URL base da aplicação dinamicamente.
 * Como a aplicação serve múltiplos sistemas/domínios,
 * a URL é derivada dos headers da requisição.
 *
 * Prioridade:
 * 1. Headers do request (x-forwarded-proto + host) — principal, funciona para qualquer domínio
 * 2. APP_BASE_URL env var (server-only override opcional)
 * 3. NEXT_PUBLIC_APP_URL env var (fallback)
 * 4. http://localhost:3000 (apenas desenvolvimento)
 */
export function getAppBaseUrl(request?: NextRequest): string {
	// 1. Derivar do request (principal — funciona para qualquer domínio)
	if (request) {
		const proto = request.headers.get('x-forwarded-proto') || 'https';
		const host =
			request.headers.get('x-forwarded-host') || request.headers.get('host');
		if (host && !host.startsWith('localhost')) {
			return `${proto}://${host}`;
		}
	}

	// 2. Override via env (opcional, para casos sem request)
	if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL;
	if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;

	// 3. Fallback desenvolvimento
	return 'http://localhost:3000';
}
