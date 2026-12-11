'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, endOfWeek, format, startOfWeek, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { AgendaSemanalGrid } from '@/components/agenda/agenda-semanal-grid';
import {
	AgendaTarefaDialog,
	type TarefaFormPayload,
} from '@/components/agenda/agenda-tarefa-dialog';
import { Button } from '@/components/ui/button';
import { type DropTarget, useAgendaDrag } from '@/hooks/use-agenda-drag';
import type {
	PrioridadeTarefa,
	StatusTarefa,
	TagAgenda,
	TarefaAgenda,
} from '@/lib/agenda-types';

function toIsoDay(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function AgroAgenda() {
	const queryClient = useQueryClient();
	const [weekAnchor, setWeekAnchor] = React.useState<Date>(new Date());
	const [dialogOpen, setDialogOpen] = React.useState(false);
	const [editando, setEditando] = React.useState<TarefaAgenda | null>(null);
	const [defaults, setDefaults] = React.useState<
		{ date?: string; startTime?: string } | undefined
	>(undefined);

	const weekStart = React.useMemo(
		() => startOfWeek(weekAnchor, { weekStartsOn: 1 }),
		[weekAnchor],
	);
	const weekEnd = React.useMemo(
		() => endOfWeek(weekAnchor, { weekStartsOn: 1 }),
		[weekAnchor],
	);
	const weekDates = React.useMemo(
		() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
		[weekStart],
	);

	const semanaKey = toIsoDay(weekStart);

	const { data: respTarefas, isLoading } = useQuery<{
		tarefas: TarefaAgenda[];
	}>({
		queryKey: ['agenda', 'semana', semanaKey],
		queryFn: async () => {
			const res = await fetch(`/api/agenda?semana=true&data=${semanaKey}`);
			if (!res.ok) throw new Error('Falha ao carregar agenda');
			return res.json();
		},
	});

	const { data: respTags } = useQuery<{ tags: TagAgenda[] }>({
		queryKey: ['agenda', 'tags'],
		queryFn: async () => {
			const res = await fetch('/api/agenda/tags');
			if (!res.ok) throw new Error('Falha ao carregar tags');
			return res.json();
		},
	});

	const tarefas = respTarefas?.tarefas ?? [];
	const tags = respTags?.tags ?? [];

	const invalidateTudo = React.useCallback(() => {
		queryClient.invalidateQueries({ queryKey: ['agenda'] });
	}, [queryClient]);

	const criarMutation = useMutation({
		mutationFn: async (payload: TarefaFormPayload) => {
			const res = await fetch('/api/agenda', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			if (!res.ok) {
				const e = await res.json().catch(() => ({}));
				throw new Error(e.error || 'Erro ao criar tarefa');
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success('Tarefa criada.');
			invalidateTudo();
		},
		onError: (e: Error) => toast.error(e.message),
	});

	const editarMutation = useMutation({
		mutationFn: async ({
			id,
			payload,
		}: {
			id: string;
			payload: Partial<TarefaFormPayload>;
		}) => {
			const res = await fetch(`/api/agenda/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			if (!res.ok) {
				const e = await res.json().catch(() => ({}));
				throw new Error(e.error || 'Erro ao salvar tarefa');
			}
			return res.json();
		},
		onSuccess: () => {
			invalidateTudo();
		},
		onError: (e: Error) => toast.error(e.message),
	});

	const deletarMutation = useMutation({
		mutationFn: async (id: string) => {
			const res = await fetch(`/api/agenda/${id}`, { method: 'DELETE' });
			if (!res.ok) throw new Error('Erro ao excluir tarefa');
			return res.json();
		},
		onSuccess: () => {
			toast.success('Tarefa excluída.');
			invalidateTudo();
		},
		onError: (e: Error) => toast.error(e.message),
	});

	const criarTagMutation = useMutation({
		mutationFn: async ({ nome, cor }: { nome: string; cor: string }) => {
			const res = await fetch('/api/agenda/tags', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nome, cor }),
			});
			if (!res.ok) {
				const e = await res.json().catch(() => ({}));
				throw new Error(e.error || 'Erro ao criar tag');
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['agenda', 'tags'] });
		},
		onError: (e: Error) => toast.error(e.message),
	});

	const abrirNovoSlot = (dateIso: string, time: string) => {
		setEditando(null);
		setDefaults({ date: dateIso, startTime: time });
		setDialogOpen(true);
	};

	const abrirEdicao = (t: TarefaAgenda) => {
		setEditando(t);
		setDefaults(undefined);
		setDialogOpen(true);
	};

	const handleSubmit = async (
		payload: TarefaFormPayload,
		tarefa: TarefaAgenda | null | undefined,
	) => {
		if (tarefa) {
			await editarMutation.mutateAsync({ id: tarefa.id, payload });
			toast.success('Tarefa atualizada.');
		} else {
			await criarMutation.mutateAsync(payload);
		}
	};

	const handleDelete = (t: TarefaAgenda) => {
		deletarMutation.mutate(t.id);
	};

	const handleToggleComplete = (t: TarefaAgenda) => {
		editarMutation.mutate({
			id: t.id,
			payload: { completed: !t.completed },
		});
	};

	// Ações rápidas direto no card (sem abrir o modal).
	const ORDEM_PRIORIDADE: PrioridadeTarefa[] = ['ALTA', 'MEDIA', 'BAIXA'];
	const ORDEM_STATUS: StatusTarefa[] = ['EM_ANDAMENTO', 'A_FAZER', 'CONCLUIDO'];
	const handleCyclePriority = (t: TarefaAgenda) => {
		const next =
			ORDEM_PRIORIDADE[
				(ORDEM_PRIORIDADE.indexOf(t.prioridade) + 1) % ORDEM_PRIORIDADE.length
			];
		editarMutation.mutate({ id: t.id, payload: { prioridade: next } });
	};
	const handleCycleStatus = (t: TarefaAgenda) => {
		const next =
			ORDEM_STATUS[(ORDEM_STATUS.indexOf(t.status) + 1) % ORDEM_STATUS.length];
		// Mantém completed sincronizado com o status (CONCLUIDO => concluído).
		editarMutation.mutate({
			id: t.id,
			payload: { status: next, completed: next === 'CONCLUIDO' },
		});
	};

	const handleCreateTag = async (nome: string, cor: string) => {
		return criarTagMutation.mutateAsync({ nome, cor });
	};

	// Arrastar um card entre dias (muda a data, mantém o horário) ou dentro do
	// mesmo dia (reordena via `ordem`). O alvo é { dayIso, beforeId }:
	//  - beforeId = null  => soltar ao final do dia
	//  - beforeId = id    => inserir antes daquela tarefa
	const handleDrop = React.useCallback(
		(tarefa: TarefaAgenda, target: DropTarget) => {
			const diaAlvo = target.dayIso;
			// Tarefas já no dia-alvo (excluindo a arrastada), na ordem atual.
			const alvo = tarefas
				.filter(
					(t) => String(t.date).slice(0, 10) === diaAlvo && t.id !== tarefa.id,
				)
				.sort(
					(a, b) => a.ordem - b.ordem || a.startTime.localeCompare(b.startTime),
				);

			let novaOrdem: TarefaAgenda[];
			if (!target.beforeId) {
				novaOrdem = [...alvo, tarefa];
			} else {
				const idx = alvo.findIndex((t) => t.id === target.beforeId);
				novaOrdem =
					idx === -1
						? [...alvo, tarefa]
						: [...alvo.slice(0, idx), tarefa, ...alvo.slice(idx)];
			}

			const patch = (id: string, body: Record<string, unknown>) =>
				fetch(`/api/agenda/${id}`, {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(body),
				});

			const promises = novaOrdem.map((t, i) => {
				if (t.id === tarefa.id) {
					// A arrastada: atualiza data (se mudou) + ordem.
					return patch(t.id, { date: diaAlvo, ordem: i });
				}
				if (t.ordem !== i) return patch(t.id, { ordem: i });
				return null;
			});

			Promise.all(promises.filter(Boolean))
				.then(() => invalidateTudo())
				.catch(() => toast.error('Erro ao mover tarefa'));
		},
		[tarefas, invalidateTudo],
	);

	const { draggedTarefa, hoveredTarget, getCardDragProps, DragGhost } =
		useAgendaDrag({ onDrop: handleDrop });

	return (
		<div className="flex flex-1 flex-col gap-4">
			{/* Cabeçalho amigável da semana */}
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/50 bg-soft-gradient p-4 shadow-sm">
				<div className="flex flex-col gap-1">
					<h2 className="text-base font-semibold tracking-tight">
						Sua rotina da semana
					</h2>
					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="icon"
							className="h-8 w-8"
							onClick={() => setWeekAnchor((d) => subDays(d, 7))}
						>
							<ChevronLeft className="h-4 w-4" />
						</Button>
						<Button
							variant="ghost"
							size="sm"
							onClick={() => setWeekAnchor(new Date())}
						>
							Hoje
						</Button>
						<Button
							variant="outline"
							size="icon"
							className="h-8 w-8"
							onClick={() => setWeekAnchor((d) => addDays(d, 7))}
						>
							<ChevronRight className="h-4 w-4" />
						</Button>
						<div className="ml-1 flex flex-col">
							<span className="text-sm font-semibold tabular-nums">
								{format(weekStart, "dd 'de' MMM", { locale: ptBR })} –{' '}
								{format(weekEnd, "dd 'de' MMM 'de' yyyy", { locale: ptBR })}
							</span>
							<span className="text-xs text-muted-foreground">
								{tarefas.length} tarefa{tarefas.length !== 1 ? 's' : ''} na
								semana
							</span>
						</div>
					</div>
				</div>
				<Button
					size="sm"
					onClick={() => abrirNovoSlot(toIsoDay(new Date()), '07:00')}
				>
					<Plus className="h-4 w-4" />
					Nova tarefa
				</Button>
			</div>

			{/* Aviso amigável quando a semana está vazia */}
			{!isLoading && tarefas.length === 0 && (
				<div className="rounded-xl border border-dashed border-border/60 bg-card/50 p-6 text-center text-sm text-muted-foreground">
					Sem tarefas nesta semana ainda. Clique no{' '}
					<span className="font-semibold text-foreground">+</span> de um dia ou
					em <span className="font-semibold text-foreground">Nova tarefa</span>{' '}
					para começar.
				</div>
			)}

			{/* Grade semanal (colunas por dia, estilo agenda) */}
			{isLoading ? (
				<div className="flex h-96 items-center justify-center rounded-2xl border border-border/50 bg-card text-sm text-muted-foreground">
					Carregando agenda...
				</div>
			) : (
				<AgendaSemanalGrid
					tarefas={tarefas}
					weekDates={weekDates}
					draggedTarefa={draggedTarefa}
					hoveredTarget={hoveredTarget}
					getCardDragProps={getCardDragProps}
					onSlotClick={abrirNovoSlot}
					onCardClick={abrirEdicao}
					onToggleComplete={handleToggleComplete}
					onCyclePriority={handleCyclePriority}
					onCycleStatus={handleCycleStatus}
					onDelete={handleDelete}
				/>
			)}

			<AgendaTarefaDialog
				open={dialogOpen}
				onOpenChange={setDialogOpen}
				tarefa={editando}
				defaults={defaults}
				tags={tags}
				onCreateTag={handleCreateTag}
				onSubmit={handleSubmit}
				onDelete={handleDelete}
			/>

			<DragGhost />
		</div>
	);
}
