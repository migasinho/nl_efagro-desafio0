'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Check, ChevronDown, Plus, Tag as TagIcon } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
	COR_PRIORIDADE,
	COR_STATUS,
	HORARIOS_GRID,
	LABEL_PRIORIDADE,
	LABEL_STATUS,
	type PrioridadeTarefa,
	type StatusTarefa,
	type TagAgenda,
	type TarefaAgenda,
	TODAS_PRIORIDADES,
	TODOS_STATUS,
} from '@/lib/agenda-types';
import { cn } from '@/lib/utils';

export interface TarefaFormPayload {
	title: string;
	cor: string;
	date: string; // YYYY-MM-DD
	startTime: string;
	endTime: string | null;
	prioridade: PrioridadeTarefa;
	status: StatusTarefa;
	completed: boolean;
	tagIds: string[];
}

interface AgendaTarefaDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Tarefa em edição; null = criação. */
	tarefa?: TarefaAgenda | null;
	/** Defaults ao abrir via slot vazio. */
	defaults?: { date?: string; startTime?: string };
	tags: TagAgenda[];
	onCreateTag: (nome: string, cor: string) => Promise<TagAgenda>;
	onSubmit: (
		payload: TarefaFormPayload,
		tarefa?: TarefaAgenda | null,
	) => Promise<void>;
	onDelete?: (tarefa: TarefaAgenda) => void;
}

const TAG_CORES = [
	'#3b82f6',
	'#ef4444',
	'#f59e0b',
	'#10b981',
	'#8b5cf6',
	'#ec4899',
	'#6366f1',
	'#14b8a6',
];

function toIsoDay(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function AgendaTarefaDialog({
	open,
	onOpenChange,
	tarefa,
	defaults,
	tags,
	onCreateTag,
	onSubmit,
	onDelete,
}: AgendaTarefaDialogProps) {
	const [title, setTitle] = React.useState('');
	const [cor, setCor] = React.useState('#3b82f6');
	const [date, setDate] = React.useState<Date | undefined>();
	const [startTime, setStartTime] = React.useState('07:00');
	const [endTime, setEndTime] = React.useState<string>('08:00');
	const [prioridade, setPrioridade] = React.useState<PrioridadeTarefa>('MEDIA');
	const [status, setStatus] = React.useState<StatusTarefa>('A_FAZER');
	const [completed, setCompleted] = React.useState(false);
	const [tagIds, setTagIds] = React.useState<string[]>([]);
	const [tagsOpen, setTagsOpen] = React.useState(false);
	const [novaTag, setNovaTag] = React.useState('');
	const [novaCor, setNovaCor] = React.useState(TAG_CORES[0]);
	const [saving, setSaving] = React.useState(false);

	// Inicializa o form quando abre.
	React.useEffect(() => {
		if (!open) return;
		if (tarefa) {
			setTitle(tarefa.title);
			setCor(tarefa.cor);
			// Dia-calendário local a partir do ISO (slice 0..10) — sem "Z" para
			// não deslocar o dia em fusos atrás de UTC.
			setDate(new Date(`${String(tarefa.date).slice(0, 10)}T00:00:00`));
			setStartTime(tarefa.startTime);
			setEndTime(tarefa.endTime ?? '');
			setPrioridade(tarefa.prioridade);
			setStatus(tarefa.status);
			setCompleted(tarefa.completed);
			setTagIds(tarefa.tags.map((t) => t.tag.id));
		} else {
			setTitle('');
			setCor('#3b82f6');
			setDate(
				defaults?.date ? new Date(`${defaults.date}T00:00:00`) : new Date(),
			);
			setStartTime(defaults?.startTime ?? '07:00');
			const sh = Number((defaults?.startTime ?? '07:00').split(':')[0]);
			setEndTime(`${String(Math.min(sh + 1, 19)).padStart(2, '0')}:00`);
			setPrioridade('MEDIA');
			setStatus('A_FAZER');
			setCompleted(false);
			setTagIds([]);
		}
		setNovaTag('');
		setNovaCor(TAG_CORES[0]);
	}, [open, tarefa, defaults]);

	const submit = async () => {
		if (!title.trim()) {
			toast.error('Informe o título da tarefa.');
			return;
		}
		if (!date) {
			toast.error('Selecione a data.');
			return;
		}
		if (endTime && endTime <= startTime) {
			toast.error('O horário final deve ser maior que o inicial.');
			return;
		}
		setSaving(true);
		try {
			await onSubmit(
				{
					title: title.trim(),
					cor,
					date: toIsoDay(date),
					startTime,
					endTime: endTime || null,
					prioridade,
					status,
					completed,
					tagIds,
				},
				tarefa ?? null,
			);
			onOpenChange(false);
		} catch (e) {
			toast.error(e instanceof Error ? e.message : 'Erro ao salvar tarefa.');
		} finally {
			setSaving(false);
		}
	};

	const criarTag = async () => {
		if (!novaTag.trim()) return;
		try {
			const t = await onCreateTag(novaTag.trim(), novaCor);
			setTagIds((prev) => [...prev, t.id]);
			setNovaTag('');
			setNovaCor(TAG_CORES[0]);
			toast.success('Tag criada.');
		} catch (e) {
			toast.error(e instanceof Error ? e.message : 'Erro ao criar tag.');
		}
	};

	const toggleTag = (id: string) => {
		setTagIds((prev) =>
			prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{tarefa ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
					<DialogDescription>
						Defina o que fazer, o horário, a cor e as flags do card.
					</DialogDescription>
				</DialogHeader>

				<div className="grid gap-4 py-2">
					<div className="grid gap-2">
						<Label htmlFor="tarefa-titulo">Título</Label>
						<Input
							id="tarefa-titulo"
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							placeholder="Ex: Ligação para o fornecedor"
							maxLength={140}
						/>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-2">
							<Label>Data</Label>
							<Popover>
								<PopoverTrigger asChild>
									<Button variant="outline" className="justify-start">
										{date
											? format(date, 'dd/MM/yyyy', { locale: ptBR })
											: 'Selecionar'}
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-auto p-0" align="start">
									<Calendar
										mode="single"
										selected={date}
										onSelect={setDate}
										locale={ptBR}
										initialFocus
									/>
								</PopoverContent>
							</Popover>
						</div>
						<div className="grid gap-2">
							<Label>Cor do card</Label>
							<CorCompacta value={cor} onChange={setCor} />
						</div>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-2">
							<Label>Início</Label>
							<Select value={startTime} onValueChange={setStartTime}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{HORARIOS_GRID.map((h) => (
										<SelectItem key={h} value={h}>
											{h}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-2">
							<Label>Fim</Label>
							<Select
								value={endTime || '__none__'}
								onValueChange={(v) => setEndTime(v === '__none__' ? '' : v)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__none__">— (1h)</SelectItem>
									{HORARIOS_GRID.map((h) => (
										<SelectItem key={h} value={h}>
											{h}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<Separator />

					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-2">
							<Label>Prioridade</Label>
							<div className="flex gap-1.5">
								{TODAS_PRIORIDADES.map((p) => (
									<button
										key={p}
										type="button"
										onClick={() => setPrioridade(p)}
										className={cn(
											'flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors',
											prioridade === p ? 'text-white' : 'hover:bg-muted',
										)}
										style={
											prioridade === p
												? {
														backgroundColor: COR_PRIORIDADE[p],
														borderColor: COR_PRIORIDADE[p],
													}
												: { borderColor: 'var(--border)' }
										}
									>
										{LABEL_PRIORIDADE[p]}
									</button>
								))}
							</div>
						</div>
						<div className="grid gap-2">
							<Label>Status</Label>
							<Select
								value={status}
								onValueChange={(v) => setStatus(v as StatusTarefa)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{TODOS_STATUS.map((s) => (
										<SelectItem key={s} value={s}>
											<span className="flex items-center gap-2">
												<span
													className="inline-block h-2.5 w-2.5 rounded-full"
													style={{ backgroundColor: COR_STATUS[s] }}
												/>
												{LABEL_STATUS[s]}
											</span>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid gap-2">
						<Label>Tags</Label>
						<Popover open={tagsOpen} onOpenChange={setTagsOpen}>
							<PopoverTrigger asChild>
								<Button variant="outline" className="justify-start gap-2">
									<TagIcon className="h-4 w-4" />
									{tagIds.length > 0
										? `${tagIds.length} selecionada${tagIds.length > 1 ? 's' : ''}`
										: 'Selecionar tags'}
									<ChevronDown className="ml-auto h-4 w-4" />
								</Button>
							</PopoverTrigger>
							<PopoverContent className="w-72 p-0" align="start">
								<Command>
									<CommandInput placeholder="Buscar tag..." />
									<CommandList>
										<CommandEmpty>Nenhuma tag encontrada.</CommandEmpty>
										<CommandGroup>
											{tags.map((t) => {
												const on = tagIds.includes(t.id);
												return (
													<CommandItem
														key={t.id}
														onSelect={() => toggleTag(t.id)}
													>
														<span
															className="inline-block h-3 w-3 rounded-full"
															style={{ backgroundColor: t.cor }}
														/>
														<span className="flex-1">{t.nome}</span>
														{on && <Check className="h-4 w-4" />}
													</CommandItem>
												);
											})}
										</CommandGroup>
									</CommandList>
								</Command>
								<Separator />
								<div className="flex items-center gap-2 p-2">
									<Input
										value={novaTag}
										onChange={(e) => setNovaTag(e.target.value)}
										placeholder="Nova tag..."
										className="h-8 flex-1"
										maxLength={40}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												criarTag();
											}
										}}
									/>
									<input
										type="color"
										value={novaCor}
										onChange={(e) => setNovaCor(e.target.value)}
										className="h-8 w-8 cursor-pointer rounded border border-border"
									/>
									<Button
										type="button"
										size="icon"
										variant="secondary"
										onClick={criarTag}
									>
										<Plus className="h-4 w-4" />
									</Button>
								</div>
							</PopoverContent>
						</Popover>
						{tagIds.length > 0 && (
							<div className="flex flex-wrap gap-1.5">
								{tagIds.map((id) => {
									const t = tags.find((x) => x.id === id);
									if (!t) return null;
									return (
										<Badge
											key={id}
											variant="outline"
											className="gap-1"
											style={{ borderColor: t.cor, color: t.cor }}
										>
											<span
												className="inline-block h-2 w-2 rounded-full"
												style={{ backgroundColor: t.cor }}
											/>
											{t.nome}
										</Badge>
									);
								})}
							</div>
						)}
					</div>

					<div className="flex items-center gap-2">
						<Checkbox
							id="tarefa-concluida"
							checked={completed}
							onCheckedChange={(v) => {
								const c = v === true;
								setCompleted(c);
								if (c) setStatus('CONCLUIDO');
								else if (status === 'CONCLUIDO') setStatus('A_FAZER');
							}}
						/>
						<Label htmlFor="tarefa-concluida" className="cursor-pointer">
							Marcar como concluída
						</Label>
					</div>
				</div>

				<DialogFooter className="gap-2 sm:gap-2">
					{tarefa && onDelete && (
						<Button
							variant="destructive"
							className="mr-auto"
							onClick={() => {
								onDelete(tarefa);
								onOpenChange(false);
							}}
						>
							Excluir
						</Button>
					)}
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={submit} disabled={saving}>
						{saving ? 'Salvando...' : tarefa ? 'Salvar' : 'Criar tarefa'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// Seletor de cor compacto inline (presets + custom).
function CorCompacta({
	value,
	onChange,
}: {
	value: string;
	onChange: (hex: string) => void;
}) {
	const [custom, setCustom] = React.useState(false);
	return (
		<div className="flex flex-wrap gap-1.5">
			{TAG_CORES.map((c) => (
				<button
					key={c}
					type="button"
					onClick={() => {
						onChange(c);
						setCustom(false);
					}}
					className={cn(
						'h-8 w-8 rounded-md border transition-transform hover:scale-110',
						value.toLowerCase() === c && 'ring-2 ring-ring ring-offset-1',
					)}
					style={{ backgroundColor: c }}
					aria-label={`Cor ${c}`}
				>
					{value.toLowerCase() === c && (
						<Check className="mx-auto h-4 w-4 text-white drop-shadow" />
					)}
				</button>
			))}
			<input
				type="color"
				value={value}
				onChange={(e) => {
					onChange(e.target.value);
					setCustom(true);
				}}
				className={cn(
					'h-8 w-8 cursor-pointer rounded border border-border bg-background',
					custom && 'ring-2 ring-ring ring-offset-1',
				)}
				aria-label="Cor personalizada"
			/>
		</div>
	);
}
