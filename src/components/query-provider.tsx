'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * Provider global do React Query. Mantém cache das consultas dos módulos
 * agro entre trocas de aba (antes cada montagem refazia o fetch), eliminando
 * o "load" ao navegar entre telas.
 *
 * staleTime de 5min: dados recentes são reutilizados sem refetch silencioso.
 * gcTime de 10min: cache permanece após desmontar o módulo (trocar de aba).
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
	const [client] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: {
						staleTime: 5 * 60 * 1000,
						gcTime: 10 * 60 * 1000,
						retry: 1,
						refetchOnWindowFocus: false,
					},
				},
			}),
	);

	return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
