'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getUserByEmail, verifyPassword } from '@/lib/users';
import { getSaoPauloHoursMinutes } from '@/lib/utils';

export interface LoginState {
	error?: string;
	success?: boolean;
}

export async function login(
	_prevState: LoginState,
	formData: FormData,
): Promise<LoginState> {
	const email = formData.get('email') as string;
	const password = formData.get('password') as string;

	if (!email || !password) {
		return { error: 'Email e senha são obrigatórios' };
	}

	let destinoPorCargo = '/dashboard';
	try {
		const user = await getUserByEmail(email);

		if (!user) {
			// Checagem refinada para diferenciar acesso bloqueado de credenciais inválidas
			try {
				const candidate = await prisma.user_System.findFirst({
					where: { email },
				});
				if (candidate) {
					const { hours, minutes } = getSaoPauloHoursMinutes();
					const outsideWindow = (() => {
						if (!candidate.janelaAcessoInicio || !candidate.janelaAcessoFim)
							return false;
						const [hi, mi] = candidate.janelaAcessoInicio
							.split(':')
							.map((n) => parseInt(n, 10));
						const [hf, mf] = candidate.janelaAcessoFim
							.split(':')
							.map((n) => parseInt(n, 10));
						const cur = hours * 60 + minutes;
						const startMin = hi * 60 + mi;
						const endMin = hf * 60 + mf;
						return cur < startMin || cur > endMin;
					})();

					if (candidate.forcarLogout) {
						return {
							error: 'Acesso bloqueado. Solicite liberação ao administrador.',
						};
					}
					if (outsideWindow) {
						return { error: 'Acesso bloqueado fora do horário permitido.' };
					}
				}
			} catch {}
			return { error: 'Credenciais inválidas' };
		}

		const isValidPassword = await verifyPassword(password, user.senha);

		if (!isValidPassword) {
			return { error: 'Credenciais inválidas' };
		}

		const userWithCompany = await prisma.user_System.findUnique({
			where: { id: user.id },
			select: {
				companyId: true,
				company: { select: { id: true, plan: true } },
			},
		});
		const companyId =
			userWithCompany?.company?.id ?? userWithCompany?.companyId ?? null;
		const plan = userWithCompany?.company?.plan ?? null;

		await createSession(
			user.id,
			user.email,
			user.nome,
			user.cargo,
			companyId,
			plan != null ? String(plan) : null,
		);
		if ((user.cargo ?? '').toLowerCase() === 'contador') {
			destinoPorCargo = '/contador';
		}
	} catch (error) {
		console.error('Erro no login:', error);
		return { error: 'Erro interno do servidor' };
	}

	redirect(destinoPorCargo);
}

export async function logout() {
	await deleteSession();
	redirect('/login');
}
