'use client';

import {
	addDays,
	addMonths,
	endOfMonth,
	format,
	startOfMonth,
	startOfToday,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { type LucideIcon, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type DateRangePreset = {
	id: string;
	label: string;
	getRange: () => DateRange;
};

export interface DateRangePickerProps {
	value: DateRange | undefined;
	onChange: (range: DateRange | undefined) => void;
	placeholder?: string;
	icon?: LucideIcon;
	numberOfMonths?: 1 | 2;
	className?: string;
	align?: 'start' | 'center' | 'end';
	id?: string;
	ariaLabel?: string;
	showClearButton?: boolean;
	presets?: DateRangePreset[];
}

const DEFAULT_PRESETS: DateRangePreset[] = [
	{
		id: 'hoje',
		label: 'Hoje',
		getRange: () => {
			const today = startOfToday();
			return { from: today, to: today };
		},
	},
	{
		id: 'amanha',
		label: 'Amanhã',
		getRange: () => {
			const d = addDays(startOfToday(), 1);
			return { from: d, to: d };
		},
	},
	{
		id: 'proximos-7',
		label: 'Próximos 7 dias',
		getRange: () => ({
			from: startOfToday(),
			to: addDays(startOfToday(), 6),
		}),
	},
	{
		id: 'proximos-15',
		label: 'Próximos 15 dias',
		getRange: () => ({
			from: startOfToday(),
			to: addDays(startOfToday(), 14),
		}),
	},
	{
		id: 'este-mes',
		label: 'Este mês',
		getRange: () => ({
			from: startOfMonth(new Date()),
			to: endOfMonth(new Date()),
		}),
	},
	{
		id: 'proximo-mes',
		label: 'Próximo mês',
		getRange: () => {
			const next = addMonths(new Date(), 1);
			return { from: startOfMonth(next), to: endOfMonth(next) };
		},
	},
];

function formatDraftLabel(range: DateRange | undefined): string {
	if (!range?.from) return 'Selecione uma data inicial';
	if (!range.to) return `${format(range.from, 'dd/MM/yyyy')} — ...`;
	return `${format(range.from, 'dd/MM/yyyy')} — ${format(range.to, 'dd/MM/yyyy')}`;
}

function formatTriggerLabel(
	range: DateRange | undefined,
	placeholder: string,
): string {
	if (!range?.from) return placeholder;
	if (!range.to) return format(range.from, 'dd/MM/yyyy');
	return `${format(range.from, 'dd/MM/yyyy')} - ${format(range.to, 'dd/MM/yyyy')}`;
}

export function DateRangePicker({
	value,
	onChange,
	placeholder = 'Selecionar período',
	icon: Icon,
	numberOfMonths = 2,
	className,
	align = 'start',
	id,
	ariaLabel,
	showClearButton = true,
	presets = DEFAULT_PRESETS,
}: DateRangePickerProps) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState<DateRange | undefined>(value);

	useEffect(() => {
		if (!open) setDraft(value);
	}, [value, open]);

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) setDraft(value);
		setOpen(nextOpen);
	};

	const handleSelect = (range: DateRange | undefined) => {
		setDraft(range);
		if (range?.from && range?.to) {
			onChange(range);
			setOpen(false);
		}
	};

	const handlePresetClick = (preset: DateRangePreset) => {
		const range = preset.getRange();
		setDraft(range);
		onChange(range);
		setOpen(false);
	};

	const handleClear = (e: React.MouseEvent) => {
		e.stopPropagation();
		e.preventDefault();
		setDraft(undefined);
		onChange(undefined);
	};

	const triggerLabel = useMemo(
		() => formatTriggerLabel(value, placeholder),
		[value, placeholder],
	);
	const draftLabel = useMemo(() => formatDraftLabel(draft), [draft]);

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<div className="flex items-center gap-2">
				<PopoverTrigger asChild>
					<Button
						id={id}
						type="button"
						variant="outline"
						aria-label={ariaLabel}
						className={cn(
							'w-full justify-start text-left font-normal',
							!value?.from && 'text-muted-foreground',
							className,
						)}
					>
						{Icon ? <Icon className="mr-2 h-4 w-4 shrink-0" /> : null}
						<span className="truncate">{triggerLabel}</span>
					</Button>
				</PopoverTrigger>
				{showClearButton && value?.from ? (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-8 w-8 p-0 hover:bg-destructive/20 flex-shrink-0"
						onClick={handleClear}
						aria-label="Limpar período"
					>
						<XCircle className="h-4 w-4" />
					</Button>
				) : null}
			</div>
			<PopoverContent className="w-auto p-0 overflow-hidden" align={align}>
				<div className="border-b bg-muted/30 px-4 py-3">
					<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Período selecionado
					</p>
					<p className="mt-1 text-sm font-semibold text-foreground">
						{draftLabel}
					</p>
				</div>
				<div className="flex flex-col sm:flex-row">
					{presets.length > 0 ? (
						<div className="flex flex-row gap-1 overflow-x-auto border-b p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:overflow-x-visible">
							{presets.map((preset) => (
								<Button
									key={preset.id}
									type="button"
									variant="ghost"
									size="sm"
									className="justify-start whitespace-nowrap text-left font-normal"
									onClick={() => handlePresetClick(preset)}
								>
									{preset.label}
								</Button>
							))}
						</div>
					) : null}
					<div className="flex flex-col">
						<CalendarPicker
							mode="range"
							defaultMonth={draft?.from ?? value?.from ?? new Date()}
							selected={draft}
							onSelect={handleSelect}
							numberOfMonths={numberOfMonths}
							locale={ptBR}
						/>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}
