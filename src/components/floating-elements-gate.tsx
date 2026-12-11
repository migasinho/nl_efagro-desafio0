'use client';

import { CentralAcessibilidade } from '@/components/central-acessibilidade';
import { ChatInterno } from '@/components/chat-interno';
import { useEstoque } from '@/components/estoque-context';
import { useNavigation } from '@/components/navigation-context';

/**
 * Renderiza os botões flutuantes (Chat, Central Acessibilidade)
 * apenas quando NÃO está na aba Profissão Laser.
 */
export function FloatingElementsGate() {
	const { activeComponent } = useNavigation();
	const { canAccessByPlan, isOnlyProfissao } = useEstoque();

	const hideFloating =
		activeComponent === 'profissao-laser' ||
		(isOnlyProfissao && !canAccessByPlan(activeComponent));

	if (hideFloating) {
		return null;
	}

	return (
		<>
			<ChatInterno />
			<CentralAcessibilidade />
		</>
	);
}
