'use client';

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from 'react';
import { useAuth } from '@/components/auth-context';
import type { SidebarPreferences } from '@/lib/sidebar-config';

interface SidebarPreferencesContextValue {
	preferences: SidebarPreferences;
	isLoading: boolean;
	refetch: () => Promise<void>;
	updatePreferences: (
		prefs: SidebarPreferences,
	) => Promise<{ ok: boolean; error?: string }>;
}

const SidebarPreferencesContext =
	createContext<SidebarPreferencesContextValue | null>(null);

export function SidebarPreferencesProvider({
	children,
}: {
	children: ReactNode;
}) {
	const { user } = useAuth();
	const [preferences, setPreferences] = useState<SidebarPreferences>({});
	const [isLoading, setIsLoading] = useState(true);

	const refetch = useCallback(async () => {
		if (!user?.id) {
			setPreferences({});
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		try {
			const res = await fetch(`/api/usuarios/${user.id}/config-sidebar`);
			if (res.ok) {
				const data = await res.json();
				setPreferences(data ?? {});
			} else {
				setPreferences({});
			}
		} catch {
			setPreferences({});
		} finally {
			setIsLoading(false);
		}
	}, [user?.id]);

	useEffect(() => {
		refetch();
	}, [refetch]);

	const updatePreferences = useCallback(
		async (prefs: SidebarPreferences) => {
			if (!user?.id) return { ok: false as const, error: 'Não autenticado' };
			const res = await fetch(`/api/usuarios/${user.id}/config-sidebar`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(prefs),
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				return { ok: false as const, error: data?.error ?? 'Erro ao salvar' };
			}
			const data = await res.json();
			setPreferences(data.preferences ?? prefs);
			return { ok: true as const };
		},
		[user?.id],
	);

	const value = useMemo(
		() => ({
			preferences,
			isLoading,
			refetch,
			updatePreferences,
		}),
		[preferences, isLoading, refetch, updatePreferences],
	);

	return (
		<SidebarPreferencesContext.Provider value={value}>
			{children}
		</SidebarPreferencesContext.Provider>
	);
}

export function useSidebarPreferencesContext() {
	const ctx = useContext(SidebarPreferencesContext);
	if (!ctx) {
		throw new Error(
			'useSidebarPreferencesContext must be used within SidebarPreferencesProvider',
		);
	}
	return ctx;
}
