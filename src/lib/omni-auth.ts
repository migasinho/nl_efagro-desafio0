import type { NextRequest } from 'next/server';
import { decrypt } from './auth';
import { getEmpresaDomain } from './empresa-domain';
import prisma from './prisma';

/** Token de API permanente para uso externo (curl, integrações). Vem da variável de ambiente OMNICHAT_API_TOKEN. */
const OMNICHAT_API_TOKEN =
	process.env.OMNICHAT_API_TOKEN ?? '';

export interface OmniUserPayload {
	id: string;
	email: string;
	nome: string;
	cargo: string;
}

/**
 * Retorna o payload do Agente IA com email usando o domínio da empresa (empresa-domain).
 */
function getAgenteIAPayload(): OmniUserPayload {
	const domain = getEmpresaDomain() || 'system';
	return {
		id: 'agente-ia',
		nome: 'Agente IA',
		email: `agente@${domain}`,
		cargo: 'Funcionário',
	};
}

/**
 * Resolve o usuário quando a requisição usa o token de API permanente (X-Api-Key ou Bearer api_omni_sk_...).
 * O token é comparado integralmente, sem remoção de prefixo.
 * O token sempre vale para o usuário Agente IA: mensagens/mídias enviadas pela API aparecem como do Agente IA.
 */
async function getApiTokenUser(
	apiToken: string,
): Promise<OmniUserPayload | null> {
	// Sem a variável configurada, nenhum token é aceito (evita aceitar token vazio).
	if (!OMNICHAT_API_TOKEN || apiToken !== OMNICHAT_API_TOKEN) {
		return null;
	}

	// Tentar buscar o usuário "Agente IA" no banco para usar o id real (opcional)
	try {
		const agente = await prisma.user_System.findFirst({
			where: {
				ativo: true,
				OR: [
					{ nome: { equals: 'Agente IA', mode: 'insensitive' } },
					{ email: { contains: 'agente', mode: 'insensitive' } },
				],
			},
			select: { id: true, email: true, nome: true, cargo: true },
		});
		if (agente) {
			return {
				id: agente.id,
				email: agente.email,
				nome: agente.nome,
				cargo: agente.cargo,
			};
		}
	} catch {
		// ignora erro de banco e usa payload fixo
	}

	return getAgenteIAPayload();
}

export async function getOmniUserFromRequest(
	request: NextRequest,
): Promise<OmniUserPayload | null> {
	try {
		// 1) Token de API permanente (uso externo: curl, integrações)
		// Aceita: X-Api-Key: <token> ou Authorization: Bearer api_<token>
		const apiKeyHeader = request.headers.get('x-api-key');
		if (apiKeyHeader) {
			const user = await getApiTokenUser(apiKeyHeader.trim());
			if (user) return user;
		}

		const authHeader = request.headers.get('authorization');
		if (authHeader?.startsWith('Bearer ')) {
			const token = authHeader.substring(7).trim();
			// Prefixo "api_" indica token de API permanente (evita conflito com JWT de sessão)
			if (token.startsWith('api_')) {
				const user = await getApiTokenUser(token);
				if (user) return user;
			}
			// Senão, tratar como JWT de sessão
			const session = await decrypt(token);
			if (session) {
				return {
					id: session.userId,
					email: session.email,
					nome: session.nome,
					cargo: session.cargo,
				};
			}
		}

		// 2) Cookie de sessão (SSR / uso no navegador)
		const cookie = request.cookies.get('session')?.value;
		if (cookie) {
			const session = await decrypt(cookie);
			if (session) {
				return {
					id: session.userId,
					email: session.email,
					nome: session.nome,
					cargo: session.cargo,
				};
			}
		}

		return null;
	} catch (error) {
		console.error('Erro ao verificar autenticação:', error);
		return null;
	}
}

export async function getUserFromSystem(userId: string) {
	try {
		const user = await prisma.user_System.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				nome: true,
				cargo: true,
				ativo: true,
			},
		});

		if (!user || !user.ativo) {
			return null;
		}

		return user;
	} catch (error) {
		console.error('Erro ao buscar usuário:', error);
		return null;
	}
}

export function requireAuth(
	handler: (
		request: NextRequest,
		context: Record<string, unknown>,
	) => Promise<Response>,
) {
	return async (request: NextRequest, context?: Record<string, unknown>) => {
		const user = await getOmniUserFromRequest(request);

		if (!user) {
			return Response.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Adicionar usuário ao contexto
		return handler(request, { ...context, user });
	};
}
