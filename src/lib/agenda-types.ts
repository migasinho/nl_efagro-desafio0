// Tipos compartilhados da Agenda Semanal (pessoal por usuário).

export type PrioridadeTarefa = 'ALTA' | 'MEDIA' | 'BAIXA';
export type StatusTarefa = 'A_FAZER' | 'EM_ANDAMENTO' | 'CONCLUIDO';

export interface TagAgenda {
	id: string;
	companyId: string;
	userId: string;
	nome: string;
	cor: string;
	createdAt: string;
	updatedAt: string;
}

export interface TarefaAgenda {
	id: string;
	companyId: string;
	userId: string;
	title: string;
	cor: string;
	date: string; // ISO
	startTime: string; // "HH:mm"
	endTime: string | null;
	prioridade: PrioridadeTarefa;
	status: StatusTarefa;
	completed: boolean;
	ordem: number;
	createdAt: string;
	updatedAt: string;
	tags: { tag: TagAgenda }[];
}

// Grade semanal fixa: 7h às 19h (13 slots horários).
export const HORA_INICIO = 7;
export const HORA_FIM = 19;
export const TOTAL_HORAS = HORA_FIM - HORA_INICIO; // 12 horas -> 13 marcadores
export const PX_POR_HORA = 56;

export const HORARIOS_GRID: string[] = Array.from(
	{ length: HORA_FIM - HORA_INICIO + 1 },
	(_, i) => `${String(HORA_INICIO + i).padStart(2, '0')}:00`,
);

export const CORES_PRESET = [
	'#3b82f6',
	'#ef4444',
	'#f59e0b',
	'#10b981',
	'#8b5cf6',
	'#ec4899',
	'#6366f1',
	'#14b8a6',
	'#f97316',
	'#0ea5e9',
] as const;

export const COR_PRIORIDADE: Record<PrioridadeTarefa, string> = {
	ALTA: '#ef4444',
	MEDIA: '#f59e0b',
	BAIXA: '#10b981',
};

export const COR_STATUS: Record<StatusTarefa, string> = {
	A_FAZER: '#6b7280',
	EM_ANDAMENTO: '#3b82f6',
	CONCLUIDO: '#22c55e',
};

export const LABEL_PRIORIDADE: Record<PrioridadeTarefa, string> = {
	ALTA: 'Alta',
	MEDIA: 'Média',
	BAIXA: 'Baixa',
};

export const LABEL_STATUS: Record<StatusTarefa, string> = {
	A_FAZER: 'A fazer',
	EM_ANDAMENTO: 'Em andamento',
	CONCLUIDO: 'Concluído',
};

export const TODAS_PRIORIDADES: PrioridadeTarefa[] = ['ALTA', 'MEDIA', 'BAIXA'];
export const TODOS_STATUS: StatusTarefa[] = [
	'A_FAZER',
	'EM_ANDAMENTO',
	'CONCLUIDO',
];

// Converte "HH:mm" em minutos desde meia-noite.
export function paraMinutos(hhmm: string): number {
	const [h, m] = hhmm.split(':').map(Number);
	return h * 60 + (m || 0);
}

// Top em px do card dentro da coluna de dia.
export function topPx(startTime: string): number {
	return ((paraMinutos(startTime) - HORA_INICIO * 60) / 60) * PX_POR_HORA;
}

// Altura em px do card (default 1h quando endTime ausente).
export function alturaPx(startTime: string, endTime: string | null): number {
	const fim = endTime ? paraMinutos(endTime) : paraMinutos(startTime) + 60;
	const dur = Math.max(fim - paraMinutos(startTime), 15);
	return Math.max((dur / 60) * PX_POR_HORA, 24);
}
