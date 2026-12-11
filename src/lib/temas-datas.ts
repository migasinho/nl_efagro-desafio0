/**
 * Calendário de temas comemorativos do sistema.
 *
 * Cada tema liga sozinho na sua janela de datas (horário local do navegador)
 * e desliga no fim dela; fora das janelas o sistema fica com o visual normal.
 * As datas móveis (Carnaval, Páscoa, Black Friday) são calculadas por ano.
 *
 * `NEXT_PUBLIC_TEMA_DATA` força um tema (`natal`, `ano-novo`, ...) ou
 * desliga todos (`off`).
 */

export const TEMAS_DATA = [
	'black-friday',
	'natal',
	'ano-novo',
	'carnaval',
	'dia-da-mulher',
	'dia-do-consumidor',
	'pascoa',
	'festa-junina',
	'independencia',
	'dia-do-cliente',
] as const;

export type TemaData = (typeof TEMAS_DATA)[number];

export function isTemaData(valor: unknown): valor is TemaData {
	return (
		typeof valor === 'string' &&
		(TEMAS_DATA as readonly string[]).includes(valor)
	);
}

/** Data local à meia-noite (ignora hora). */
function dia(ano: number, mes: number, d: number): Date {
	return new Date(ano, mes - 1, d);
}

function somarDias(data: Date, dias: number): Date {
	return new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias);
}

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function domingoDePascoa(ano: number): Date {
	const a = ano % 19;
	const b = Math.floor(ano / 100);
	const c = ano % 100;
	const d = Math.floor(b / 4);
	const e = b % 4;
	const f = Math.floor((b + 8) / 25);
	const g = Math.floor((b - f + 1) / 3);
	const h = (19 * a + b - d - g + 15) % 30;
	const i = Math.floor(c / 4);
	const k = c % 4;
	const l = (32 + 2 * e + 2 * i - h - k) % 7;
	const m = Math.floor((a + 11 * h + 22 * l) / 451);
	const mes = Math.floor((h + l - 7 * m + 114) / 31);
	const diaMes = ((h + l - 7 * m + 114) % 31) + 1;
	return dia(ano, mes, diaMes);
}

/** Terça-feira de Carnaval (47 dias antes da Páscoa). */
export function tercaDeCarnaval(ano: number): Date {
	return somarDias(domingoDePascoa(ano), -47);
}

/** Black Friday: a sexta-feira seguinte à 4ª quinta-feira de novembro. */
export function blackFriday(ano: number): Date {
	const primeiro = dia(ano, 11, 1);
	const ateQuinta = (4 - primeiro.getDay() + 7) % 7;
	const quartaQuinta = somarDias(primeiro, ateQuinta + 21);
	return somarDias(quartaQuinta, 1);
}

type Janela = { tema: TemaData; inicio: Date; fim: Date };

/**
 * Janelas do ano, em ordem de prioridade (a primeira que bate vence).
 * `inicio` e `fim` são inclusivos.
 */
export function janelasDoAno(ano: number): Janela[] {
	const pascoa = domingoDePascoa(ano);
	const carnaval = tercaDeCarnaval(ano);
	const bf = blackFriday(ano);
	return [
		// Black Friday vem antes do Natal: na semana dela, ela tem prioridade.
		{ tema: 'black-friday', inicio: somarDias(bf, -6), fim: bf },
		{ tema: 'natal', inicio: dia(ano, 11, 15), fim: dia(ano, 12, 25) },
		{ tema: 'ano-novo', inicio: dia(ano, 12, 26), fim: dia(ano, 12, 31) },
		{ tema: 'ano-novo', inicio: dia(ano, 1, 1), fim: dia(ano, 1, 5) },
		// Sábado de Carnaval menos uma semana até a Quarta-feira de Cinzas.
		{
			tema: 'carnaval',
			inicio: somarDias(carnaval, -6),
			fim: somarDias(carnaval, 1),
		},
		{ tema: 'dia-da-mulher', inicio: dia(ano, 3, 6), fim: dia(ano, 3, 8) },
		{
			tema: 'dia-do-consumidor',
			inicio: dia(ano, 3, 10),
			fim: dia(ano, 3, 15),
		},
		{ tema: 'pascoa', inicio: somarDias(pascoa, -6), fim: pascoa },
		{ tema: 'festa-junina', inicio: dia(ano, 6, 13), fim: dia(ano, 6, 30) },
		{ tema: 'independencia', inicio: dia(ano, 9, 1), fim: dia(ano, 9, 7) },
		{ tema: 'dia-do-cliente', inicio: dia(ano, 9, 10), fim: dia(ano, 9, 15) },
	];
}

/** Tema que vale na data (horário local), ou `null` fora das janelas. */
export function temaDaData(data: Date = new Date()): TemaData | null {
	const override = process.env.NEXT_PUBLIC_TEMA_DATA?.trim().toLowerCase();
	if (override === 'off') return null;
	if (isTemaData(override)) return override;

	const hoje = dia(data.getFullYear(), data.getMonth() + 1, data.getDate());
	for (const j of janelasDoAno(hoje.getFullYear())) {
		if (hoje >= j.inicio && hoje <= j.fim) return j.tema;
	}
	return null;
}
