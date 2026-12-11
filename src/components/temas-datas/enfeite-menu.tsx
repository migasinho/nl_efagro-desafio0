'use client';

import { type CSSProperties, Fragment, type ReactNode } from 'react';
import { useTemaData } from '@/hooks/use-tema-data';
import type { TemaData } from '@/lib/temas-datas';
import { cn } from '@/lib/utils';

/**
 * Detalhe fino (8px de altura) no topo do cabeçalho do menu lateral.
 * O pai precisa ser `relative`. Anima devagar só com `motion-safe` (respeita
 * `prefers-reduced-motion`). Temas sem enfeite de menu retornam `null`.
 * Precisa do keyframe `tema-pisca` no CSS global.
 */
export function EnfeiteMenu({
	tema: temaForcado,
	className,
}: {
	/** Força um tema (ou `null` = nenhum). Sem isso, segue a data/override. */
	tema?: TemaData | null;
	className?: string;
}) {
	const temaAtual = useTemaData();
	const tema = temaForcado === undefined ? temaAtual : temaForcado;
	const varal = tema ? VARAIS[tema] : null;
	if (!varal) return null;

	return (
		<div
			aria-hidden="true"
			data-tema-enfeite={tema}
			className={cn(
				'pointer-events-none absolute inset-x-0 top-0 flex h-2 overflow-hidden px-3',
				varal.alinhamento ?? 'items-center',
				varal.gap,
				className,
			)}
		>
			{varal.fio && (
				<span className="absolute inset-x-0 top-[3px] h-px bg-foreground/10" />
			)}
			{Array.from({ length: varal.quantidade }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: lista fixa e decorativa
				<Fragment key={i}>{varal.item(i)}</Fragment>
			))}
		</div>
	);
}

type Varal = {
	quantidade: number;
	gap: string;
	fio?: boolean;
	alinhamento?: string;
	item: (i: number) => ReactNode;
};

const PISCA = 'motion-safe:animate-[tema-pisca_3s_ease-in-out_infinite]';
const BRILHO_LENTO = 'motion-safe:animate-[tema-pisca_5s_ease-in-out_infinite]';

function bolinha(
	cor: string,
	tamanho: number,
	extra?: CSSProperties,
	classe = PISCA,
): ReactNode {
	return (
		<span
			className={cn('relative shrink-0 rounded-full opacity-80', classe)}
			style={{
				backgroundColor: cor,
				width: tamanho,
				height: tamanho,
				...extra,
			}}
		/>
	);
}

const LUZES_NATAL = ['#C8102E', '#15803D', '#D4A017'] as const;
const CONFETE_ANO_NOVO = ['#D4A017', '#CBD5E1', '#E9C46A', '#94A3B8'] as const;
const CONFETE_CARNAVAL = ['#7C3AED', '#FACC15', '#16A34A', '#EC4899'] as const;
const OVOS_PASCOA = ['#F9A8D4', '#93C5FD', '#FDE68A', '#86EFAC'] as const;
const BANDEIRAS_JUNINAS = [
	'#DC2626',
	'#FACC15',
	'#2563EB',
	'#16A34A',
	'#F97316',
] as const;

/** Variação determinística (sem Math.random, para não dar hydration mismatch). */
const vai = (i: number, n: number) => (i * 7 + 3) % n;

const VARAIS: Record<TemaData, Varal | null> = {
	// Varal de luzinhas vermelho/verde/dourado.
	natal: {
		quantidade: 24,
		gap: 'gap-3',
		fio: true,
		item: (i) =>
			bolinha(LUZES_NATAL[i % LUZES_NATAL.length], 5, {
				animationDelay: `${i % 3}s`,
			}),
	},

	// Pontinhos dourados e prateados espalhados, brilho lento.
	'ano-novo': {
		quantidade: 30,
		gap: 'gap-2.5',
		item: (i) =>
			bolinha(
				CONFETE_ANO_NOVO[i % CONFETE_ANO_NOVO.length],
				[2, 3, 2.5, 3.5][vai(i, 4)],
				{
					marginTop: `${[-3, 1, -1, 3, 0][vai(i, 5)]}px`,
					animationDelay: `${vai(i, 5) * 0.9}s`,
				},
				BRILHO_LENTO,
			),
	},

	// Confetes coloridos (tirinhas e bolinhas) bem discretos.
	carnaval: {
		quantidade: 28,
		gap: 'gap-2.5',
		item: (i) => {
			const cor = CONFETE_CARNAVAL[i % CONFETE_CARNAVAL.length];
			if (i % 3 === 1) {
				return bolinha(cor, 3, {
					marginTop: `${[-2, 2, 0][vai(i, 3)]}px`,
					animationDelay: `${vai(i, 4) * 0.8}s`,
				});
			}
			return (
				<span
					className={cn(
						'relative h-[5px] w-[2px] shrink-0 rounded-[1px] opacity-75',
						BRILHO_LENTO,
					)}
					style={{
						backgroundColor: cor,
						rotate: `${[-35, 20, 55, -10, 70][vai(i, 5)]}deg`,
						marginTop: `${[-1, 2, 0, -2][vai(i, 4)]}px`,
						animationDelay: `${vai(i, 4) * 0.8}s`,
					}}
				/>
			);
		},
	},

	'dia-da-mulher': null,
	'dia-do-consumidor': null,

	// Ovinhos pastel pequenos em fila.
	pascoa: {
		quantidade: 22,
		gap: 'gap-3',
		item: (i) => (
			<span
				className="relative h-[6px] w-[4.5px] shrink-0 opacity-90"
				style={{
					backgroundColor: OVOS_PASCOA[i % OVOS_PASCOA.length],
					borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
					boxShadow: 'inset 0 -1px 0 rgb(0 0 0 / 0.08)',
				}}
			/>
		),
	},

	// Varal de bandeirinhas triangulares.
	'festa-junina': {
		quantidade: 26,
		gap: 'gap-2',
		fio: true,
		alinhamento: 'items-start pt-[3px]',
		item: (i) => (
			<span
				className="relative h-[5px] w-[6px] shrink-0 opacity-85"
				style={{
					backgroundColor: BANDEIRAS_JUNINAS[i % BANDEIRAS_JUNINAS.length],
					clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
				}}
			/>
		),
	},

	independencia: null,
	'dia-do-cliente': null,
	'black-friday': null,
};
