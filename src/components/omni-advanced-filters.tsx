'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	Bot,
	Calendar,
	CalendarDays,
	Check,
	Clock,
	Filter,
	Flame,
	MessageCircle,
	Pin,
	RefreshCw,
	Search,
	Sparkles,
	Tag,
	TrendingUp,
	Users,
	X,
	Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface OmniStats {
	total: number;
	byPeriod: {
		today: number;
		yesterday: number;
		week: number;
		month: number;
	};
	unread: number;
	pinned: number;
	ia: number;
	leadSteps: Record<string, number>;
	attendants: Record<string, { count: number; name: string }>;
}

interface AdvancedFilters {
	timeRange: string | null;
	dateFrom: Date | null;
	dateTo: Date | null;
	leadSteps: string[];
	noLeadStep: boolean;
	attendants: string[];
	hasUnread: boolean;
	isPinned: boolean;
}

interface OmniAdvancedFiltersProps {
	stats: OmniStats | null;
	filters: AdvancedFilters;
	onFiltersChange: (filters: AdvancedFilters) => void;
	onApplyFilters: () => void;
	onClearFilters: () => void;
	isLoading: boolean;
	users: Array<{ id: string; nome: string }>;
}

// Skeleton Loading Component
function FiltersSkeleton() {
	return (
		<div className="h-full flex flex-col animate-pulse">
			<div className="p-6 border-b border-gray-200/50 dark:border-gray-700/50">
				<div className="flex items-center gap-3 mb-4">
					<Skeleton className="w-12 h-12 rounded-xl" />
					<div className="space-y-2">
						<Skeleton className="h-5 w-40" />
						<Skeleton className="h-3 w-56" />
					</div>
				</div>
				<Skeleton className="h-10 w-full rounded-lg" />
			</div>
			<div className="flex-1 p-6 space-y-6">
				<div className="grid grid-cols-2 gap-3">
					{[...Array(4)].map((_, i) => (
						<Skeleton key={i} className="h-24 rounded-xl" />
					))}
				</div>
				<div className="space-y-2">
					{[...Array(3)].map((_, i) => (
						<Skeleton key={i} className="h-12 rounded-lg" />
					))}
				</div>
			</div>
		</div>
	);
}

export function OmniAdvancedFilters({
	stats,
	filters,
	onFiltersChange,
	onApplyFilters,
	onClearFilters,
	isLoading,
	users,
}: OmniAdvancedFiltersProps) {
	const [_isAnimating, setIsAnimating] = useState(true);

	useEffect(() => {
		const timer = setTimeout(() => setIsAnimating(false), 500);
		return () => clearTimeout(timer);
	}, []);

	// Contadores de filtros ativos
	const activeFiltersCount = [
		filters.timeRange,
		filters.dateFrom,
		filters.dateTo,
		filters.leadSteps.length > 0,
		filters.noLeadStep,
		filters.attendants.length > 0,
		filters.hasUnread,
		filters.isPinned,
	].filter(Boolean).length;

	// Definição dos lead steps disponíveis
	const availableLeadSteps = [
		{
			value: 'Atendimento Inicial',
			label: 'Atendimento Inicial',
			icon: MessageCircle,
			gradient: 'from-blue-500 to-blue-600',
		},
		{
			value: 'Atendimento Informativo',
			label: 'Atendimento Informativo',
			icon: Zap,
			gradient: 'from-amber-500 to-orange-500',
		},
		{
			value: 'Venda',
			label: 'Venda',
			icon: Flame,
			gradient: 'from-emerald-500 to-green-600',
		},
	];

	// Toggle para lead step
	const toggleLeadStep = (step: string) => {
		const newSteps = filters.leadSteps.includes(step)
			? filters.leadSteps.filter((s) => s !== step)
			: [...filters.leadSteps, step];
		onFiltersChange({ ...filters, leadSteps: newSteps });
	};

	// Toggle para atendente
	const toggleAttendant = (id: string) => {
		const newAttendants = filters.attendants.includes(id)
			? filters.attendants.filter((a) => a !== id)
			: [...filters.attendants, id];
		onFiltersChange({ ...filters, attendants: newAttendants });
	};

	// Atalho para filtro de período
	const setTimeRange = (range: string) => {
		onFiltersChange({
			...filters,
			timeRange: filters.timeRange === range ? null : range,
			dateFrom: null,
			dateTo: null,
		});
	};

	if (!stats && isLoading) {
		return <FiltersSkeleton />;
	}

	return (
		<div className="h-full flex flex-col bg-gradient-to-b from-gray-50/80 to-white dark:from-gray-900/80 dark:to-gray-900">
			{/* Header do Painel - Design Premium */}
			<div className="relative overflow-hidden">
				{/* Background Gradient */}
				<div className="absolute inset-0 bg-gradient-to-r from-emerald-600 via-emerald-700 to-lime-700" />
				<div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />

				<div className="relative p-6">
					<div className="flex items-center justify-between mb-5">
						<div className="flex items-center gap-4">
							<div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-900/20 border border-white/10">
								<Filter className="w-7 h-7 text-white" />
							</div>
							<div>
								<h2 className="text-xl font-bold text-white tracking-tight">
									Central de Filtros
								</h2>
								<p className="text-sm text-emerald-200/80">
									Encontre conversas com precisão
								</p>
							</div>
						</div>
						{activeFiltersCount > 0 && (
							<div className="flex items-center gap-2">
								<Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm px-3 py-1">
									<Sparkles className="w-3 h-3 mr-1.5" />
									{activeFiltersCount} ativo{activeFiltersCount > 1 ? 's' : ''}
								</Badge>
								<Button
									onClick={onClearFilters}
									size="sm"
									variant="ghost"
									className="h-8 px-2 text-white/80 hover:text-white hover:bg-white/10"
								>
									<X className="w-4 h-4" />
								</Button>
							</div>
						)}
					</div>

					{/* Botão de Aplicar */}
					<Button
						onClick={onApplyFilters}
						disabled={isLoading}
						className="w-full h-12 bg-white hover:bg-gray-50 text-emerald-700 font-semibold shadow-lg shadow-emerald-900/30 transition-all duration-300 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
					>
						{isLoading ? (
							<RefreshCw className="w-5 h-5 mr-2 animate-spin" />
						) : (
							<Search className="w-5 h-5 mr-2" />
						)}
						Aplicar Filtros
					</Button>
				</div>
			</div>

			{/* Conteúdo Scrollável */}
			<div className="flex-1 overflow-y-auto">
				<div className="p-6 space-y-8">
					{/* Cards de Estatísticas - Grid Premium */}
					{stats && (
						<section className="space-y-4">
							<div className="flex items-center gap-2">
								<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
									<Sparkles className="w-4 h-4 text-white" />
								</div>
								<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
									Acesso Rápido
								</h3>
							</div>

							<div className="grid grid-cols-2 gap-3">
								{/* Card Hoje */}
								<button
									onClick={() => setTimeRange('today')}
									className={cn(
										'group relative p-4 rounded-2xl transition-all duration-300 overflow-hidden',
										filters.timeRange === 'today'
											? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-gray-900'
											: 'hover:scale-[1.02] active:scale-[0.98]',
									)}
								>
									<div
										className={cn(
											'absolute inset-0 transition-opacity duration-300',
											filters.timeRange === 'today'
												? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
												: 'bg-gradient-to-br from-blue-500/10 to-blue-600/10 dark:from-blue-500/20 dark:to-blue-600/20 group-hover:from-blue-500/20 group-hover:to-blue-600/20',
										)}
									/>
									<div className="relative">
										<div className="flex items-center justify-between mb-3">
											<div
												className={cn(
													'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
													filters.timeRange === 'today'
														? 'bg-white/20'
														: 'bg-blue-500/20 group-hover:bg-blue-500/30',
												)}
											>
												<Calendar
													className={cn(
														'w-5 h-5 transition-colors',
														filters.timeRange === 'today'
															? 'text-white'
															: 'text-blue-600 dark:text-blue-400',
													)}
												/>
											</div>
											{filters.timeRange === 'today' && (
												<div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
													<Check className="w-4 h-4 text-white" />
												</div>
											)}
										</div>
										<p
											className={cn(
												'text-3xl font-bold mb-1 transition-colors',
												filters.timeRange === 'today'
													? 'text-white'
													: 'text-gray-900 dark:text-white',
											)}
										>
											{stats.byPeriod.today}
										</p>
										<p
											className={cn(
												'text-sm font-medium transition-colors',
												filters.timeRange === 'today'
													? 'text-white/80'
													: 'text-gray-500 dark:text-gray-400',
											)}
										>
											Hoje
										</p>
									</div>
								</button>

								{/* Card Ontem */}
								<button
									onClick={() => setTimeRange('yesterday')}
									className={cn(
										'group relative p-4 rounded-2xl transition-all duration-300 overflow-hidden',
										filters.timeRange === 'yesterday'
											? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-gray-900'
											: 'hover:scale-[1.02] active:scale-[0.98]',
									)}
								>
									<div
										className={cn(
											'absolute inset-0 transition-opacity duration-300',
											filters.timeRange === 'yesterday'
												? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
												: 'bg-gradient-to-br from-orange-500/10 to-amber-500/10 dark:from-orange-500/20 dark:to-amber-500/20 group-hover:from-orange-500/20 group-hover:to-amber-500/20',
										)}
									/>
									<div className="relative">
										<div className="flex items-center justify-between mb-3">
											<div
												className={cn(
													'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
													filters.timeRange === 'yesterday'
														? 'bg-white/20'
														: 'bg-orange-500/20 group-hover:bg-orange-500/30',
												)}
											>
												<Clock
													className={cn(
														'w-5 h-5 transition-colors',
														filters.timeRange === 'yesterday'
															? 'text-white'
															: 'text-orange-600 dark:text-orange-400',
													)}
												/>
											</div>
											{filters.timeRange === 'yesterday' && (
												<div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
													<Check className="w-4 h-4 text-white" />
												</div>
											)}
										</div>
										<p
											className={cn(
												'text-3xl font-bold mb-1 transition-colors',
												filters.timeRange === 'yesterday'
													? 'text-white'
													: 'text-gray-900 dark:text-white',
											)}
										>
											{stats.byPeriod.yesterday}
										</p>
										<p
											className={cn(
												'text-sm font-medium transition-colors',
												filters.timeRange === 'yesterday'
													? 'text-white/80'
													: 'text-gray-500 dark:text-gray-400',
											)}
										>
											Ontem
										</p>
									</div>
								</button>

								{/* Card Semana */}
								<button
									onClick={() => setTimeRange('week')}
									className={cn(
										'group relative p-4 rounded-2xl transition-all duration-300 overflow-hidden',
										filters.timeRange === 'week'
											? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-gray-900'
											: 'hover:scale-[1.02] active:scale-[0.98]',
									)}
								>
									<div
										className={cn(
											'absolute inset-0 transition-opacity duration-300',
											filters.timeRange === 'week'
												? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
												: 'bg-gradient-to-br from-emerald-500/10 to-green-500/10 dark:from-emerald-500/20 dark:to-green-500/20 group-hover:from-emerald-500/20 group-hover:to-green-500/20',
										)}
									/>
									<div className="relative">
										<div className="flex items-center justify-between mb-3">
											<div
												className={cn(
													'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
													filters.timeRange === 'week'
														? 'bg-white/20'
														: 'bg-emerald-500/20 group-hover:bg-emerald-500/30',
												)}
											>
												<CalendarDays
													className={cn(
														'w-5 h-5 transition-colors',
														filters.timeRange === 'week'
															? 'text-white'
															: 'text-emerald-600 dark:text-emerald-400',
													)}
												/>
											</div>
											{filters.timeRange === 'week' && (
												<div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
													<Check className="w-4 h-4 text-white" />
												</div>
											)}
										</div>
										<p
											className={cn(
												'text-3xl font-bold mb-1 transition-colors',
												filters.timeRange === 'week'
													? 'text-white'
													: 'text-gray-900 dark:text-white',
											)}
										>
											{stats.byPeriod.week}
										</p>
										<p
											className={cn(
												'text-sm font-medium transition-colors',
												filters.timeRange === 'week'
													? 'text-white/80'
													: 'text-gray-500 dark:text-gray-400',
											)}
										>
											Semana
										</p>
									</div>
								</button>

								{/* Card Mês */}
								<button
									onClick={() => setTimeRange('month')}
									className={cn(
										'group relative p-4 rounded-2xl transition-all duration-300 overflow-hidden',
										filters.timeRange === 'month'
											? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-gray-900'
											: 'hover:scale-[1.02] active:scale-[0.98]',
									)}
								>
									<div
										className={cn(
											'absolute inset-0 transition-opacity duration-300',
											filters.timeRange === 'month'
												? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
												: 'bg-gradient-to-br from-emerald-500/10 to-pink-500/10 dark:from-emerald-500/20 dark:to-pink-500/20 group-hover:from-emerald-500/20 group-hover:to-pink-500/20',
										)}
									/>
									<div className="relative">
										<div className="flex items-center justify-between mb-3">
											<div
												className={cn(
													'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
													filters.timeRange === 'month'
														? 'bg-white/20'
														: 'bg-emerald-500/20 group-hover:bg-emerald-500/30',
												)}
											>
												<TrendingUp
													className={cn(
														'w-5 h-5 transition-colors',
														filters.timeRange === 'month'
															? 'text-white'
															: 'text-emerald-600 dark:text-emerald-400',
													)}
												/>
											</div>
											{filters.timeRange === 'month' && (
												<div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
													<Check className="w-4 h-4 text-white" />
												</div>
											)}
										</div>
										<p
											className={cn(
												'text-3xl font-bold mb-1 transition-colors',
												filters.timeRange === 'month'
													? 'text-white'
													: 'text-gray-900 dark:text-white',
											)}
										>
											{stats.byPeriod.month}
										</p>
										<p
											className={cn(
												'text-sm font-medium transition-colors',
												filters.timeRange === 'month'
													? 'text-white/80'
													: 'text-gray-500 dark:text-gray-400',
											)}
										>
											Mês
										</p>
									</div>
								</button>
							</div>
						</section>
					)}

					{/* Filtros de Status - Pills Design */}
					{stats && (
						<section className="space-y-4">
							<div className="flex items-center gap-2">
								<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
									<MessageCircle className="w-4 h-4 text-white" />
								</div>
								<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
									Status das Conversas
								</h3>
							</div>

							<div className="flex gap-3">
								{/* Não Lidas */}
								<button
									onClick={() =>
										onFiltersChange({
											...filters,
											hasUnread: !filters.hasUnread,
										})
									}
									className={cn(
										'flex-1 flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300',
										filters.hasUnread
											? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/25'
											: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-rose-300 dark:hover:border-rose-700 hover:shadow-md',
									)}
								>
									<div className="flex items-center gap-3">
										<div
											className={cn(
												'w-3 h-3 rounded-full',
												filters.hasUnread
													? 'bg-white animate-pulse'
													: 'bg-rose-500',
											)}
										/>
										<span className="font-medium">Não Lidas</span>
									</div>
									<span
										className={cn(
											'text-lg font-bold',
											filters.hasUnread
												? 'text-white'
												: 'text-rose-600 dark:text-rose-400',
										)}
									>
										{stats.unread}
									</span>
								</button>

								{/* Fixadas */}
								<button
									onClick={() =>
										onFiltersChange({ ...filters, isPinned: !filters.isPinned })
									}
									className={cn(
										'flex-1 flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300',
										filters.isPinned
											? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25'
											: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-md',
									)}
								>
									<div className="flex items-center gap-3">
										<Pin
											className={cn(
												'w-4 h-4',
												filters.isPinned ? 'text-white' : 'text-amber-500',
											)}
										/>
										<span className="font-medium">Fixadas</span>
									</div>
									<span
										className={cn(
											'text-lg font-bold',
											filters.isPinned
												? 'text-white'
												: 'text-amber-600 dark:text-amber-400',
										)}
									>
										{stats.pinned}
									</span>
								</button>
							</div>
						</section>
					)}

					{/* Filtros por Lead Step - Cards Modernos */}
					{stats && (
						<section className="space-y-4">
							<div className="flex items-center gap-2">
								<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
									<Tag className="w-4 h-4 text-white" />
								</div>
								<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
									Etapa do Lead
								</h3>
							</div>

							<div className="space-y-2">
								{availableLeadSteps.map((step) => {
									const count = stats.leadSteps[step.value] || 0;
									const isSelected = filters.leadSteps.includes(step.value);
									const Icon = step.icon;

									// Cores específicas por etapa
									const iconColors = {
										'Atendimento Inicial': {
											selected: 'text-white',
											unselected: 'text-blue-600 dark:text-blue-400',
											bg: 'bg-blue-500/10 dark:bg-blue-500/20',
											gradient: 'from-blue-500 to-blue-600',
											shadow: 'shadow-blue-500/25',
										},
										'Atendimento Informativo': {
											selected: 'text-white',
											unselected: 'text-amber-600 dark:text-amber-400',
											bg: 'bg-amber-500/10 dark:bg-amber-500/20',
											gradient: 'from-amber-500 to-orange-500',
											shadow: 'shadow-amber-500/25',
										},
										Venda: {
											selected: 'text-white',
											unselected: 'text-emerald-600 dark:text-emerald-400',
											bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
											gradient: 'from-emerald-500 to-green-600',
											shadow: 'shadow-emerald-500/25',
										},
									};

									const colors =
										iconColors[step.value as keyof typeof iconColors] ||
										iconColors['Atendimento Inicial'];

									return (
										<button
											key={step.value}
											onClick={() => toggleLeadStep(step.value)}
											className={cn(
												'w-full flex items-center justify-between p-4 rounded-xl transition-all duration-300',
												isSelected
													? `bg-gradient-to-r ${step.gradient} text-white shadow-lg ${colors.shadow}`
													: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-md hover:scale-[1.01]',
											)}
										>
											<div className="flex items-center gap-4">
												<div
													className={cn(
														'w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg',
														isSelected
															? 'bg-white/20 backdrop-blur-sm scale-110'
															: `${colors.bg} ${colors.shadow} hover:scale-105`,
													)}
												>
													<Icon
														className={cn(
															'w-7 h-7 transition-all duration-300',
															isSelected ? colors.selected : colors.unselected,
														)}
													/>
												</div>
												<div className="text-left flex-1">
													<span
														className={cn(
															'font-bold text-base block mb-1',
															isSelected
																? 'text-white'
																: 'text-gray-900 dark:text-white',
														)}
													>
														{step.label}
													</span>
													<span
														className={cn(
															'text-sm font-medium',
															isSelected
																? 'text-white/80'
																: 'text-gray-500 dark:text-gray-400',
														)}
													>
														{count.toLocaleString('pt-BR')} conversa
														{count !== 1 ? 's' : ''}
													</span>
												</div>
											</div>
											<div
												className={cn(
													'w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300',
													isSelected
														? 'bg-white/20 backdrop-blur-sm'
														: 'border-2 border-gray-300 dark:border-gray-600 hover:border-emerald-400',
												)}
											>
												{isSelected && <Check className="w-4 h-4 text-white" />}
											</div>
										</button>
									);
								})}

								{/* Sem Etapa */}
								<button
									onClick={() =>
										onFiltersChange({
											...filters,
											noLeadStep: !filters.noLeadStep,
										})
									}
									className={cn(
										'w-full flex items-center justify-between p-4 rounded-xl transition-all duration-300',
										filters.noLeadStep
											? 'bg-gradient-to-r from-gray-600 to-gray-700 text-white shadow-lg'
											: 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-md hover:scale-[1.01]',
									)}
								>
									<div className="flex items-center gap-3">
										<div
											className={cn(
												'w-10 h-10 rounded-xl flex items-center justify-center',
												filters.noLeadStep
													? 'bg-white/20'
													: 'bg-gray-200 dark:bg-gray-700',
											)}
										>
											<Tag
												className={cn(
													'w-5 h-5',
													filters.noLeadStep
														? 'text-white'
														: 'text-gray-500 dark:text-gray-400',
												)}
											/>
										</div>
										<div className="text-left">
											<span
												className={cn(
													'font-semibold block',
													filters.noLeadStep
														? 'text-white'
														: 'text-gray-900 dark:text-white',
												)}
											>
												Sem etapa definida
											</span>
											<span
												className={cn(
													'text-xs',
													filters.noLeadStep
														? 'text-white/70'
														: 'text-gray-500 dark:text-gray-400',
												)}
											>
												{stats.leadSteps['Sem etapa'] || 0} conversa
												{(stats.leadSteps['Sem etapa'] || 0) !== 1 ? 's' : ''}
											</span>
										</div>
									</div>
									<div
										className={cn(
											'w-6 h-6 rounded-full flex items-center justify-center transition-all',
											filters.noLeadStep
												? 'bg-white/20'
												: 'border-2 border-gray-300 dark:border-gray-600',
										)}
									>
										{filters.noLeadStep && (
											<Check className="w-4 h-4 text-white" />
										)}
									</div>
								</button>
							</div>
						</section>
					)}

					{/* Filtros por Atendente */}
					{stats && (
						<section className="space-y-4">
							<div className="flex items-center gap-2">
								<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
									<Users className="w-4 h-4 text-white" />
								</div>
								<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
									Atendente
								</h3>
							</div>

							<div className="space-y-2 max-h-64 overflow-y-auto pr-1">
								{/* Agente IA - Destaque Especial */}
								<button
									onClick={() => toggleAttendant('ia')}
									className={cn(
										'w-full flex items-center justify-between p-4 rounded-xl transition-all duration-300',
										filters.attendants.includes('ia')
											? 'bg-gradient-to-r from-emerald-600 to-lime-600 text-white shadow-lg shadow-emerald-500/25'
											: 'bg-gradient-to-r from-emerald-50 to-lime-50 dark:from-emerald-900/30 dark:to-lime-900/30 border border-emerald-200 dark:border-emerald-800 hover:shadow-md',
									)}
								>
									<div className="flex items-center gap-3">
										<div
											className={cn(
												'w-10 h-10 rounded-xl flex items-center justify-center',
												filters.attendants.includes('ia')
													? 'bg-white/20'
													: 'bg-emerald-500/20',
											)}
										>
											<Bot
												className={cn(
													'w-5 h-5',
													filters.attendants.includes('ia')
														? 'text-white'
														: 'text-emerald-600 dark:text-emerald-400',
												)}
											/>
										</div>
										<div className="text-left">
											<span
												className={cn(
													'font-semibold block',
													filters.attendants.includes('ia')
														? 'text-white'
														: 'text-emerald-700 dark:text-emerald-300',
												)}
											>
												Agente IA
											</span>
											<span
												className={cn(
													'text-xs',
													filters.attendants.includes('ia')
														? 'text-white/70'
														: 'text-emerald-500 dark:text-emerald-400',
												)}
											>
												Atendimento automático
											</span>
										</div>
									</div>
									<div className="flex items-center gap-2">
										<span
											className={cn(
												'text-lg font-bold',
												filters.attendants.includes('ia')
													? 'text-white'
													: 'text-emerald-600 dark:text-emerald-400',
											)}
										>
											{stats.attendants.ia?.count || stats.ia || 0}
										</span>
										<div
											className={cn(
												'w-6 h-6 rounded-full flex items-center justify-center',
												filters.attendants.includes('ia')
													? 'bg-white/20'
													: 'border-2 border-emerald-300 dark:border-emerald-600',
											)}
										>
											{filters.attendants.includes('ia') && (
												<Check className="w-4 h-4 text-white" />
											)}
										</div>
									</div>
								</button>

								{/* Atendentes Humanos */}
								{users.map((user, index) => {
									const userStats = stats.attendants[user.id];
									const count = userStats?.count || 0;
									const isSelected = filters.attendants.includes(user.id);

									// Cores alternadas para os atendentes
									const colors = [
										{
											bg: 'from-blue-500 to-cyan-500',
											light: 'bg-blue-500/10 dark:bg-blue-500/20',
											text: 'text-blue-600 dark:text-blue-400',
										},
										{
											bg: 'from-emerald-500 to-teal-500',
											light: 'bg-emerald-500/10 dark:bg-emerald-500/20',
											text: 'text-emerald-600 dark:text-emerald-400',
										},
										{
											bg: 'from-orange-500 to-amber-500',
											light: 'bg-orange-500/10 dark:bg-orange-500/20',
											text: 'text-orange-600 dark:text-orange-400',
										},
										{
											bg: 'from-pink-500 to-rose-500',
											light: 'bg-pink-500/10 dark:bg-pink-500/20',
											text: 'text-pink-600 dark:text-pink-400',
										},
									];
									const color = colors[index % colors.length];

									return (
										<button
											key={user.id}
											onClick={() => toggleAttendant(user.id)}
											className={cn(
												'w-full flex items-center justify-between p-3 rounded-xl transition-all duration-300',
												isSelected
													? `bg-gradient-to-r ${color.bg} text-white shadow-md`
													: `bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-md`,
											)}
										>
											<div className="flex items-center gap-3">
												<div
													className={cn(
														'w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold',
														isSelected
															? 'bg-white/20 text-white'
															: `${color.light} ${color.text}`,
													)}
												>
													{user.nome.charAt(0).toUpperCase()}
												</div>
												<span
													className={cn(
														'font-medium text-sm',
														isSelected
															? 'text-white'
															: 'text-gray-700 dark:text-gray-300',
													)}
												>
													{user.nome}
												</span>
											</div>
											<div className="flex items-center gap-2">
												<span
													className={cn(
														'font-semibold text-sm',
														isSelected ? 'text-white' : color.text,
													)}
												>
													{count}
												</span>
												<div
													className={cn(
														'w-5 h-5 rounded-full flex items-center justify-center transition-all',
														isSelected
															? 'bg-white/20'
															: 'border-2 border-gray-300 dark:border-gray-600',
													)}
												>
													{isSelected && (
														<Check className="w-3 h-3 text-white" />
													)}
												</div>
											</div>
										</button>
									);
								})}
							</div>
						</section>
					)}

					{/* Período Personalizado */}
					<section className="space-y-4">
						<div className="flex items-center gap-2">
							<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
								<CalendarDays className="w-4 h-4 text-white" />
							</div>
							<h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
								Período Personalizado
							</h3>
						</div>

						<div className="flex gap-2">
							<Popover>
								<PopoverTrigger asChild>
									<Button
										variant="outline"
										className={cn(
											'flex-1 justify-start text-left font-normal h-12 rounded-xl border-2 transition-all',
											filters.dateFrom
												? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
												: 'hover:border-emerald-300 dark:hover:border-emerald-700',
										)}
									>
										<Calendar className="mr-2 h-4 w-4 text-emerald-500" />
										{filters.dateFrom
											? format(filters.dateFrom, 'dd/MM/yyyy', { locale: ptBR })
											: 'Data inicial'}
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-auto p-0" align="start">
									<CalendarComponent
										mode="single"
										selected={filters.dateFrom || undefined}
										onSelect={(date) =>
											onFiltersChange({
												...filters,
												dateFrom: date || null,
												timeRange: null,
											})
										}
										initialFocus
										locale={ptBR}
									/>
								</PopoverContent>
							</Popover>

							<Popover>
								<PopoverTrigger asChild>
									<Button
										variant="outline"
										className={cn(
											'flex-1 justify-start text-left font-normal h-12 rounded-xl border-2 transition-all',
											filters.dateTo
												? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
												: 'hover:border-emerald-300 dark:hover:border-emerald-700',
										)}
									>
										<Calendar className="mr-2 h-4 w-4 text-emerald-500" />
										{filters.dateTo
											? format(filters.dateTo, 'dd/MM/yyyy', { locale: ptBR })
											: 'Data final'}
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-auto p-0" align="start">
									<CalendarComponent
										mode="single"
										selected={filters.dateTo || undefined}
										onSelect={(date) =>
											onFiltersChange({
												...filters,
												dateTo: date || null,
												timeRange: null,
											})
										}
										initialFocus
										locale={ptBR}
									/>
								</PopoverContent>
							</Popover>
						</div>

						{(filters.dateFrom || filters.dateTo) && (
							<Button
								variant="ghost"
								size="sm"
								className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
								onClick={() =>
									onFiltersChange({
										...filters,
										dateFrom: null,
										dateTo: null,
									})
								}
							>
								<X className="w-3 h-3 mr-1" />
								Limpar datas
							</Button>
						)}
					</section>

					{/* Card de Total - Design Premium */}
					{stats && (
						<section className="mt-8">
							<div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 to-gray-800 dark:from-gray-800 dark:to-gray-900 p-6">
								<div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/20 to-pink-500/20 rounded-full blur-3xl" />
								<div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-full blur-2xl" />

								<div className="relative flex items-center justify-between">
									<div>
										<p className="text-sm text-gray-400 mb-1">
											Total de Conversas
										</p>
										<p className="text-4xl font-bold text-white">
											{stats.total.toLocaleString('pt-BR')}
										</p>
										<p className="text-xs text-gray-500 mt-2">
											Em toda a base de dados
										</p>
									</div>
									<div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
										<MessageCircle className="w-8 h-8 text-white" />
									</div>
								</div>
							</div>
						</section>
					)}
				</div>
			</div>
		</div>
	);
}
