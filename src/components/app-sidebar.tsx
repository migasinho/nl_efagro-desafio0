'use client';

import {
	ArrowRight,
	Check,
	ChevronDown,
	ChevronRight,
	Eye,
	Lock,
	Pin,
	Rocket,
	Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '@/components/auth-context';
import type { ModeloPermissoes } from '@/components/estoque-context';
import { useEstoque } from '@/components/estoque-context';
import { ModuleDetailModal } from '@/components/module-detail-modal';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
	useSidebar,
} from '@/components/ui/sidebar';
import { useCompanyLogo } from '@/hooks/use-company-logo';
import { useSidebarPreferences } from '@/hooks/use-sidebar-preferences';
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
	compact,
}: {
	planLabel: string;
	requiredPlan: string;
	compact?: boolean;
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
				compact && 'text-[9px] h-3.5 px-1',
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
	_user: { email?: string } | null,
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
			return permissoesUsuario?.estoqueLoja?.canView ?? false;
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
			return permissoesUsuario?.nfesEmitidas?.canView ?? false;
		case 'relatorios':
			return permissoesUsuario?.relatorios?.canView ?? false;
		case 'ia-completa':
			return permissoesUsuario?.iaCompleta?.canView ?? false;
		case 'ia-previsoes':
			return permissoesUsuario?.aiprevias?.canView ?? false;
		case 'editor-canva':
			return permissoesUsuario?.editorCanva?.canView ?? false;
		case 'arquivos':
			return permissoesUsuario?.arquivos?.canView ?? false;
		case 'personalizacao-loja':
			return permissoesUsuario?.personalizacaoLoja?.canView ?? false;
		case 'controle-plano':
			return true;
		case 'profissao-laser':
			return permissoesUsuario?.profissaoLaser?.canView ?? false;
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

interface SidebarItemRowProps {
	item: SidebarMenuItemDef;
	activeComponent: string;
	setActiveComponent: (c: string) => void;
	setSidebarModuleDetailId: (c: string | null) => void;
	permissoesUsuario: ModeloPermissoes | null;
	user: { email?: string } | null;
	canAccessByPlan: (c: string) => boolean;
	getTooltipForLockedModule: (c: string) => string;
	sidebarState: string;
	isOnlyProfissao: boolean;
}

function SidebarItemRow({
	item,
	activeComponent,
	setActiveComponent,
	setSidebarModuleDetailId,
	permissoesUsuario,
	user,
	canAccessByPlan,
	getTooltipForLockedModule,
	sidebarState,
	isOnlyProfissao,
}: SidebarItemRowProps) {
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

	if (lockedByPlan) {
		const planInfo = getRequiredPlanFor(item.component);
		const handleLockedClick = () => {
			if (isOnlyProfissao) {
				setActiveComponent(item.component);
			} else {
				setSidebarModuleDetailId(item.component);
			}
		};
		const lockedContent = (
			<>
				<div className="shrink-0 group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5">
					<item.icon className="w-4 h-4 opacity-40" />
				</div>
				<Lock className="w-3 h-3 shrink-0 opacity-40 group-data-[collapsible=icon]:hidden" />
				<div className="flex-1 min-w-0 flex items-center gap-1.5 group-data-[collapsible=icon]:hidden">
					<span className="font-medium text-xs truncate">{item.title}</span>
					{planInfo && (
						<PlanBadge
							planLabel={planInfo.planLabel}
							requiredPlan={planInfo.requiredPlan}
							compact
						/>
					)}
				</div>
			</>
		);
		if (sidebarState === 'collapsed') {
			return (
				<SidebarMenuItem>
					<SidebarMenuButton
						onClick={handleLockedClick}
						tooltip={tooltipText}
						title={tooltipText}
						className="group relative w-full justify-start cursor-pointer opacity-50 text-muted-foreground h-8 px-2 rounded-lg transition-all duration-200 hover:bg-muted/40"
					>
						<div className="flex items-center gap-2 w-full group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
							{lockedContent}
						</div>
					</SidebarMenuButton>
				</SidebarMenuItem>
			);
		}
		return (
			<SidebarMenuItem>
				<div
					className="group flex items-center w-full rounded-lg opacity-50 text-muted-foreground h-8 px-2 transition-all duration-200 hover:bg-muted/40 hover:opacity-70 cursor-pointer"
					title={tooltipText}
					role="button"
					tabIndex={0}
					onClick={handleLockedClick}
					onKeyDown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							handleLockedClick();
						}
					}}
				>
					<div className="flex items-center gap-2 flex-1 min-w-0">
						{lockedContent}
					</div>
					<Button
						size="sm"
						variant="secondary"
						className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0 h-6 text-[10px] px-2 rounded-md"
						onClick={(e) => {
							e.stopPropagation();
							handleLockedClick();
						}}
					>
						<Eye className="w-3 h-3 mr-1" />
						Ver
					</Button>
				</div>
			</SidebarMenuItem>
		);
	}

	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				onClick={() => !isLocked && setActiveComponent(item.component)}
				isActive={isActive}
				tooltip={tooltipText}
				title={isLocked ? tooltipText : undefined}
				className={`group relative w-full justify-start h-8 px-2 rounded-lg transition-all duration-200 ${
					isLocked
						? 'opacity-50 cursor-not-allowed text-muted-foreground hover:bg-muted/30'
						: isActive
							? 'bg-gradient-to-r from-emerald-100 to-lime-50 text-emerald-700 border-l-2 border-emerald-500 shadow-sm dark:from-emerald-950/60 dark:to-lime-900/30 dark:text-emerald-300 dark:border-emerald-400'
							: 'text-foreground hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-300'
				}`}
			>
				<div className="flex items-center gap-2 w-full group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
					<div
						className={`shrink-0 transition-all duration-200 group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5 ${
							isActive
								? 'bg-emerald-100 dark:bg-emerald-900/60 rounded-md p-0.5'
								: ''
						}`}
					>
						<item.icon
							className={`w-4 h-4 group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5 ${
								isActive ? 'text-emerald-600 dark:text-emerald-300' : ''
							}`}
						/>
					</div>
					{isLocked && (
						<Lock className="w-3 h-3 shrink-0 opacity-50 group-data-[collapsible=icon]:hidden" />
					)}
					<div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
						<div className="flex items-center gap-1.5">
							<span
								className={`font-medium text-xs truncate ${isActive ? 'font-semibold' : ''}`}
							>
								{item.title}
							</span>
							{item.badge && !isLocked && (
								<Badge
									variant={item.badge === 'Novo' ? 'default' : 'secondary'}
									className={`text-[9px] px-1.5 py-0 h-3.5 shrink-0 rounded-full ${
										item.badge === 'Novo'
											? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
											: item.badge === 'IA'
												? 'bg-lime-100 dark:bg-lime-900/60 text-lime-600 dark:text-lime-300 border-lime-200 dark:border-lime-700'
												: 'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-700'
									}`}
								>
									{item.badge === 'IA' && (
										<Sparkles className="w-2 h-2 mr-0.5 inline" />
									)}
									{item.badge}
								</Badge>
							)}
						</div>
					</div>
				</div>
			</SidebarMenuButton>
		</SidebarMenuItem>
	);
}

export function AppSidebar() {
	const { activeComponent, setActiveComponent } = useNavigation();
	const { user } = useAuth();
	const { permissoesUsuario, canAccessByPlan, getTooltipForLockedModule } =
		useEstoque();
	const { state: sidebarState } = useSidebar();
	const { preferences, updatePreferences } = useSidebarPreferences();
	const { logoUrl: companyLogoUrl } = useCompanyLogo();
	const [sidebarModuleDetailId, setSidebarModuleDetailId] = useState<
		string | null
	>(null);

	const {
		company,
		isOnlyProfissao,
		produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
	} = useEstoque();

	const firstSteps = useMemo(() => {
		const plan = (company?.plan?.toUpperCase() ?? 'PRATA') as PlanType;
		const contextData: Record<string, unknown> = {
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
		).slice(0, 5); // max 5 no sidebar

		const pending = visible.filter(
			(s) => !isStepComplete(s.checkKey, contextData),
		);
		const completed = visible.filter((s) =>
			isStepComplete(s.checkKey, contextData),
		);

		return { visible, pending, completed, allDone: pending.length === 0 };
	}, [
		company?.plan,
		produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
	]);

	const [firstStepsDismissed, setFirstStepsDismissed] = useState(() => {
		if (typeof window === 'undefined') return true;
		return (
			localStorage.getItem('porteira:sidebar-first-steps-dismissed') === 'true'
		);
	});

	const groupsWithItems = useMemo(() => {
		return applySidebarPreferences(preferences);
	}, [preferences]);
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

	// User initials for avatar
	const userInitials = user?.email
		? user.email.slice(0, 2).toUpperCase()
		: 'US';
	const userName = user?.email?.split('@')[0] ?? 'Usuário';

	return (
		<Sidebar collapsible="icon" className="border-r border-border">
			{/* Header */}
			<SidebarHeader className="border-b border-border bg-gradient-to-br from-emerald-50 via-lime-50/50 to-emerald-100/40 dark:from-emerald-950/50 dark:via-lime-950/30 dark:to-emerald-900/20 p-3 group-data-[collapsible=icon]:p-2">
				<div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
					<div className="relative shrink-0">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						{/* biome-ignore lint/performance/noImgElement: URL dinâmica (Vercel Blob), sem largura/altura fixa garantida */}
						<img
							src={companyLogoUrl || '/images/fraga-legumes-icon.png'}
							alt="logo Fraga Legumes"
							width={36}
							height={36}
							className="relative object-contain w-9 h-9 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8 dark:rounded-lg dark:bg-white/90 dark:p-0.5"
						/>
					</div>
					<div className="flex-1 group-data-[collapsible=icon]:hidden min-w-0">
						<h2 className="font-bold text-sm text-foreground tracking-tight truncate">
							Fraga Legumes
						</h2>
						<p className="text-[10px] text-emerald-500 dark:text-emerald-400 font-medium truncate tracking-wide">
							Hortifrúti · Gestão
						</p>
					</div>
				</div>
			</SidebarHeader>

			{/* Content */}
			<SidebarContent className="p-2 gap-0">
				{/* Primeiros Passos */}
				{!firstStepsDismissed &&
					!firstSteps.allDone &&
					sidebarState !== 'collapsed' && (
						<SidebarGroup className="mb-2 pb-2 border-b border-border/60">
							<SidebarGroupLabel className="flex items-center justify-between text-[9px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-widest mb-1 px-1.5 py-0.5">
								<span className="flex items-center gap-1.5">
									<Rocket className="w-3 h-3 shrink-0" />
									<span className="truncate">Primeiros Passos</span>
								</span>
								<button
									type="button"
									onClick={() => {
										localStorage.setItem(
											'porteira:sidebar-first-steps-dismissed',
											'true',
										);
										setFirstStepsDismissed(true);
									}}
									className="text-[9px] text-muted-foreground hover:text-foreground normal-case tracking-normal font-normal"
								>
									Ocultar
								</button>
							</SidebarGroupLabel>
							<SidebarGroupContent>
								<SidebarMenu className="space-y-0.5">
									{firstSteps.visible.slice(0, 5).map((step) => {
										const done = isStepComplete(step.checkKey, {
											produtos,
											pedidos,
											custos,
											contasBancarias,
											transacoes,
											usuarios,
											omni: false,
											arquivos: false,
										});
										const _StepIcon = step.icon;
										return (
											<SidebarMenuItem key={step.id}>
												<SidebarMenuButton
													isActive={false}
													onClick={() => {
														if (!done) setActiveComponent(step.targetModule);
													}}
													className={`text-xs ${done ? 'opacity-60' : ''}`}
												>
													{done ? (
														<Check className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
													) : (
														<ArrowRight className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
													)}
													<span className={done ? 'line-through' : ''}>
														{step.title}
													</span>
												</SidebarMenuButton>
											</SidebarMenuItem>
										);
									})}
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					)}

				{/* Pinned / Quick access */}
				{pinnedItems.length > 0 && (
					<SidebarGroup className="mb-2 pb-2 border-b border-border/60">
						<SidebarGroupLabel className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-widest mb-1 px-1.5 py-0.5">
							<Pin className="w-3 h-3 shrink-0" />
							<span className="truncate">Acesso rápido</span>
						</SidebarGroupLabel>
						<SidebarGroupContent>
							<SidebarMenu className="space-y-0.5">
								{pinnedItems.map((item) => (
									<SidebarItemRow
										key={item.component}
										item={item}
										activeComponent={activeComponent}
										setActiveComponent={setActiveComponent}
										setSidebarModuleDetailId={setSidebarModuleDetailId}
										permissoesUsuario={permissoesUsuario}
										user={user}
										canAccessByPlan={canAccessByPlan}
										getTooltipForLockedModule={getTooltipForLockedModule}
										sidebarState={sidebarState}
										isOnlyProfissao={isOnlyProfissao}
									/>
								))}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				)}

				{groupsWithItems.map(({ groupId, items }) => {
					const GroupIcon = getGroupIcon(groupId);
					const expanded = isGroupExpanded(groupId);
					return (
						<SidebarGroup key={groupId} className="mb-0.5 last:mb-0">
							<SidebarGroupLabel
								asChild
								className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground/70 uppercase tracking-widest mb-0.5 px-1.5 py-1 cursor-pointer rounded-md hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors duration-150"
							>
								<button
									type="button"
									onClick={() => toggleGroup(groupId)}
									className="flex items-center gap-1.5 w-full text-left min-w-0"
								>
									{expanded ? (
										<ChevronDown className="w-3 h-3 shrink-0 opacity-60" />
									) : (
										<ChevronRight className="w-3 h-3 shrink-0 opacity-60" />
									)}
									<GroupIcon className="w-3 h-3 shrink-0" />
									<span className="truncate">{getGroupLabel(groupId)}</span>
								</button>
							</SidebarGroupLabel>
							{expanded && (
								<SidebarGroupContent>
									<SidebarMenu className="space-y-0.5">
										{items.map((item) => (
											<SidebarItemRow
												key={item.component}
												item={item}
												activeComponent={activeComponent}
												setActiveComponent={setActiveComponent}
												setSidebarModuleDetailId={setSidebarModuleDetailId}
												permissoesUsuario={permissoesUsuario}
												user={user}
												canAccessByPlan={canAccessByPlan}
												getTooltipForLockedModule={getTooltipForLockedModule}
												sidebarState={sidebarState}
												isOnlyProfissao={isOnlyProfissao}
											/>
										))}
									</SidebarMenu>
								</SidebarGroupContent>
							)}
						</SidebarGroup>
					);
				})}
			</SidebarContent>

			{/* Footer with user info */}
			<SidebarFooter className="border-t border-border bg-gradient-to-r from-muted/80 to-muted/40 p-2 group-data-[collapsible=icon]:hidden">
				<div className="flex items-center gap-2.5">
					<div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-lime-600 flex items-center justify-center text-white text-[10px] font-bold shrink-0 shadow-sm">
						{userInitials}
					</div>
					<div className="flex-1 min-w-0">
						<p className="text-[10px] font-semibold text-foreground truncate capitalize">
							{userName}
						</p>
						<p className="text-[9px] text-muted-foreground truncate">
							© 2025 Next Layer
						</p>
					</div>
					<Badge
						variant="outline"
						className="text-[9px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 px-1.5 py-0 h-4 shrink-0 rounded-full"
					>
						v3.0
					</Badge>
				</div>
			</SidebarFooter>
			<SidebarRail />
			<ModuleDetailModal
				moduleId={sidebarModuleDetailId}
				open={!!sidebarModuleDetailId}
				onOpenChange={(open) => !open && setSidebarModuleDetailId(null)}
				onGoToPlano={
					isOnlyProfissao
						? () => {
								setActiveComponent('controle-plano');
								setSidebarModuleDetailId(null);
							}
						: undefined
				}
			/>
		</Sidebar>
	);
}
