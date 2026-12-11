'use client';

import {
	CheckCircle2,
	Clock,
	Lock,
	Map as MapIcon,
	Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useEstoque } from '@/components/estoque-context';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PLAN_LABELS, type PlanType } from '@/lib/plan-features';
import { SIDEBAR_GROUPS, SIDEBAR_MENU_ITEMS } from '@/lib/sidebar-config';

type ModuleStatus = 'configured' | 'pending' | 'locked';

function getModuleStatus(
	componentId: string,
	canAccess: boolean,
	contextData: Record<string, unknown>,
): ModuleStatus {
	if (!canAccess) return 'locked';

	const dataMap: Record<string, string> = {
		estoque: 'produtos',
		'estoque-loja': 'lojas',
		vendas: 'pedidos',
		perdas: 'perdas',
		custos: 'custos',
		financeiro: 'transacoes',
		rh: 'usuarios',
	};

	const key = dataMap[componentId];
	if (key) {
		const value = contextData[key];
		if (Array.isArray(value) && value.length > 0) return 'configured';
		return 'pending';
	}

	// Modules without data checks (tools, AI, etc.) are considered "configured" if accessible
	return 'configured';
}

const STATUS_CONFIG = {
	configured: {
		label: 'Configurado',
		icon: CheckCircle2,
		badgeClass:
			'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400',
		cardBorder: 'border-emerald-200 dark:border-emerald-800',
	},
	pending: {
		label: 'Pendente',
		icon: Clock,
		badgeClass:
			'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400',
		cardBorder: 'border-amber-200 dark:border-amber-800',
	},
	locked: {
		label: 'Bloqueado',
		icon: Lock,
		badgeClass: 'border-muted bg-muted/50 text-muted-foreground',
		cardBorder: 'border-muted opacity-60',
	},
};

export function SystemMap() {
	const {
		produtos,
		pedidos,
		perdas,
		custos,
		transacoes,
		contasBancarias,
		usuarios,
		lojas,
		company,
		canAccessByPlan,
	} = useEstoque();
	const { setActiveComponent } = useNavigation();
	const [search, setSearch] = useState('');

	const contextData: Record<string, unknown> = {
		produtos,
		pedidos,
		perdas,
		custos,
		transacoes,
		contasBancarias,
		usuarios,
		lojas: lojas ?? [],
	};

	const plan = (company?.plan?.toUpperCase() ?? 'PRATA') as PlanType;

	const groupedModules = useMemo(() => {
		const searchLower = search.toLowerCase();
		return SIDEBAR_GROUPS.map((group) => {
			const items = SIDEBAR_MENU_ITEMS.filter(
				(item) =>
					item.group === group.id &&
					item.component !== 'dashboard' &&
					item.component !== 'controle-plano' &&
					(search === '' ||
						item.title.toLowerCase().includes(searchLower) ||
						item.description?.toLowerCase().includes(searchLower)),
			).map((item) => ({
				...item,
				status: getModuleStatus(
					item.component,
					canAccessByPlan(item.component),
					contextData,
				),
			}));
			return { group, items };
		}).filter((g) => g.items.length > 0);
	}, [search, canAccessByPlan, contextData]);

	const stats = useMemo(() => {
		let configured = 0;
		let pending = 0;
		let locked = 0;
		for (const g of groupedModules) {
			for (const item of g.items) {
				if (item.status === 'configured') configured++;
				else if (item.status === 'pending') pending++;
				else locked++;
			}
		}
		return {
			configured,
			pending,
			locked,
			total: configured + pending + locked,
		};
	}, [groupedModules]);

	return (
		<div className="space-y-6 w-full">
			{/* Header */}
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-center gap-3">
					<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
						<MapIcon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
					</div>
					<div>
						<h2 className="text-xl font-bold">Mapa do Sistema</h2>
						<p className="text-sm text-muted-foreground">
							Visão geral de todos os módulos — Plano{' '}
							<Badge variant="secondary" className="text-xs">
								{PLAN_LABELS[plan]}
							</Badge>
						</p>
					</div>
				</div>
				<div className="relative w-full sm:w-64">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						placeholder="Buscar módulo..."
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						className="pl-9"
					/>
				</div>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-3 gap-3">
				<div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-950/20">
					<CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
					<div>
						<p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
							{stats.configured}
						</p>
						<p className="text-xs text-muted-foreground">Configurados</p>
					</div>
				</div>
				<div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 dark:border-amber-800 dark:bg-amber-950/20">
					<Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
					<div>
						<p className="text-lg font-bold text-amber-700 dark:text-amber-400">
							{stats.pending}
						</p>
						<p className="text-xs text-muted-foreground">Pendentes</p>
					</div>
				</div>
				<div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-4 py-3">
					<Lock className="h-5 w-5 text-muted-foreground" />
					<div>
						<p className="text-lg font-bold text-muted-foreground">
							{stats.locked}
						</p>
						<p className="text-xs text-muted-foreground">Bloqueados</p>
					</div>
				</div>
			</div>

			{/* Module grid by group */}
			<div className="space-y-6">
				{groupedModules.map(({ group, items }) => {
					const GroupIcon = group.icon;
					return (
						<div key={group.id}>
							<div className="mb-3 flex items-center gap-2">
								<GroupIcon className="h-4 w-4 text-muted-foreground" />
								<h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
									{group.label}
								</h3>
							</div>
							<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
								{items.map((item) => {
									const Icon = item.icon;
									const statusCfg = STATUS_CONFIG[item.status];
									const StatusIcon = statusCfg.icon;

									return (
										<button
											key={item.component}
											type="button"
											onClick={() => {
												if (item.status !== 'locked') {
													setActiveComponent(item.component);
												}
											}}
											disabled={item.status === 'locked'}
											className={`group flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${statusCfg.cardBorder} ${
												item.status !== 'locked'
													? 'hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer'
													: 'cursor-not-allowed'
											}`}
										>
											<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/50">
												<Icon className="h-5 w-5 text-foreground/70" />
											</div>
											<div className="min-w-0 flex-1">
												<div className="flex items-center gap-2">
													<span className="font-medium text-sm truncate">
														{item.title}
													</span>
													{item.badge && item.status !== 'locked' && (
														<Badge
															variant="secondary"
															className="text-[10px] px-1.5 py-0"
														>
															{item.badge}
														</Badge>
													)}
												</div>
												<p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
													{item.description}
												</p>
												<div className="mt-2">
													<span
														className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusCfg.badgeClass}`}
													>
														<StatusIcon className="h-3 w-3" />
														{statusCfg.label}
													</span>
												</div>
											</div>
										</button>
									);
								})}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
