/**
 * Resolver centralizado para obter ZAPIClient a partir do banco de dados
 * Substitui o uso direto do singleton zapiClient nos endpoints
 */

import { getSession } from './auth';
import prisma from './prisma';
import { createZapiClient, type ZAPIClient, zapiClient } from './zapi-client';

/**
 * Obtém o ZAPIClient para uma instância específica pelo nome ou pela company do usuário logado.
 * Fallback: usa env vars (backward-compatible).
 * Resiliência: se a tabela OmniInstance não existir ou estiver desatualizada (P2022), usa env vars.
 */
export async function getZapiClientForInstance(
	instanceName?: string,
): Promise<{ client: ZAPIClient; instance: any }> {
	let instance = null;

	try {
		if (instanceName) {
			instance = await prisma.omniInstance.findUnique({
				where: { instanceName },
			});
		} else {
			// Buscar a primeira instância ativa
			instance = await prisma.omniInstance.findFirst({
				where: { status: { not: 'deleted' } },
				orderBy: { updatedAt: 'desc' },
			});
		}
	} catch {
		// Tabela OmniInstance inexistente ou schema desatualizado (ex: P2022)
		return { client: zapiClient, instance: null };
	}

	// Se encontrou instância com credenciais no banco, usar elas
	if (instance?.zapiInstanceId && instance?.zapiInstanceToken) {
		return {
			client: createZapiClient(
				instance.zapiInstanceId,
				instance.zapiInstanceToken,
			),
			instance,
		};
	}

	// Fallback: usa env vars (backward-compatible)
	return {
		client: zapiClient,
		instance,
	};
}

/**
 * Obtém o ZAPIClient para a company do usuário logado via sessão.
 * Resiliência: se a tabela OmniInstance não existir ou estiver desatualizada (P2022), usa env vars.
 */
export async function getZapiClientForCompany(
	companyId: string,
): Promise<{ client: ZAPIClient; instance: any }> {
	let instance = null;

	try {
		instance = await prisma.omniInstance.findFirst({
			where: {
				companyId,
				status: { not: 'deleted' },
			},
			orderBy: { updatedAt: 'desc' },
		});
	} catch {
		// Tabela OmniInstance inexistente ou schema desatualizado (ex: P2022)
		return { client: zapiClient, instance: null };
	}

	if (instance?.zapiInstanceId && instance?.zapiInstanceToken) {
		return {
			client: createZapiClient(
				instance.zapiInstanceId,
				instance.zapiInstanceToken,
			),
			instance,
		};
	}

	// Fallback
	return {
		client: zapiClient,
		instance,
	};
}

/**
 * Obtém o ZAPIClient + instância a partir da sessão do usuário
 */
export async function getZapiClientFromSession(): Promise<{
	client: ZAPIClient;
	instance: any;
}> {
	const session = await getSession();

	if (session?.companyId) {
		return getZapiClientForCompany(session.companyId);
	}

	// Sem company na sessão, fallback para instância padrão
	return getZapiClientForInstance();
}
