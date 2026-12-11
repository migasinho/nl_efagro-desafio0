import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getSaoPauloHoursMinutes, getSaoPauloTime } from '@/lib/utils';

export interface User {
	id: string;
	email: string;
	nome: string;
	cargo: 'admin' | 'funcionario' | 'gerente';
	senha: string;
	ativo: boolean;
	dataCriacao: string;
}

export async function getUserByEmail(email: string): Promise<User | null> {
	try {
		const user = await prisma.user_System.findFirst({
			where: {
				email: email,
				ativo: true,
			},
		});

		if (!user) {
			return null;
		}

		// Verificações de bloqueio e janela de acesso
		const { hours, minutes } = getSaoPauloHoursMinutes();
		const saoPauloNow = getSaoPauloTime();
		const withinWindow = (() => {
			if (!user.janelaAcessoInicio || !user.janelaAcessoFim) return true;
			const [hi, mi] = user.janelaAcessoInicio
				.split(':')
				.map((n) => parseInt(n, 10));
			const [hf, mf] = user.janelaAcessoFim
				.split(':')
				.map((n) => parseInt(n, 10));
			const cur = hours * 60 + minutes;
			const startMin = hi * 60 + mi;
			const endMin = hf * 60 + mf;
			return cur >= startMin && cur <= endMin;
		})();

		if (user.forcarLogout) {
			if (
				user.bloqueadoAte &&
				saoPauloNow >= user.bloqueadoAte &&
				withinWindow
			) {
				await prisma.user_System.update({
					where: { id: user.id },
					data: { forcarLogout: false, bloqueadoAte: null },
				});
			} else {
				return null;
			}
		}

		if (!withinWindow) {
			return null;
		}

		return {
			id: user.id,
			email: user.email,
			nome: user.nome,
			cargo: user.cargo as 'admin' | 'funcionario' | 'gerente',
			senha: user.senha,
			ativo: user.ativo,
			dataCriacao: user.data_criacao?.toISOString() || new Date().toISOString(),
		};
	} catch (error) {
		console.error('Erro ao buscar usuário:', error);
		return null;
	}
}

// Função auxiliar para obter permissões baseadas em cargo (fallback)
export function getUserPermissionsByCargo(cargo: string) {
	const permissions = {
		admin: {
			canViewDashboard: true,
			canManageStock: true,
			canManageSales: true,
			canViewReports: true,
			canViewIA: true,
			canCreateQuotes: true,
			canManageUsers: true,
			canDecreaseStock: true,
		},
		gerente: {
			canViewDashboard: true,
			canManageStock: true,
			canManageSales: true,
			canViewReports: true,
			canViewIA: true,
			canCreateQuotes: true,
			canManageUsers: false,
			canDecreaseStock: false,
		},
		funcionario: {
			canViewDashboard: false,
			canManageStock: true,
			canManageSales: true,
			canViewIA: false,
			canViewReports: true,
			canCreateQuotes: false,
			canManageUsers: false,
			canDecreaseStock: false,
		},
	};

	return (
		permissions[cargo as keyof typeof permissions] || permissions.funcionario
	);
}

// Função para verificar senha
export async function verifyPassword(
	password: string,
	hashedPassword: string,
): Promise<boolean> {
	return bcrypt.compare(password, hashedPassword);
}

// Função para hash da senha
export async function hashPassword(password: string): Promise<string> {
	return bcrypt.hash(password, 10);
}

export async function createUser(userData: {
	email: string;
	nome: string;
	cargo: 'admin' | 'funcionario' | 'gerente';
	senha: string;
	ativo?: boolean;
	permissoes?: any;
}): Promise<User | null> {
	try {
		const hashedPassword = await hashPassword(userData.senha);

		const newUser = await prisma.user_System.create({
			data: {
				email: userData.email,
				nome: userData.nome,
				cargo: userData.cargo,
				senha: hashedPassword,
				ativo: userData.ativo ?? true,
				data_criacao: new Date(),
				data_edicao: new Date(),
				permissoes: userData.permissoes,
			},
		});

		return {
			id: newUser.id,
			email: newUser.email,
			nome: newUser.nome,
			cargo: newUser.cargo as 'admin' | 'funcionario' | 'gerente',
			senha: newUser.senha,
			ativo: newUser.ativo,
			dataCriacao:
				newUser.data_criacao?.toISOString() || new Date().toISOString(),
		};
	} catch (error) {
		console.error('Erro ao criar usuário:', error);
		return null;
	}
}

// Função para listar todos os usuários
export async function getAllUsers(): Promise<User[]> {
	try {
		const users = await prisma.user_System.findMany({
			where: { ativo: true },
			orderBy: { data_criacao: 'desc' },
		});

		return users.map((user) => ({
			id: user.id,
			email: user.email,
			nome: user.nome,
			cargo: user.cargo as 'admin' | 'funcionario' | 'gerente',
			senha: user.senha,
			ativo: user.ativo,
			dataCriacao: user.data_criacao?.toISOString() || new Date().toISOString(),
		}));
	} catch (error) {
		console.error('Erro ao listar usuários:', error);
		return [];
	}
}

export async function deleteUser(id: string): Promise<boolean> {
	try {
		await prisma.user_System.update({
			where: { id },
			data: {
				ativo: false,
				data_edicao: new Date(),
			},
		});
		return true;
	} catch (error) {
		console.error('Erro ao deletar usuário:', error);
		return false;
	}
}

export async function getUserPermissions(userId: string) {
	try {
		const user = await prisma.user_System.findUnique({
			where: { id: userId },
			select: { permissoes: true },
		});

		return user?.permissoes || null;
	} catch (error) {
		console.error('Erro ao buscar permissões do usuário:', error);
		return null;
	}
}
