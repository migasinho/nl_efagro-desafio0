'use client';

import type { CSSProperties } from 'react';
import { useTemaData } from '@/hooks/use-tema-data';
import type { TemaData } from '@/lib/temas-datas';
import { cn } from '@/lib/utils';

/**
 * Faixa de 2px nas cores do tema na borda de baixo da barra do topo.
 * O pai precisa ser `relative`/`fixed`/`sticky`.
 */
export function FaixaTema({
	tema: temaForcado,
	className,
}: {
	/** Força um tema (ou `null` = nenhum). Sem isso, segue a data/override. */
	tema?: TemaData | null;
	className?: string;
}) {
	const temaAtual = useTemaData();
	const tema = temaForcado === undefined ? temaAtual : temaForcado;
	if (!tema) return null;

	return (
		<div
			aria-hidden="true"
			data-tema-faixa={tema}
			className={cn(
				'pointer-events-none absolute inset-x-0 -bottom-px h-[2px] opacity-70 dark:opacity-50',
				className,
			)}
			style={FAIXAS[tema]}
		/>
	);
}

const listras = (
	...partes: [cor: string, largura: number][]
): CSSProperties => {
	let x = 0;
	const paradas = partes.map(([cor, largura]) => {
		const parada = `${cor} ${x}px ${x + largura}px`;
		x += largura;
		return parada;
	});
	return {
		backgroundImage: `repeating-linear-gradient(90deg, ${paradas.join(', ')})`,
	};
};

const FAIXAS: Record<TemaData, CSSProperties> = {
	natal: listras(
		['#C8102E', 14],
		['#FFFFFF', 6],
		['#15803D', 14],
		['#FFFFFF', 6],
	),
	'ano-novo': listras(['#D4A017', 16], ['#CBD5E1', 8]),
	carnaval: listras(
		['#7C3AED', 12],
		['#FACC15', 12],
		['#16A34A', 12],
		['#EC4899', 12],
	),
	'dia-da-mulher': listras(['#C084FC', 18], ['#F9A8D4', 18]),
	'dia-do-consumidor': listras(['var(--primary, #6D28D9)', 16], ['#FFFFFF', 6]),
	pascoa: listras(
		['#F9A8D4', 12],
		['#93C5FD', 12],
		['#FDE68A', 12],
		['#86EFAC', 12],
	),
	// Xadrez: duas fileiras de 1px com os quadradinhos desencontrados.
	'festa-junina': {
		backgroundImage:
			'repeating-linear-gradient(90deg, #DC2626 0 4px, #FFFFFF 4px 8px), repeating-linear-gradient(90deg, #FFFFFF 0 4px, #DC2626 4px 8px)',
		backgroundSize: '100% 1px, 100% 1px',
		backgroundPosition: 'top, bottom',
		backgroundRepeat: 'no-repeat',
	},
	independencia: listras(['#15803D', 20], ['#FACC15', 20]),
	'dia-do-cliente': listras(['#E6B422', 18], ['#F5DE8A', 18]),
	'black-friday': listras(['#0A0A0A', 16], ['#D4A017', 6]),
};
