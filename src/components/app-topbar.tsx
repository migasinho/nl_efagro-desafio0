'use client';

import {
	ChevronDown,
	ChevronRight,
	Eye,
	Lock,
	Menu,
	Pin,
	Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/auth-context';
import type { ModeloPermissoes } from '@/components/estoque-context';
import { useEstoque } from '@/components/estoque-context';
import { ModuleDetailModal } from '@/components/module-detail-modal';
import { useNavigation } from '@/components/navigation-context';
import {
	ENFEITE_LOGO_LARGA,
	EnfeiteLogo,
} from '@/components/temas-datas/enfeite-logo';
import { EnfeiteMenu } from '@/components/temas-datas/enfeite-menu';
import { FaixaTema } from '@/components/temas-datas/faixa-tema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '@/components/ui/tooltip';
import { TopBar, TopBarDivider, TopBarSection } from '@/components/ui/topbar';
import { UserMenu } from '@/components/user-menu';
import { useCompanyLogo } from '@/hooks/use-company-logo';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSidebarPreferences } from '@/hooks/use-sidebar-preferences';
import { COMPANY_NAME } from '@/lib/company';
import {
	getRequiredPlanFor,
	hasPlanOrAbove,
	type PlanType,
} from '@/lib/plan-features';
import { isStepComplete, SETUP_STEPS } from '@/lib/setup-checklist-config';
import type { SidebarMenuItemDef } from '@/lib/sidebar-config';
import {
	applySidebarPreferences,
	getGroupIcon,
	getGroupLabel,
	getPinnedItems,
} from '@/lib/sidebar-config';
import { cn } from '@/lib/utils';

function PlanBadge({
	planLabel,
	requiredPlan,
}: {
	planLabel: string;
	requiredPlan: string;
}) {
	const planStyles: Record<string, string> = {
		PRATA:
			'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-600',
		OURO: 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-600',
		PLATINA:
			'bg-emerald-100 text-emerald-700 border-emerald-400 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-600 font-semibold',
	};
	return (
		<Badge
			variant="outline"
			className={cn(
				'text-[10px] px-1.5 py-0 h-4 shrink-0 rounded-md border font-medium',
				planStyles[requiredPlan] ?? planStyles.PRATA,
			)}
		>
			Plano {planLabel}
		</Badge>
	);
}

function hasPermissionFor(
	component: string,
	permissoesUsuario: ModeloPermissoes | null,
	user: { email?: string } | null,
): boolean {
	switch (component) {
		case 'guia':
			return true;
		case 'agenda':
			return true;
		case 'dashboard':
			return permissoesUsuario?.dashboard?.canView ?? false;
		case 'estoque':
			return permissoesUsuario?.estoque?.canView ?? false;
		case 'estoque-loja':
			return (
				permissoesUsuario?.estoqueLoja?.canAdmin ??
				permissoesUsuario?.estoque?.canAdmin ??
				false
			);
		case 'vendas':
			return permissoesUsuario?.vendas?.canView ?? false;
		case 'perdas':
			return permissoesUsuario?.perdas?.canView ?? false;
		case 'custos':
			return permissoesUsuario?.custos?.canView ?? false;
		case 'rh':
			return permissoesUsuario?.rh?.canView ?? false;
		case 'financeiro':
			return permissoesUsuario?.financeiro?.canView ?? false;
		case 'omni':
			return permissoesUsuario?.omni?.canView ?? false;
		case 'gerenciamento':
			return permissoesUsuario?.configuracoes?.canView ?? false;
		case 'nfes-emitidas':
			return permissoesUsuario?.configuracoes?.canAdmin ?? false;
		case 'relatorios':
			return permissoesUsuario?.relatorios?.canView ?? false;
		case 'ia-completa':
			return true;
		case 'ia-previsoes':
			return permissoesUsuario?.aiprevias?.canView ?? false;
		case 'editor-canva':
		case 'arquivos':
			return true;
		case 'personalizacao-loja':
			return (
				(permissoesUsuario?.configuracoes?.canView ||
					user?.email?.toLowerCase() === 'maysa@metalaser.com') ??
				false
			);
		case 'controle-plano':
			return true;
		case 'profissao-laser':
			return true;
		case 'ecommerce':
			return permissoesUsuario?.ecommerce?.canView ?? false;
		// Módulos do sistema agro
		case 'lotes':
			return permissoesUsuario?.estoque?.canView ?? true;
		case 'clientes':
		case 'cadastros':
			return permissoesUsuario?.configuracoes?.canView ?? true;
		case 'faturas':
		case 'contas-receber':
			return permissoesUsuario?.financeiro?.canView ?? true;
		default:
			return false;
	}
}

interface TopBarItemProps {
	item: SidebarMenuItemDef;
	activeComponent: string;
	setActiveComponent: (c: string) => void;
	setModuleDetailId: (c: string | null) => void;
	permissoesUsuario: ModeloPermissoes | null;
	user: { email?: string } | null;
	canAccessByPlan: (c: string) => boolean;
	getTooltipForLockedModule: (c: string) => string;
	compact?: boolean;
	isOnlyProfissao?: boolean;
}

function TopBarItem({
	item,
	activeComponent,
	setActiveComponent,
	setModuleDetailId,
	permissoesUsuario,
	user,
	canAccessByPlan,
	getTooltipForLockedModule,
	compact = false,
	isOnlyProfissao = false,
}: TopBarItemProps) {
	const hasPlanAccess = canAccessByPlan(item.component);
	const hasPermission = hasPermissionFor(
		item.component,
		permissoesUsuario,
		user,
	);
	const isLocked = !hasPlanAccess || !hasPermission;
	const lockedByPlan = isLocked && !hasPlanAccess;
	const isActive = !isLocked && activeComponent === item.component;
	const tooltipText = !hasPlanAccess
		? getTooltipForLockedModule(item.component)
		: !hasPermission
			? 'Sem permissão para acessar este módulo.'
			: item.title;

	const baseClasses = cn(
		'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all duration-200',
		compact && 'px-2 py-1 text-xs',
	);

	if (lockedByPlan) {
		const planInfo = getRequiredPlanFor(item.component);
		const handleLockedClick = () => {
			if (isOnlyProfissao) {
				setActiveComponent(item.component);
			} else {
				setModuleDetailId(item.component);
			}
		};
		return (
			<button
				type="button"
				onClick={handleLockedClick}
				title={tooltipText}
				className={cn(
					baseClasses,
					'opacity-90 text-muted-foreground hover:bg-muted/40 cursor-pointer',
				)}
			>
				<item.icon className="h-4 w-4 shrink-0 opacity-40" />
				{!compact && (
					<>
						<Lock className="h-3 w-3 shrink-0 opacity-40" />
						<span className="truncate">{item.title}</span>
						{planInfo && (
							<PlanBadge
								planLabel={planInfo.planLabel}
								requiredPlan={planInfo.requiredPlan}
							/>
						)}
					</>
				)}
			</button>
		);
	}

	if (isLocked) {
		return (
			<button
				type="button"
				onClick={() => setModuleDetailId(item.component)}
				title={tooltipText}
				className={cn(
					baseClasses,
					'opacity-50 text-muted-foreground hover:bg-muted/40 cursor-pointer',
				)}
			>
				<item.icon className="h-4 w-4 shrink-0" />
				{!compact && (
					<>
						<Lock className="h-3 w-3 shrink-0 opacity-50" />
						<span className="truncate">{item.title}</span>
					</>
				)}
			</button>
		);
	}

	return (
		<button
			type="button"
			onClick={() => setActiveComponent(item.component)}
			title={tooltipText}
			className={cn(
				baseClasses,
				isActive
					? 'bg-gradient-to-r from-emerald-100 to-lime-50 text-emerald-700 dark:from-emerald-950/60 dark:to-lime-900/30 dark:text-emerald-300'
					: 'text-foreground hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-300',
			)}
		>
			<item.icon className="h-4 w-4 shrink-0" />
			{!compact && (
				<span className="truncate flex items-center gap-1.5">
					{item.title}
					{item.badge && (
						<Badge
							variant={item.badge === 'Novo' ? 'default' : 'secondary'}
							className={cn(
								'text-[9px] px-1.5 py-0 h-3.5 shrink-0 rounded-full',
								item.badge === 'Novo' &&
									'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300',
								item.badge === 'IA' &&
									'bg-lime-100 dark:bg-lime-900/60 text-lime-600 dark:text-lime-300',
								item.badge === 'Popular' &&
									'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300',
							)}
						>
							{item.badge === 'IA' && (
								<Sparkles className="w-2 h-2 mr-0.5 inline" />
							)}
							{item.badge}
						</Badge>
					)}
				</span>
			)}
		</button>
	);
}

function MobileMenuItem({
	item,
	activeComponent,
	setActiveComponent,
	setModuleDetailId,
	permissoesUsuario,
	user,
	canAccessByPlan,
	getTooltipForLockedModule,
	onSelect,
	isOnlyProfissao = false,
}: TopBarItemProps & { onSelect?: () => void }) {
	const hasPlanAccess = canAccessByPlan(item.component);
	const hasPermission = hasPermissionFor(
		item.component,
		permissoesUsuario,
		user,
	);
	const isLocked = !hasPlanAccess || !hasPermission;
	const lockedByPlan = isLocked && !hasPlanAccess;
	const isActive = !isLocked && activeComponent === item.component;
	const tooltipText = !hasPlanAccess
		? getTooltipForLockedModule(item.component)
		: !hasPermission
			? 'Sem permissão para acessar este módulo.'
			: item.title;

	const handleClick = () => {
		if (lockedByPlan && isOnlyProfissao) {
			setActiveComponent(item.component);
		} else if (lockedByPlan || isLocked) {
			setModuleDetailId(item.component);
		} else {
			setActiveComponent(item.component);
		}
		onSelect?.();
	};

	const planInfo = lockedByPlan ? getRequiredPlanFor(item.component) : null;

	return (
		<button
			type="button"
			onClick={handleClick}
			title={tooltipText}
			className={cn(
				'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200',
				isLocked && 'opacity-90 text-muted-foreground',
				!isLocked &&
					isActive &&
					'bg-gradient-to-r from-emerald-100 to-lime-50 text-emerald-700 dark:from-emerald-950/60 dark:to-lime-900/30 dark:text-emerald-300',
				!isLocked &&
					!isActive &&
					'text-foreground hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30',
			)}
		>
			<item.icon className="h-4 w-4 shrink-0" />
			{lockedByPlan && <Lock className="h-3 w-3 shrink-0 opacity-40" />}
			<span className="flex-1 truncate font-medium">{item.title}</span>
			{lockedByPlan && planInfo && (
				<PlanBadge
					planLabel={planInfo.planLabel}
					requiredPlan={planInfo.requiredPlan}
				/>
			)}
			{item.badge && !isLocked && (
				<Badge
					variant="secondary"
					className="text-[9px] px-1.5 py-0 h-3.5 rounded-full"
				>
					{item.badge}
				</Badge>
			)}
			{(lockedByPlan || isLocked) && (
				<Button
					size="sm"
					variant="ghost"
					className="h-6 text-xs shrink-0"
					onClick={(e) => {
						e.stopPropagation();
						setModuleDetailId(item.component);
						onSelect?.();
					}}
				>
					<Eye className="h-3 w-3 mr-1" />
					Ver
				</Button>
			)}
		</button>
	);
}

export function AppTopBar() {
	const { activeComponent, setActiveComponent } = useNavigation();
	const { user } = useAuth();
	const { logoUrl: companyLogoUrl } = useCompanyLogo();
	const {
		company,
		permissoesUsuario,
		canAccessByPlan,
		getTooltipForLockedModule,
		isOnlyProfissao,
		produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
	} = useEstoque();
	const { preferences, updatePreferences } = useSidebarPreferences();
	const { openMobile, setOpenMobile } = useSidebar();
	const isMobile = useIsMobile();
	const [moduleDetailId, setModuleDetailId] = useState<string | null>(null);
	const [mounted, setMounted] = useState(false);

	// Evita hydration mismatch: Radix UI gera IDs diferentes entre servidor e cliente (React 19+)
	useEffect(() => setMounted(true), []);

	const groupsWithItems = useMemo(
		() => applySidebarPreferences(preferences),
		[preferences],
	);
	const pinnedItems = useMemo(() => getPinnedItems(preferences), [preferences]);

	const isGroupExpanded = (groupId: string) => {
		const list = preferences.expandedGroups;
		if (list === undefined || list === null) return true;
		return list.includes(groupId);
	};

	const toggleGroup = (groupId: string) => {
		const allIds = groupsWithItems.map((g) => g.groupId);
		const current = preferences.expandedGroups ?? allIds;
		const next = current.includes(groupId)
			? current.filter((g) => g !== groupId)
			: [...current, groupId];
		updatePreferences({ ...preferences, expandedGroups: next });
	};

	const companyName = company?.name ?? COMPANY_NAME;

	const setupProgress = useMemo(() => {
		const plan = (company?.plan?.toUpperCase() ?? 'PRATA') as PlanType;
		const ctxData: Record<string, unknown> = {
			produtos,
			pedidos,
			custos,
			contasBancarias,
			transacoes,
			usuarios,
			omni: false,
			arquivos: false,
		};
		const visible = SETUP_STEPS.filter(
			(s) => !s.requiredPlan || hasPlanOrAbove(plan, s.requiredPlan),
		);
		const completed = visible.filter((s) =>
			isStepComplete(s.checkKey, ctxData),
		).length;
		const total = visible.length;
		const percent = total > 0 ? Math.round((completed / total) * 100) : 100;
		return { completed, total, percent, allDone: completed === total };
	}, [
		company?.plan,
		produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
	]);

	const topBarContent = (
		<TooltipProvider delayDuration={200}>
			{/* Logo + Nome - esquerda */}
			<TopBarSection className="shrink-0 pl-2 md:pl-4">
				<div className="flex items-center gap-2.5">
					<div className="relative shrink-0">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						{/* biome-ignore lint/performance/noImgElement: URL dinâmica (Vercel Blob), sem largura/altura fixa garantida */}
						<img
							src={companyLogoUrl || '/images/fraga-legumes-logo.png'}
							alt={`logo ${companyName}`}
							width={62}
							height={42}
							className="h-10 w-auto max-w-[7rem] object-contain object-left dark:rounded-md dark:bg-white/90 dark:px-1 dark:py-0.5"
						/>
						<EnfeiteLogo className={ENFEITE_LOGO_LARGA} />
					</div>
					<div className="hidden xl:block min-w-0">
						<p className="font-semibold text-sm text-foreground truncate">
							{companyName}
						</p>
						<p className="text-[10px] text-emerald-500 dark:text-emerald-400 truncate">
							Hortifrúti · Gestão
						</p>
					</div>
					{/* Indicador de configuração */}
					{!setupProgress.allDone && (
						<button
							type="button"
							onClick={() => setActiveComponent('dashboard')}
							className="hidden 2xl:flex items-center gap-1.5 rounded-lg border border-emerald-300/50 bg-emerald-500/10 px-2 py-1 transition-all hover:bg-emerald-500/20 hover:border-emerald-400/70 dark:border-emerald-700/50 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20"
							title={`${setupProgress.completed} de ${setupProgress.total} passos concluídos`}
						>
							<div className="relative h-5 w-5">
								<svg className="h-5 w-5 -rotate-90" viewBox="0 0 20 20">
									<circle
										cx="10"
										cy="10"
										r="8"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										className="text-emerald-300/40 dark:text-emerald-700/60"
									/>
									<circle
										cx="10"
										cy="10"
										r="8"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeDasharray={`${(setupProgress.percent / 100) * 50.265} 50.265`}
										className="text-emerald-500 dark:text-emerald-400"
									/>
								</svg>
							</div>
							<span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
								{setupProgress.percent}%
							</span>
						</button>
					)}
				</div>
			</TopBarSection>

			{/* Navegação centralizada - centro */}
			<TopBarSection className="hidden md:flex flex-1 justify-center items-center gap-1 min-w-0 overflow-hidden">
				<TopBarDivider />
				{/* Acesso rápido (pinned) */}
				{pinnedItems.length > 0 && (
					<>
						<div className="flex flex-nowrap shrink-0 items-center gap-0.5">
							{pinnedItems.map((item) => (
								<TopBarItem
									key={item.component}
									item={item}
									activeComponent={activeComponent}
									setActiveComponent={setActiveComponent}
									setModuleDetailId={setModuleDetailId}
									permissoesUsuario={permissoesUsuario}
									user={user}
									canAccessByPlan={canAccessByPlan}
									getTooltipForLockedModule={getTooltipForLockedModule}
									isOnlyProfissao={isOnlyProfissao}
									compact
								/>
							))}
						</div>
						<TopBarDivider />
					</>
				)}
				{/* Grupos como dropdowns - renderizado apenas após mount para evitar hydration mismatch (Radix IDs) */}
				<div className="flex flex-nowrap items-center justify-center gap-0.5 min-w-0">
					{groupsWithItems.map(({ groupId, items }) => {
						const GroupIcon = getGroupIcon(groupId);
						const label = getGroupLabel(groupId);
						const hasActiveItem = items.some(
							(i) =>
								canAccessByPlan(i.component) &&
								hasPermissionFor(i.component, permissoesUsuario, user) &&
								activeComponent === i.component,
						);

						const triggerButton = (
							<Button
								variant="ghost"
								size="sm"
								className={cn(
									'h-8 px-2 xl:px-2.5 text-sm font-medium gap-1 xl:gap-1.5 shrink-0',
									hasActiveItem &&
										'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
								)}
							>
								<GroupIcon className="h-4 w-4 shrink-0" />
								<span className="hidden xl:inline">{label}</span>
								<ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60 hidden xl:inline-block" />
							</Button>
						);

						if (!mounted) {
							return <span key={groupId}>{triggerButton}</span>;
						}

						return (
							<DropdownMenu key={groupId}>
								<Tooltip>
									<TooltipTrigger asChild>
										<DropdownMenuTrigger asChild>
											{triggerButton}
										</DropdownMenuTrigger>
									</TooltipTrigger>
									<TooltipContent side="bottom" className="xl:hidden">
										{label}
									</TooltipContent>
								</Tooltip>
								<DropdownMenuContent align="start" className="w-56">
									{items.map((item) => {
										const hasPlanAccess = canAccessByPlan(item.component);
										const hasPermission = hasPermissionFor(
											item.component,
											permissoesUsuario,
											user,
										);
										const isLocked = !hasPlanAccess || !hasPermission;
										const lockedByPlan = isLocked && !hasPlanAccess;
										const isActive =
											!isLocked && activeComponent === item.component;
										const planInfo = lockedByPlan
											? getRequiredPlanFor(item.component)
											: null;

										return (
											<DropdownMenuItem
												key={item.component}
												onSelect={(e) => {
													if (lockedByPlan && isOnlyProfissao) {
														setActiveComponent(item.component);
													} else if (lockedByPlan || isLocked) {
														e.preventDefault();
														setModuleDetailId(item.component);
													} else {
														setActiveComponent(item.component);
													}
												}}
												disabled={false}
												className={cn(
													'flex items-center gap-2 cursor-pointer',
													isLocked && 'opacity-90',
													isActive &&
														'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
												)}
											>
												<item.icon className="h-4 w-4 shrink-0" />
												{lockedByPlan && (
													<Lock className="h-3 w-3 shrink-0 opacity-40" />
												)}
												<span className="flex-1 truncate">{item.title}</span>
												{lockedByPlan && planInfo && (
													<PlanBadge
														planLabel={planInfo.planLabel}
														requiredPlan={planInfo.requiredPlan}
													/>
												)}
												{item.badge && !isLocked && (
													<Badge
														variant="secondary"
														className="text-[9px] px-1.5 py-0 h-3.5 rounded-full shrink-0"
													>
														{item.badge}
													</Badge>
												)}
											</DropdownMenuItem>
										);
									})}
								</DropdownMenuContent>
							</DropdownMenu>
						);
					})}
				</div>
			</TopBarSection>

			{/* User menu - direita */}
			<TopBarSection className="shrink-0 pr-2 md:pr-4 gap-1">
				<UserMenu />
			</TopBarSection>
		</TooltipProvider>
	);

	// Mobile: hamburger + logo + user
	if (isMobile) {
		return (
			<>
				<TopBar className="h-14 bg-gradient-to-br from-emerald-50/95 via-lime-50/70 to-emerald-100/50 dark:from-emerald-950/90 dark:via-emerald-950/70 dark:to-lime-950/50 border-b border-border">
					<TopBarSection className="pl-2">
						<Button
							variant="ghost"
							size="icon"
							className="h-9 w-9 shrink-0"
							onClick={() => setOpenMobile(true)}
							aria-label="Abrir menu"
						>
							<Menu className="h-5 w-5" />
						</Button>
					</TopBarSection>
					<TopBarSection className="flex-1 justify-center min-w-0">
						<div className="flex items-center gap-2">
							<div className="relative shrink-0">
								{/* eslint-disable-next-line @next/next/no-img-element */}
								{/* biome-ignore lint/performance/noImgElement: URL dinâmica (Vercel Blob), sem largura/altura fixa garantida */}
								<img
									src={companyLogoUrl || '/images/fraga-legumes-logo.png'}
									alt="Logo"
									width={41}
									height={28}
									className="h-7 w-auto object-contain shrink-0 dark:rounded-md dark:bg-white/90 dark:px-1 dark:py-0.5"
								/>
								<EnfeiteLogo className={ENFEITE_LOGO_LARGA} />
							</div>
							<p className="font-semibold text-sm truncate">{companyName}</p>
						</div>
					</TopBarSection>
					<TopBarSection className="pr-2 gap-1">
						<UserMenu />
					</TopBarSection>
					<FaixaTema />
				</TopBar>

				<Sheet open={openMobile} onOpenChange={setOpenMobile}>
					<SheetContent side="left" className="w-[18rem] p-0">
						<SheetHeader className="relative p-4 border-b border-border">
							<EnfeiteMenu />
							<SheetTitle className="flex items-center gap-2">
								<span className="relative shrink-0">
									{/* eslint-disable-next-line @next/next/no-img-element */}
									{/* biome-ignore lint/performance/noImgElement: URL dinâmica (Vercel Blob), sem largura/altura fixa garantida */}
									<img
										src={companyLogoUrl || '/images/fraga-legumes-logo.png'}
										alt="Logo"
										width={47}
										height={32}
										className="h-8 w-auto object-contain dark:rounded-md dark:bg-white/90 dark:px-1 dark:py-0.5"
									/>
									<EnfeiteLogo className={ENFEITE_LOGO_LARGA} />
								</span>
								<span>Menu</span>
							</SheetTitle>
						</SheetHeader>
						<div className="overflow-y-auto p-2">
							{pinnedItems.length > 0 && (
								<div className="mb-4">
									<p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-widest px-2 py-1.5">
										<Pin className="h-3 w-3" />
										Acesso rápido
									</p>
									<div className="space-y-0.5">
										{pinnedItems.map((item) => (
											<MobileMenuItem
												key={item.component}
												item={item}
												activeComponent={activeComponent}
												setActiveComponent={setActiveComponent}
												setModuleDetailId={setModuleDetailId}
												permissoesUsuario={permissoesUsuario}
												user={user}
												canAccessByPlan={canAccessByPlan}
												getTooltipForLockedModule={getTooltipForLockedModule}
												isOnlyProfissao={isOnlyProfissao}
												onSelect={() => setOpenMobile(false)}
											/>
										))}
									</div>
								</div>
							)}
							{groupsWithItems.map(({ groupId, items }) => {
								const GroupIcon = getGroupIcon(groupId);
								const expanded = isGroupExpanded(groupId);
								return (
									<div key={groupId} className="mb-4">
										<button
											type="button"
											onClick={() => toggleGroup(groupId)}
											className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors"
										>
											{expanded ? (
												<ChevronDown className="h-3.5 w-3.5 shrink-0" />
											) : (
												<ChevronRight className="h-3.5 w-3.5 shrink-0" />
											)}
											<GroupIcon className="h-4 w-4 shrink-0" />
											{getGroupLabel(groupId)}
										</button>
										{expanded && (
											<div className="ml-4 mt-0.5 space-y-0.5 border-l border-border pl-3">
												{items.map((item) => (
													<MobileMenuItem
														key={item.component}
														item={item}
														activeComponent={activeComponent}
														setActiveComponent={setActiveComponent}
														setModuleDetailId={setModuleDetailId}
														permissoesUsuario={permissoesUsuario}
														user={user}
														canAccessByPlan={canAccessByPlan}
														getTooltipForLockedModule={
															getTooltipForLockedModule
														}
														isOnlyProfissao={isOnlyProfissao}
														onSelect={() => setOpenMobile(false)}
													/>
												))}
											</div>
										)}
									</div>
								);
							})}
						</div>
					</SheetContent>
				</Sheet>

				<ModuleDetailModal
					moduleId={moduleDetailId}
					open={!!moduleDetailId}
					onOpenChange={(open) => !open && setModuleDetailId(null)}
					onGoToPlano={
						isOnlyProfissao
							? () => {
									setActiveComponent('controle-plano');
									setModuleDetailId(null);
								}
							: undefined
					}
				/>
			</>
		);
	}

	// Desktop
	return (
		<>
			<TopBar className="bg-gradient-to-br from-emerald-50/95 via-lime-50/70 to-emerald-100/50 dark:from-emerald-950/90 dark:via-emerald-950/70 dark:to-lime-950/50">
				{topBarContent}
				<FaixaTema />
			</TopBar>
			<ModuleDetailModal
				moduleId={moduleDetailId}
				open={!!moduleDetailId}
				onOpenChange={(open) => !open && setModuleDetailId(null)}
				onGoToPlano={
					isOnlyProfissao
						? () => {
								setActiveComponent('controle-plano');
								setModuleDetailId(null);
							}
						: undefined
				}
			/>
		</>
	);
}
