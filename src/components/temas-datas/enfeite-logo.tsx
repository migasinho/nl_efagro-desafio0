'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useTemaData } from '@/hooks/use-tema-data';
import type { TemaData } from '@/lib/temas-datas';
import { cn } from '@/lib/utils';

/**
 * Acessório do tema por cima da logo.
 *
 * Encaixe: coloque `<EnfeiteLogo />` dentro do wrapper `relative` que envolve
 * só a logo (o wrapper fica do tamanho da imagem). O enfeite ocupa uma caixa
 * `absolute inset-0` do tamanho da logo e cada desenho se posiciona em % dela,
 * então serve para logo de 20px, 32px ou 120px sem ajuste. Se a imagem tiver
 * margem transparente, encolha a caixa via `className` (ex.: `inset-[20%]`).
 * Não muda o tamanho da logo, não recebe clique e some fora da época.
 */
/**
 * Caixa para logo larga (a do NL Agro é ~1,5:1 e só tem ~8px livres acima na
 * top bar): um quadrado de 70% da altura sobre o emblema, para o acessório não
 * crescer com a largura nem ser cortado no topo da tela.
 */
export const ENFEITE_LOGO_LARGA =
	'inset-y-[15%] left-[18%] right-auto aspect-square';

export function EnfeiteLogo({
	tema: temaForcado,
	className,
}: {
	/** Força um tema (ou `null` = nenhum). Sem isso, segue a data/override. */
	tema?: TemaData | null;
	className?: string;
}) {
	const temaAtual = useTemaData();
	const tema = temaForcado === undefined ? temaAtual : temaForcado;
	const enfeite = tema ? ENFEITES[tema] : null;
	if (!enfeite) return null;

	return (
		<span
			aria-hidden="true"
			data-tema-enfeite={tema}
			className={cn('pointer-events-none absolute inset-0 z-20', className)}
		>
			<svg
				viewBox={enfeite.viewBox}
				aria-hidden="true"
				focusable="false"
				className={cn(
					'absolute block h-auto overflow-visible drop-shadow-sm',
					enfeite.classe,
				)}
				style={enfeite.posicao}
			>
				{enfeite.desenho}
			</svg>
		</span>
	);
}

type Enfeite = {
	viewBox: string;
	/** Posição/tamanho em % da logo (left/top/right/bottom/width). */
	posicao: CSSProperties;
	classe?: string;
	desenho: ReactNode;
};

const OURO = '#D4A017';
const OURO_ESCURO = '#A87C0C';
const PRATA = '#E2E8F0';
const PRATA_BORDA = '#94A3B8';

/** Pontos de um polígono estrelado (raios alternados) em volta de (cx, cy). */
function estrela(
	cx: number,
	cy: number,
	pontas: number,
	raioFora: number,
	raioDentro: number,
): string {
	const pts: string[] = [];
	for (let i = 0; i < pontas * 2; i++) {
		const r = i % 2 === 0 ? raioFora : raioDentro;
		const a = (Math.PI * i) / pontas - Math.PI / 2;
		pts.push(
			`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`,
		);
	}
	return pts.join(' ');
}

const ENFEITES: Record<TemaData, Enfeite | null> = {
	// Gorrinho de Papai Noel, inclinado no canto de cima à esquerda.
	natal: {
		viewBox: '0 0 64 56',
		posicao: { left: '-25%', top: '-30%', width: '62%' },
		classe: '-rotate-[18deg]',
		desenho: (
			<>
				<path
					d="M8 44 C10 28 22 12 38 10 C48 9 55 14 53 25 C47 21 42 25 44 32 C46 38 50 42 55 44 Z"
					fill="#C8102E"
				/>
				<path
					d="M38 10 C48 9 55 14 53 25 C47 21 42 25 44 32 C46 38 50 42 55 44 L40 44 C37 33 35 21 38 10 Z"
					fill="#9E0B22"
				/>
				<rect
					x="4"
					y="39"
					width="55"
					height="13"
					rx="6.5"
					fill="#FFFFFF"
					stroke="#E5E7EB"
					strokeWidth="1.5"
				/>
				<circle
					cx="53"
					cy="26"
					r="6.5"
					fill="#FFFFFF"
					stroke="#E5E7EB"
					strokeWidth="1.5"
				/>
			</>
		),
	},

	// Chapeuzinho de festa cônico dourado com listras prateadas e pompom.
	'ano-novo': {
		viewBox: '0 0 40 52',
		posicao: { left: '-16%', top: '-40%', width: '38%' },
		classe: '-rotate-[22deg]',
		desenho: (
			<>
				<path d="M20 9 L34 46 Q20 50 6 46 Z" fill={OURO} />
				<path d="M20 9 L34 46 Q28 48.5 22 49 Z" fill={OURO_ESCURO} />
				<path d="M15.6 20.6 L24.4 20.6 L25.9 24.6 L14.1 24.6 Z" fill={PRATA} />
				<path d="M11 32.8 L29 32.8 L30.6 37 L9.4 37 Z" fill={PRATA} />
				<path
					d="M5 45.5 Q20 50.5 35 45.5 L35 48 Q20 53 5 48 Z"
					fill={PRATA}
					stroke={PRATA_BORDA}
					strokeWidth="0.8"
				/>
				<circle
					cx="20"
					cy="7"
					r="5.5"
					fill={PRATA}
					stroke={PRATA_BORDA}
					strokeWidth="1"
				/>
				<circle cx="18.4" cy="5.4" r="1.6" fill="#FFFFFF" />
			</>
		),
	},

	// Máscara de baile (colombina) roxa com contorno dourado e pena, no canto
	// de baixo à esquerda (o da direita fica colado no nome do sistema).
	carnaval: {
		viewBox: '0 0 48 30',
		posicao: { left: '-26%', bottom: '-18%', width: '64%' },
		classe: 'rotate-[10deg]',
		desenho: (
			<>
				{/* Pena */}
				<path d="M41 10 C42 4 45 1 48 0 C47 4 45 8 41 11 Z" fill="#EC4899" />
				<path
					d="M41 11 C40.5 6 41.5 2 44 0 C44 4 43.5 8 41 11 Z"
					fill="#FACC15"
				/>
				{/* Máscara com olhos vazados (evenodd) */}
				<path
					fillRule="evenodd"
					d="M2 12 C8 9 15 11 24 15.5 C33 11 40 9 46 12 C46 20 40 27 32 27 C28 27 26 24 24 22 C22 24 20 27 16 27 C8 27 2 20 2 12 Z M8.5 17.5 C10 14.5 16 14 19 17.5 C16 20.5 11 20.5 8.5 17.5 Z M29 17.5 C32 14 38 14.5 39.5 17.5 C37 20.5 32 20.5 29 17.5 Z"
					fill="#7C3AED"
					stroke={OURO}
					strokeWidth="1.4"
					strokeLinejoin="round"
				/>
				<circle cx="24" cy="19.5" r="1.4" fill={OURO} />
			</>
		),
	},

	// Florzinha de 5 pétalas lilás com miolo dourado.
	'dia-da-mulher': {
		viewBox: '0 0 24 24',
		posicao: { left: '-22%', top: '-22%', width: '50%' },
		classe: 'rotate-[14deg]',
		desenho: (
			<>
				{[0, 72, 144, 216, 288].map((graus) => (
					<ellipse
						key={graus}
						cx="12"
						cy="6.6"
						rx="3.9"
						ry="5.2"
						fill="#C084FC"
						stroke="#9333EA"
						strokeWidth="0.6"
						transform={`rotate(${graus} 12 12)`}
					/>
				))}
				<circle
					cx="12"
					cy="12"
					r="3.3"
					fill="#EAB308"
					stroke="#B45309"
					strokeWidth="0.6"
				/>
				<circle cx="11" cy="11" r="1" fill="#FDE68A" />
			</>
		),
	},

	// Selinho redondo com estrela, na cor primária do sistema.
	'dia-do-consumidor': {
		viewBox: '0 0 24 24',
		posicao: { left: '-22%', bottom: '-22%', width: '50%' },
		classe: '-rotate-[8deg]',
		desenho: (
			<>
				<polygon
					points={estrela(12, 12, 12, 11.5, 9.6)}
					style={{ fill: 'var(--primary, #6D28D9)' }}
					stroke="#FFFFFF"
					strokeWidth="1.2"
					strokeLinejoin="round"
				/>
				<circle
					cx="12"
					cy="12"
					r="7.4"
					fill="none"
					stroke="#FFFFFF"
					strokeOpacity="0.55"
					strokeWidth="0.7"
				/>
				<polygon points={estrela(12, 12.4, 5, 5, 2.1)} fill="#FFFFFF" />
			</>
		),
	},

	// Orelhinhas de coelho saindo de trás da logo (base reta na borda de cima).
	pascoa: {
		viewBox: '0 0 32 24',
		posicao: { left: '24%', bottom: '97%', width: '52%' },
		desenho: (
			<>
				<g transform="rotate(-12 10 24)">
					<path
						d="M5 24 C3.5 15 4.5 3 10 1.5 C15.5 3 16.5 15 15 24 Z"
						fill="#FFFFFF"
						stroke="#D4D4D8"
						strokeWidth="1"
					/>
					<path d="M8 24 C7 16 8 7 10 5 C12 7 13 16 12 24 Z" fill="#F9A8D4" />
				</g>
				<g transform="rotate(14 22 24)">
					<path
						d="M17 24 C15.5 15 16.5 3 22 1.5 C27.5 3 28.5 15 27 24 Z"
						fill="#FFFFFF"
						stroke="#D4D4D8"
						strokeWidth="1"
					/>
					<path
						d="M20 24 C19 16 20 7 22 5 C24 7 25 16 24 24 Z"
						fill="#F9A8D4"
					/>
				</g>
			</>
		),
	},

	// Chapéu de palha com remendo, inclinado.
	'festa-junina': {
		viewBox: '0 0 60 34',
		posicao: { left: '-30%', top: '-40%', width: '72%' },
		classe: '-rotate-[16deg]',
		desenho: (
			<>
				<ellipse
					cx="30"
					cy="26"
					rx="28"
					ry="6.5"
					fill="#E9C46A"
					stroke="#B7892B"
					strokeWidth="1"
				/>
				<path
					d="M8 26.5 Q30 31 52 26.5"
					fill="none"
					stroke="#C9A227"
					strokeWidth="0.8"
				/>
				<path
					d="M16 26 C16 12 20 5 30 5 C40 5 44 12 44 26 Z"
					fill="#F4D58D"
					stroke="#B7892B"
					strokeWidth="1"
				/>
				<path
					d="M16.4 20 Q30 23 43.6 20 L43.9 24.2 Q30 27.5 16.1 24.2 Z"
					fill="#DC2626"
				/>
				<path d="M21 13 L39 13" stroke="#D9B45A" strokeWidth="0.8" />
				{/* Remendo costurado */}
				<rect
					x="31.5"
					y="8"
					width="6.5"
					height="6"
					rx="0.6"
					fill="#2563EB"
					transform="rotate(12 34.7 11)"
				/>
				<rect
					x="32.5"
					y="9"
					width="4.5"
					height="4"
					fill="none"
					stroke="#FFFFFF"
					strokeWidth="0.6"
					strokeDasharray="1 0.8"
					transform="rotate(12 34.7 11)"
				/>
			</>
		),
	},

	independencia: null,

	// Estrelinha dourada pequena.
	'dia-do-cliente': {
		viewBox: '0 0 24 24',
		posicao: { left: '-20%', top: '-22%', width: '44%' },
		classe: '-rotate-[12deg]',
		desenho: (
			<>
				<polygon
					points={estrela(12, 12.8, 5, 11, 4.8)}
					fill="#F5B301"
					stroke="#B45309"
					strokeWidth="1"
					strokeLinejoin="round"
				/>
				<polygon points={estrela(10.5, 10.5, 5, 3, 1.3)} fill="#FDE68A" />
			</>
		),
	},

	// Etiqueta preta com "%" dourado, pendurada no canto de baixo à direita.
	'black-friday': {
		viewBox: '0 0 24 38',
		posicao: { right: '-14%', top: '58%', width: '38%' },
		classe:
			'origin-top rotate-[8deg] motion-safe:animate-[tema-balanca_4s_ease-in-out_infinite]',
		desenho: (
			<>
				<path
					d="M12 0 C11 4 13 7 12 11"
					fill="none"
					stroke="#A1A1AA"
					strokeWidth="1.2"
				/>
				<path
					d="M4 16 L12 9 L20 16 L20 35 Q20 37 18 37 L6 37 Q4 37 4 35 Z"
					fill="#0A0A0A"
					stroke={OURO}
					strokeWidth="1"
					strokeLinejoin="round"
				/>
				<circle cx="12" cy="14.5" r="1.6" fill={OURO} />
				<circle
					cx="8.6"
					cy="21.5"
					r="2.1"
					fill="none"
					stroke={OURO}
					strokeWidth="1.5"
				/>
				<circle
					cx="15.4"
					cy="30"
					r="2.1"
					fill="none"
					stroke={OURO}
					strokeWidth="1.5"
				/>
				<path
					d="M16 20 L8 31.5"
					stroke={OURO}
					strokeWidth="1.6"
					strokeLinecap="round"
				/>
			</>
		),
	},
};
