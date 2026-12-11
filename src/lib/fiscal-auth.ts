import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function requireFiscalAdmin() {
	const session = await getSession();
	if (!session) {
		return { error: 'Não autorizado', status: 401 as const };
	}
	const me = await prisma.user_System.findUnique({
		where: { id: session.userId },
		select: { permissoes: true, cargo: true },
	});
	const canAdmin =
		(me?.permissoes as { configuracoes?: { canAdmin?: boolean } })
			?.configuracoes?.canAdmin === true;
	const isAdmin = me?.cargo === 'admin' || me?.cargo === 'administrador';
	if (!canAdmin && !isAdmin) {
		return {
			error: 'Sem permissão para acessar o controle fiscal',
			status: 403 as const,
		};
	}
	const companyId = session.companyId;
	if (!companyId) {
		return {
			error: 'Empresa não identificada. Faça login novamente.',
			status: 403 as const,
		};
	}
	return { session, companyId };
}

export type PapelFiscal = 'admin' | 'contador';

/**
 * Acesso à área fiscal: administrador fiscal OU contador ativo da empresa.
 * O contador é relido do banco (ativo/cargo), então desativá-lo vale na hora.
 * Emissão, cancelamento, certificado e liga/desliga de emissão continuam em
 * `requireFiscalAdmin`.
 */
export async function requireFiscalAccess() {
	const session = await getSession();
	if (!session) {
		return { error: 'Não autorizado', status: 401 as const };
	}
	const me = await prisma.user_System.findUnique({
		where: { id: session.userId },
		select: { permissoes: true, cargo: true, ativo: true, companyId: true },
	});
	if (!me || me.ativo === false) {
		return { error: 'Usuário inativo', status: 403 as const };
	}
	const cargo = (me.cargo ?? '').toLowerCase();
	const canAdmin =
		(me.permissoes as { configuracoes?: { canAdmin?: boolean } })?.configuracoes
			?.canAdmin === true;
	const papel: PapelFiscal | null =
		cargo === 'contador'
			? 'contador'
			: canAdmin || cargo === 'admin' || cargo === 'administrador'
				? 'admin'
				: null;
	if (!papel) {
		return {
			error: 'Sem permissão para acessar o controle fiscal',
			status: 403 as const,
		};
	}
	// A empresa vem do banco (não só do token), para o contador nunca ficar
	// preso a uma empresa antiga da sessão.
	const companyId = me.companyId ?? session.companyId;
	if (!companyId) {
		return {
			error: 'Empresa não identificada. Faça login novamente.',
			status: 403 as const,
		};
	}
	return { session, companyId, papel };
}
