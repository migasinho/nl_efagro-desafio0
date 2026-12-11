'use client';

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from 'react';

interface NavigationContextType {
	activeComponent: string;
	setActiveComponent: (component: string) => void;
	gerenciamentoInitialTab: string | null;
	setGerenciamentoInitialTab: (tab: string | null) => void;
	/** id do pedido (Venda) pra abrir direto no detalhe ao navegar pro módulo
	 * de Pedidos (ex.: clicando numa saída de venda na tela de Estoque) */
	pedidoDetalheId: string | null;
	setPedidoDetalheId: (id: string | null) => void;
	/** moduleId com tutorial pendente de abertura automática (setado pelo Guia do Sistema) */
	pendingTutorial: string | null;
	/** Navega para o módulo e marca o tutorial dele para abrir sozinho assim que a página carregar */
	requestTutorial: (component: string) => void;
	/** Limpa o sinalizador após o tutorial abrir (evita reabrir em navegações futuras) */
	clearPendingTutorial: () => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(
	undefined,
);

interface NavigationProviderProps {
	children: ReactNode;
	initialComponent?: string;
}

export function NavigationProvider({
	children,
	initialComponent = 'dashboard',
}: NavigationProviderProps) {
	const [activeComponent, setActiveComponentState] = useState(initialComponent);
	const [gerenciamentoInitialTab, setGerenciamentoInitialTabState] = useState<
		string | null
	>(null);
	const [pedidoDetalheId, setPedidoDetalheIdState] = useState<string | null>(
		null,
	);
	const [pendingTutorial, setPendingTutorial] = useState<string | null>(null);

	// Usar useCallback para estabilizar a função
	const setActiveComponent = useCallback((component: string) => {
		setActiveComponentState(component);
	}, []);

	const setGerenciamentoInitialTab = useCallback((tab: string | null) => {
		setGerenciamentoInitialTabState(tab);
	}, []);

	const setPedidoDetalheId = useCallback((id: string | null) => {
		setPedidoDetalheIdState(id);
	}, []);

	const requestTutorial = useCallback((component: string) => {
		setActiveComponentState(component);
		setPendingTutorial(component);
	}, []);

	const clearPendingTutorial = useCallback(() => {
		setPendingTutorial(null);
	}, []);

	// Memoizar o valor do contexto
	const contextValue = useMemo(
		() => ({
			activeComponent,
			setActiveComponent,
			gerenciamentoInitialTab,
			setGerenciamentoInitialTab,
			pedidoDetalheId,
			setPedidoDetalheId,
			pendingTutorial,
			requestTutorial,
			clearPendingTutorial,
		}),
		[
			activeComponent,
			setActiveComponent,
			gerenciamentoInitialTab,
			setGerenciamentoInitialTab,
			pedidoDetalheId,
			setPedidoDetalheId,
			pendingTutorial,
			requestTutorial,
			clearPendingTutorial,
		],
	);

	return (
		<NavigationContext.Provider value={contextValue}>
			{children}
		</NavigationContext.Provider>
	);
}

export function useNavigation() {
	const context = useContext(NavigationContext);
	if (context === undefined) {
		throw new Error('useNavigation must be used within a NavigationProvider');
	}
	return context;
}
