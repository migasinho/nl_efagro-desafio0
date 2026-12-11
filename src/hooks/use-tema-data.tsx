'use client';

import {
	createContext,
	type ReactNode,
	useContext,
	useSyncExternalStore,
} from 'react';
import { type TemaData, temaDaData } from '@/lib/temas-datas';

/**
 * `undefined` = sem override (segue a data). `null` = força tudo desligado.
 * Um `TemaData` = força aquele tema (usado na página de preview).
 */
const TemaDataOverrideContext = createContext<TemaData | null | undefined>(
	undefined,
);

/** Força um tema (ou `null` = nenhum) para tudo que estiver dentro. */
export function TemaDataOverrideProvider({
	tema,
	children,
}: {
	tema: TemaData | null | undefined;
	children: ReactNode;
}) {
	return (
		<TemaDataOverrideContext.Provider value={tema}>
			{children}
		</TemaDataOverrideContext.Provider>
	);
}

const assinarNada = () => () => {};

/**
 * Tema comemorativo que vale agora, ou `null`. No servidor (e na hidratação)
 * é sempre `null`; a data é conferida só no navegador, então não há
 * hydration mismatch. Um `TemaDataOverrideProvider` acima tem prioridade.
 */
export function useTemaData(): TemaData | null {
	const override = useContext(TemaDataOverrideContext);
	const daData = useSyncExternalStore(
		assinarNada,
		() => temaDaData(),
		() => null,
	);
	return override === undefined ? daData : override;
}
