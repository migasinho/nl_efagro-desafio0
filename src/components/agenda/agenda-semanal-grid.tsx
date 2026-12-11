'use client';

import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Check, Flag, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { DropTarget } from '@/hooks/use-agenda-drag';
import {
	COR_PRIORIDADE,
	COR_STATUS,
	LABEL_PRIORIDADE,
	LABEL_STATUS,
	type TarefaAgenda,
} from '@/lib/agenda-types';
import { cn } from '@/lib/utils';

interface AgendaSemanalGridProps {
	tarefas: TarefaAgenda[];
	weekDates: Date[];
	draggedTarefa: TarefaAgenda | null;
	hoveredTarget: DropTarget | null;
	getCardDragProps: (
		tarefa: TarefaAgenda,
		extra?: { onClick?: (e: React.MouseEvent) => void },
	) => {
		onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
		onClick: (e: React.MouseEvent) => void;
	};
	onSlotClick: (dateIso: string, time: string) => void;
	onCardClick: (tarefa: TarefaAgenda) => void;
	onToggleComplete: (tarefa: TarefaAgenda) => void;
	onCyclePriority: (tarefa: TarefaAgenda) => void;
	onCycleStatus: (tarefa: TarefaAgenda) => void;
	onDelete: (tarefa: TarefaAgenda) => void;
}

// Horário padrão ao criar via o "+" do dia.
const HORARIO_PADRAO = '08:00';

function toIsoDay(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

// Ordena por `ordem` (reordenação manual via drag) e desempata por horário.
function porOrdem(a: TarefaAgenda, b: TarefaAgenda) {
	return a.ordem - b.ordem || a.startTime.localeCompare(b.startTime);
}

export function AgendaSemanalGrid({
	tarefas,
	weekDates,
	draggedTarefa,
	hoveredTarget,
	getCardDragProps,
	onSlotClick,
	onCardClick,
	onToggleComplete,
	onCyclePriority,
	onCycleStatus,
	onDelete,
}: AgendaSemanalGridProps) {
	const hoje = new Date();

	const porDia = React.useMemo(() => {
		const map = new Map<string, TarefaAgenda[]>();
		for (const t of tarefas) {
			// Dia-calendário direto do ISO (slice 0..10), sem converter para Date
			// local (evita deslocar o dia em fusos atrás de UTC).
			const key = String(t.date).slice(0, 10);
			const list = map.get(key) ?? [];
			list.push(t);
			map.set(key, list);
		}
		for (const list of map.values()) list.sort(porOrdem);
		return map;
	}, [tarefas]);

	const arrastando = draggedTarefa !== null;

	return (
		<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
			{weekDates.map((date) => {
				const iso = toIsoDay(date);
				const ehHoje = isSameDay(date, hoje);
				const doDia = porDia.get(iso) ?? [];
				const ehFimDeSemana = date.getDay() === 0 || date.getDay() === 6;
				const ehAlvo = arrastando && hoveredTarget?.dayIso === iso;

				return (
					<div
						key={iso}
						data-drop-day={iso}
						className={cn(
							'flex min-h-32 flex-col gap-2 rounded-xl border p-2 transition-colors',
							ehHoje
								? 'border-primary/40 bg-primary/5'
								: ehFimDeSemana
									? 'bg-muted/30'
									: 'bg-muted/20',
							ehAlvo && 'ring-2 ring-primary/40 ring-inset',
						)}
					>
						{/* Cabeçalho do dia */}
						<div className="flex items-center justify-between px-0.5">
							<div className="leading-tight">
								<p
									className={cn(
										'text-xs font-semibold capitalize',
										ehHoje ? 'text-primary' : 'text-muted-foreground',
									)}
								>
									{format(date, 'EEE', { locale: ptBR })}
								</p>
								<p
									className={cn(
										'text-sm font-semibold',
										ehHoje && 'text-primary',
									)}
								>
									{format(date, 'd')}
								</p>
							</div>
							<Button
								size="icon"
								variant="ghost"
								className="size-6 text-muted-foreground"
								aria-label={`Nova tarefa em ${iso}`}
								onClick={() => onSlotClick(iso, HORARIO_PADRAO)}
							>
								<Plus className="size-4" />
							</Button>
						</div>

						{/* Lista de tarefas do dia */}
						<div className="flex flex-col gap-1.5">
							{doDia.length === 0 ? (
								<>
									{arrastando && ehAlvo && !hoveredTarget?.beforeId && (
										<MarcadorInsercao />
									)}
									{!arrastando && (
										<p className="px-0.5 py-2 text-[11px] text-muted-foreground/60">
											Sem tarefas
										</p>
									)}
								</>
							) : (
								doDia.map((tarefa) => (
									<React.Fragment key={tarefa.id}>
										{arrastando &&
											ehAlvo &&
											hoveredTarget?.beforeId === tarefa.id && (
												<MarcadorInsercao />
											)}
										<ChipTarefa
											tarefa={tarefa}
											iso={iso}
											arrastada={draggedTarefa?.id === tarefa.id}
											getCardDragProps={getCardDragProps}
											onCardClick={onCardClick}
											onToggleComplete={onToggleComplete}
											onCyclePriority={onCyclePriority}
											onCycleStatus={onCycleStatus}
											onDelete={onDelete}
										/>
									</React.Fragment>
								))
							)}
							{/* Inserir ao final do dia alvo. */}
							{arrastando &&
								ehAlvo &&
								!hoveredTarget?.beforeId &&
								doDia.length > 0 && <MarcadorInsercao />}
						</div>
					</div>
				);
			})}
		</div>
	);
}

function MarcadorInsercao() {
	return (
		<div className="flex h-1.5 items-center justify-center rounded-full bg-primary/60" />
	);
}

function ChipTarefa({
	tarefa,
	iso,
	arrastada,
	getCardDragProps,
	onCardClick,
	onToggleComplete,
	onCyclePriority,
	onCycleStatus,
	onDelete,
}: {
	tarefa: TarefaAgenda;
	iso: string;
	arrastada: boolean;
	getCardDragProps: (
		tarefa: TarefaAgenda,
		extra?: { onClick?: (e: React.MouseEvent) => void },
	) => {
		onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
		onClick: (e: React.MouseEvent) => void;
	};
	onCardClick: (tarefa: TarefaAgenda) => void;
	onToggleComplete: (tarefa: TarefaAgenda) => void;
	onCyclePriority: (tarefa: TarefaAgenda) => void;
	onCycleStatus: (tarefa: TarefaAgenda) => void;
	onDelete: (tarefa: TarefaAgenda) => void;
}) {
	const corPrioridade = COR_PRIORIDADE[tarefa.prioridade];
	const corStatus = COR_STATUS[tarefa.status];

	return (
		<div
			{...getCardDragProps(tarefa, { onClick: () => onCardClick(tarefa) })}
			data-drop-day={iso}
			data-drop-before-id={tarefa.id}
			className={cn(
				'group flex items-start gap-2 overflow-hidden rounded-lg border border-l-2 bg-card p-2 text-xs shadow-sm transition-all',
				'cursor-grab active:cursor-grabbing hover:shadow-md',
				arrastada && 'opacity-40',
				tarefa.completed && 'opacity-60',
			)}
			style={{ borderLeftColor: tarefa.cor }}
		>
			{/* Corpo: clicar abre edição; segurar e arrastar move. */}
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-1.5">
					<span
						className="h-1.5 w-1.5 shrink-0 rounded-full"
						style={{ backgroundColor: corStatus }}
						title={LABEL_STATUS[tarefa.status]}
					/>
					<span className="font-mono font-semibold tabular-nums text-foreground">
						{tarefa.startTime}
					</span>
					{tarefa.endTime && (
						<span className="font-mono tabular-nums text-muted-foreground">
							–{tarefa.endTime}
						</span>
					)}
				</div>
				<p
					className={cn(
						'mt-0.5 truncate font-medium',
						tarefa.completed && 'line-through text-muted-foreground',
					)}
				>
					{tarefa.title}
				</p>
				<div className="mt-1 flex flex-wrap items-center gap-1">
					<span
						className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
						style={{
							backgroundColor: `${corPrioridade}1a`,
							color: corPrioridade,
						}}
					>
						{LABEL_PRIORIDADE[tarefa.prioridade]}
					</span>
					{tarefa.status !== 'A_FAZER' && (
						<span
							className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
							style={{ backgroundColor: `${corStatus}1a`, color: corStatus }}
						>
							{LABEL_STATUS[tarefa.status]}
						</span>
					)}
					{tarefa.tags.map(({ tag }) => (
						<span
							key={tag.id}
							title={tag.nome}
							className="inline-block h-2 w-2 rounded-full"
							style={{ backgroundColor: tag.cor }}
						/>
					))}
				</div>
			</div>

			{/* Menu de ações rápidas (estilo fisio: "⋯"). stopPropagation p/ não
			    disparar o onClick de edição do card ao abrir o menu. */}
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						size="icon"
						variant="ghost"
						className="size-6 shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100"
						aria-label="Ações da tarefa"
						onClick={(e) => e.stopPropagation()}
					>
						<MoreVertical className="size-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onSelect={() => onToggleComplete(tarefa)}>
						<Check className="size-4" />
						{tarefa.completed ? 'Reabrir tarefa' : 'Marcar concluída'}
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => onCyclePriority(tarefa)}>
						<Flag className="size-4" style={{ color: corPrioridade }} />
						Prioridade: {LABEL_PRIORIDADE[tarefa.prioridade]}
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => onCycleStatus(tarefa)}>
						<span
							className="size-2 rounded-full"
							style={{ backgroundColor: corStatus }}
						/>
						Status: {LABEL_STATUS[tarefa.status]}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onSelect={() => onCardClick(tarefa)}>
						<Pencil className="size-4" />
						Editar
					</DropdownMenuItem>
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => onDelete(tarefa)}
					>
						<Trash2 className="size-4" />
						Excluir
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
