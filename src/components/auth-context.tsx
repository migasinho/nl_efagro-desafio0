'use client';

import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import type { ModeloPermissoes } from '@/components/estoque-context';

interface User {
	id: string;
	email: string;
	nome: string;
	cargo: string;
}

interface AuthContextType {
	user: User | null;
	permissions: ModeloPermissoes | null;
	isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({
	children,
	initialUser,
}: {
	children: ReactNode;
	initialUser: User | null;
}) {
	const [user, _setUser] = useState<User | null>(initialUser);
	const [permissions, setPermissions] = useState<ModeloPermissoes | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const permissionsCache = useRef<Map<string, ModeloPermissoes>>(new Map());

	useEffect(() => {
		// Buscar permissões do usuário quando o user mudar
		async function fetchPermissions() {
			if (!user) {
				setPermissions(null);
				return;
			}

			// Verificar cache antes de buscar
			const cached = permissionsCache.current.get(user.id);
			if (cached) {
				setPermissions(cached);
				return;
			}

			setIsLoading(true);
			try {
				const response = await fetch(
					`/api/gerencia-system/usuarios/${user.id}/permissoes`,
				);
				if (!response.ok) {
					throw new Error('Falha ao buscar permissões do usuário');
				}
				const data = await response.json();
				// Cachear permissões
				permissionsCache.current.set(user.id, data);
				setPermissions(data);
			} catch (error) {
				console.error('Erro ao buscar permissões:', error);
				setPermissions(null);
			} finally {
				setIsLoading(false);
			}
		}

		fetchPermissions();
	}, [user]);

	// Memoizar o valor do contexto
	const contextValue = useMemo(
		() => ({
			user,
			permissions,
			isLoading,
		}),
		[user, permissions, isLoading],
	);

	return (
		<AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
}
