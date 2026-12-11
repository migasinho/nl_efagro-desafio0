import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/**
 * Formata valor monetário em BRL (padrão brasileiro).
 * @param value - Valor numérico
 * @param options.compact - Se true e valor >= 1M, usa notação compacta (ex: R$ 245,4 mil)
 */
export function formatCurrency(
	value: number,
	options?: { compact?: boolean },
): string {
	if (options?.compact && Math.abs(value) >= 1_000_000) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL',
			notation: 'compact',
			maximumFractionDigits: 1,
		}).format(value);
	}
	return new Intl.NumberFormat('pt-BR', {
		style: 'currency',
		currency: 'BRL',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format(value);
}

/**
 * Obtém a data e hora atual no timezone de São Paulo (America/Sao_Paulo)
 * @returns Date representando o horário atual em São Paulo
 */
export function getSaoPauloTime(): Date {
	const now = new Date();
	// Usar Intl.DateTimeFormat para obter o horário de São Paulo
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Sao_Paulo',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hour12: false,
	});

	const parts = formatter.formatToParts(now);
	const year = parseInt(parts.find((p) => p.type === 'year')?.value || '0', 10);
	const month =
		parseInt(parts.find((p) => p.type === 'month')?.value || '0', 10) - 1; // month é 0-indexed
	const day = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);
	const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
	const minute = parseInt(
		parts.find((p) => p.type === 'minute')?.value || '0',
		10,
	);
	const second = parseInt(
		parts.find((p) => p.type === 'second')?.value || '0',
		10,
	);

	return new Date(year, month, day, hour, minute, second);
}

/**
 * Obtém as horas e minutos atuais no timezone de São Paulo
 * @returns Objeto com { hours: number, minutes: number }
 */
export function getSaoPauloHoursMinutes(): { hours: number; minutes: number } {
	const now = new Date();
	// Usar Intl.DateTimeFormat para obter diretamente horas e minutos de São Paulo
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Sao_Paulo',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	});

	const parts = formatter.formatToParts(now);
	const hours = parseInt(
		parts.find((p) => p.type === 'hour')?.value || '0',
		10,
	);
	const minutes = parseInt(
		parts.find((p) => p.type === 'minute')?.value || '0',
		10,
	);

	return { hours, minutes };
}

/**
 * Cria uma data com horário específico no timezone de São Paulo
 * Esta função cria uma data que representa o horário especificado em São Paulo,
 * convertendo corretamente para UTC para salvar no banco de dados
 * @param hours - Horas (0-23) no horário de São Paulo
 * @param minutes - Minutos (0-59) no horário de São Paulo
 * @param daysOffset - Offset de dias (0 = hoje, 1 = amanhã, -1 = ontem)
 * @returns Date em UTC que representa o horário especificado em São Paulo
 */
export function createSaoPauloDate(
	hours: number,
	minutes: number,
	daysOffset: number = 0,
): Date {
	// Obter a data atual em São Paulo
	const now = new Date();
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Sao_Paulo',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour12: false,
	});

	const parts = formatter.formatToParts(now);
	const year = parseInt(parts.find((p) => p.type === 'year')?.value || '0', 10);
	const month =
		parseInt(parts.find((p) => p.type === 'month')?.value || '0', 10) - 1;
	const day = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);

	// Criar string ISO para o horário em São Paulo (UTC-3)
	// Brasil não tem mais horário de verão desde 2019, então sempre UTC-3
	const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day + daysOffset).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00-03:00`;

	// Criar a data (será convertida automaticamente para UTC)
	return new Date(dateStr);
}

/**
 * Obtém as classes CSS para o badge de lead_step baseado no conteúdo
 * @param step - A etapa da lead (ex: "Atendimento Inicial", "Venda", etc.)
 * @returns String com as classes CSS do Tailwind para o badge
 */
/** Timezone usada nos relatórios (filtros e agrupamentos por data). */
export const TIMEZONE_RELATORIOS = 'America/Sao_Paulo';

export interface DateParts {
	year: number;
	month: number;
	day: number;
}

/**
 * Retorna ano, mês e dia de uma data no timezone indicado.
 * month é 0-based (0 = janeiro) para uso em new Date().
 */
export function getDatePartsInTimezone(
	dateOrIso: Date | string,
	timeZone: string,
): DateParts {
	const date = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
	if (Number.isNaN(date.getTime())) {
		return { year: 0, month: 0, day: 0 };
	}
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	});
	const parts = formatter.formatToParts(date);
	const year = parseInt(parts.find((p) => p.type === 'year')?.value || '0', 10);
	const month =
		parseInt(parts.find((p) => p.type === 'month')?.value || '0', 10) - 1;
	const day = parseInt(parts.find((p) => p.type === 'day')?.value || '0', 10);
	return { year, month, day };
}

/**
 * Retorna o instante (Date) que representa 00:00:00.000 naquele dia no timezone.
 */
export function getStartOfDayInTimezone(
	year: number,
	month: number,
	day: number,
	timeZone: string,
): Date {
	const offset = getTimezoneOffsetString(
		timeZone,
		new Date(Date.UTC(year, month, day, 12, 0, 0)),
	);
	const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00.000${offset}`;
	return new Date(dateStr);
}

/**
 * Retorna o instante (Date) que representa 23:59:59.999 naquele dia no timezone.
 */
export function getEndOfDayInTimezone(
	year: number,
	month: number,
	day: number,
	timeZone: string,
): Date {
	const offset = getTimezoneOffsetString(
		timeZone,
		new Date(Date.UTC(year, month, day, 12, 0, 0)),
	);
	const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T23:59:59.999${offset}`;
	return new Date(dateStr);
}

function getTimezoneOffsetString(timeZone: string, date: Date): string {
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone,
		timeZoneName: 'longOffset',
	});
	const str = formatter.format(date);
	// longOffset pode retornar "GMT-3", "GMT-03:00" ou "UTC−03:00" (unicode minus)
	const match = str.match(/(?:GMT|UTC)([+\u2212-])(\d{1,2})(?::(\d{2}))?/);
	if (match) {
		const sign = match[1] === '\u2212' ? '-' : match[1];
		const hours = parseInt(match[2], 10);
		const minutes = parseInt(match[3] || '0', 10);
		const totalMins = hours * 60 + minutes;
		const h = Math.floor(Math.abs(totalMins) / 60);
		const m = Math.abs(totalMins) % 60;
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${sign}${pad(h)}:${pad(m)}`;
	}
	return '-03:00';
}

/**
 * Atalho: retorna as partes da data de "hoje" no timezone indicado.
 */
export function getTodayPartsInTimezone(timeZone: string): DateParts {
	return getDatePartsInTimezone(new Date(), timeZone);
}

/** Chave numérica para comparar dias civis (month 0-based como DateParts). */
function datePartsSortKey(p: DateParts): number {
	return p.year * 10000 + (p.month + 1) * 100 + p.day;
}

/**
 * Verifica se dois instantes caem no mesmo dia civil no timezone (ex.: data de entrega de negócio).
 */
export function isSameCalendarDayInTimezone(
	a: Date | string,
	b: Date | string,
	timeZone: string,
): boolean {
	const pa = getDatePartsInTimezone(a, timeZone);
	const pb = getDatePartsInTimezone(b, timeZone);
	if (pa.year === 0 || pb.year === 0) return false;
	return pa.year === pb.year && pa.month === pb.month && pa.day === pb.day;
}

/**
 * Verifica se `dataInstant` (ISO/Date do banco) cai no intervalo inclusivo de dias civis
 * definido pelas datas do calendário `rangeFrom` / `rangeTo` no mesmo timezone.
 * Evita bugs de filtro 25 vs 26 ao comparar UTC com setHours local.
 */
export function isDateOnlyInRangeInTimezone(
	dataInstant: Date | string | null | undefined,
	rangeFrom: Date | undefined,
	rangeTo: Date | undefined,
	timeZone: string = TIMEZONE_RELATORIOS,
): boolean {
	if (dataInstant === null || dataInstant === undefined) return false;
	if (rangeFrom === undefined) return false;
	const value = getDatePartsInTimezone(
		dataInstant instanceof Date ? dataInstant : String(dataInstant),
		timeZone,
	);
	if (value.year === 0) return false;
	const start = getDatePartsInTimezone(rangeFrom, timeZone);
	const end = getDatePartsInTimezone(rangeTo ?? rangeFrom, timeZone);
	if (start.year === 0 || end.year === 0) return false;
	const vk = datePartsSortKey(value);
	const sk = datePartsSortKey(start);
	const ek = datePartsSortKey(end);
	return vk >= sk && vk <= ek;
}

const WEEKDAY_SHORT_TO_NUMBER: Record<string, number> = {
	Sun: 0,
	Mon: 1,
	Tue: 2,
	Wed: 3,
	Thu: 4,
	Fri: 5,
	Sat: 6,
};

/**
 * Retorna o dia da semana (0 = domingo, 6 = sábado) no timezone indicado.
 */
export function getWeekdayInTimezone(date: Date, timeZone: string): number {
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone,
		weekday: 'short',
	});
	const short = formatter.format(date);
	return WEEKDAY_SHORT_TO_NUMBER[short] ?? 0;
}

/** Normaliza nome de cor (remove acentos, espaços extras, lowercase). */
export function normalizarCor(cor: string): string {
	if (!cor) return '';
	return cor
		.toLowerCase()
		.trim()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Retorna cor em hexadecimal a partir do nome da cor (igual gestao-vendas). */
export function getCorHex(cor: string): string {
	if (!cor) return '#9ca3af';
	const corNormalizada = normalizarCor(cor);
	const cores: Record<string, string> = {
		preto: '#000000',
		preta: '#000000',
		pretobrilhante: '#1a1a1a',
		pretamatte: '#0a0a0a',
		pretofosco: '#2a2a2a',
		branco: '#ffffff',
		branca: '#ffffff',
		brancofosco: '#f5f5f5',
		brancopuro: '#ffffff',
		brancooff: '#fafafa',
		brancoivory: '#fffff0',
		offwhite: '#fafafa',
		vermelho: '#dc2626',
		vermelha: '#dc2626',
		vermelhoescuro: '#991b1b',
		vermelhoclaro: '#f87171',
		vermelhoburgundy: '#800020',
		vermelhocereja: '#dc143c',
		vermelhocoral: '#ff6b6b',
		azul: '#2563eb',
		azulmarinho: '#1e3a5f',
		azulclaro: '#60a5fa',
		azulroyal: '#2563eb',
		azulescuro: '#1e40af',
		azulceleste: '#0ea5e9',
		azulturquesa: '#06b6d4',
		azulpetroleo: '#0f766e',
		verde: '#16a34a',
		verdeescuro: '#166534',
		verdeclaro: '#4ade80',
		verdemilitar: '#4b5320',
		verdeagua: '#10b981',
		verdeesmeralda: '#059669',
		verdeoliva: '#65a30d',
		amarelo: '#eab308',
		amarela: '#eab308',
		laranja: '#f97316',
		roxo: '#9333ea',
		roxa: '#9333ea',
		rosa: '#ec4899',
		rosaclaro: '#fce7f3',
		rosapink: '#ec4899',
		rosachoque: '#ff1493',
		rosasalmao: '#ff91a4',
		rosapele: '#ffb6c1',
		marrom: '#92400e',
		cinza: '#6b7280',
		cinzaescuro: '#374151',
		cinzaclaro: '#d1d5db',
		cinzamedio: '#9ca3af',
		cinzagrafite: '#1f2937',
		cinzachumbo: '#4b5563',
		cinzaperola: '#e5e7eb',
		bege: '#d4c4a8',
		dourado: '#d4af37',
		dourada: '#d4af37',
		ouro: '#ffd700',
		prata: '#c0c0c0',
		prateado: '#c0c0c0',
		prateada: '#c0c0c0',
		bronze: '#cd7f32',
		vinho: '#722f37',
		bordo: '#800020',
		lilas: '#c8a2c8',
		turquesa: '#14b8a6',
		coral: '#ff7f50',
		salmao: '#fa8072',
		nude: '#e3bc9a',
		caramelo: '#c68e17',
		champagne: '#f7e7ce',
		grafite: '#1f2937',
		chumbo: '#36454f',
		terracota: '#e2725b',
		mostarda: '#fbbf24',
		creme: '#fffdd0',
		tiffany: '#0d9488',
		inox: '#c0c0c0',
		metalico: '#c0c0c0',
		metalica: '#c0c0c0',
		natural: '#e8d4b8',
		cobre: '#b87333',
		latao: '#b5a642',
		transparente: '#ffffff',
		cristal: '#ffffff',
		vidro: '#ffffff',
	};
	const corSemEspacos = corNormalizada.replace(/\s+/g, '');
	if (cores[corSemEspacos]) return cores[corSemEspacos];
	if (cores[corNormalizada]) return cores[corNormalizada];
	const palavrasChave: Record<string, string> = {
		preta: '#000000',
		preto: '#000000',
		branca: '#ffffff',
		branco: '#ffffff',
		vermelha: '#dc2626',
		vermelho: '#dc2626',
		azul: '#2563eb',
		verde: '#16a34a',
		amarela: '#eab308',
		amarelo: '#eab308',
		laranja: '#f97316',
		roxa: '#9333ea',
		roxo: '#9333ea',
		rosa: '#ec4899',
		marrom: '#92400e',
		cinza: '#6b7280',
		bege: '#d4c4a8',
		dourada: '#d4af37',
		dourado: '#d4af37',
		prata: '#c0c0c0',
		prateada: '#c0c0c0',
		prateado: '#c0c0c0',
		bronze: '#cd7f32',
		vinho: '#722f37',
		bordo: '#800020',
		tiffany: '#0d9488',
		inox: '#c0c0c0',
		grafite: '#1f2937',
		chumbo: '#36454f',
		coral: '#ff7f50',
		salmao: '#fa8072',
		nude: '#e3bc9a',
		caramelo: '#c68e17',
		champagne: '#f7e7ce',
		mostarda: '#fbbf24',
		creme: '#fffdd0',
		terracota: '#e2725b',
		turquesa: '#14b8a6',
		lilas: '#c8a2c8',
		natural: '#e8d4b8',
		ouro: '#ffd700',
		cobre: '#b87333',
		metalica: '#c0c0c0',
		metalico: '#c0c0c0',
	};
	for (const [palavra, hex] of Object.entries(palavrasChave)) {
		if (corNormalizada.includes(palavra)) return hex;
	}
	const primeiraPalavra = corNormalizada.split(' ')[0];
	if (cores[primeiraPalavra]) return cores[primeiraPalavra];
	return '#9ca3af';
}

export function getLeadStepColor(step: string | null | undefined): string {
	if (!step)
		return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';

	const stepLower = step.toLowerCase().trim();

	// Atendimento Informativo (verificar antes de "Atendimento Inicial")
	if (stepLower.includes('atendimento') && stepLower.includes('informativo')) {
		return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300';
	}

	// Atendimento Inicial
	if (stepLower.includes('atendimento') && stepLower.includes('inicial')) {
		return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
	}

	// Venda
	if (stepLower.includes('venda')) {
		return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
	}

	// Fallback para outras etapas que possam aparecer
	return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
}
