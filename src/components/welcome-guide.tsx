'use client';

import {
	ArrowRight,
	ChevronLeft,
	ChevronRight,
	CircleHelp,
	GraduationCap,
	LayoutGrid,
	Package,
	Rocket,
	ShoppingCart,
	Sparkles,
	Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useEstoque } from '@/components/estoque-context';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { PLAN_LABELS, PLAN_TAGLINES, type PlanType } from '@/lib/plan-features';
import { SIDEBAR_GROUPS, SIDEBAR_MENU_ITEMS } from '@/lib/sidebar-config';

const STORAGE_KEY = 'porteira:welcome-shown';

const QUICK_ACTIONS = [
	{
		title: 'Cadastrar produtos',
		description: 'Comece adicionando seus produtos, clientes e fornecedores',
		icon: Package,
		target: 'cadastros',
		color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
	},
	{
		title: 'Criar pedido',
		description: 'Registre sua primeira venda no sistema',
		icon: ShoppingCart,
		target: 'vendas',
		color:
			'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
	},
	{
		title: 'Configurar financeiro',
		description: 'Cadastre contas bancárias e comece o controle',
		icon: Wallet,
		target: 'financeiro',
		color:
			'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400',
	},
];

export function WelcomeGuide() {
	const { company, canAccessByPlan } = useEstoque();
	const { setActiveComponent } = useNavigation();
	const [open, setOpen] = useState(false);
	const [step, setStep] = useState(0);

	const companyId = company?.id ?? 'default';
	const storageKey = `${STORAGE_KEY}-${companyId}`;

	useEffect(() => {
		if (!company) return;
		const shown = localStorage.getItem(storageKey);
		if (!shown) {
			setOpen(true);
		}
	}, [company, storageKey]);

	const handleClose = () => {
		localStorage.setItem(storageKey, 'true');
		setOpen(false);
	};

	const handleAction = (target: string) => {
		handleClose();
		setActiveComponent(target);
	};

	const plan = (company?.plan?.toUpperCase() ?? 'PRATA') as PlanType;
	const planLabel = PLAN_LABELS[plan] ?? plan;
	const planTagline = PLAN_TAGLINES[plan] ?? '';

	const availableModules = SIDEBAR_MENU_ITEMS.filter(
		(item) =>
			item.component !== 'dashboard' &&
			item.component !== 'controle-plano' &&
			canAccessByPlan(item.component),
	);

	const groupedModules = SIDEBAR_GROUPS.map((group) => ({
		...group,
		items: availableModules.filter((m) => m.group === group.id),
	})).filter((g) => g.items.length > 0);

	const totalSteps = 4;

	const steps = [
		// Step 0: Boas-vindas
		<div key="welcome" className="space-y-6 text-center">
			<div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg">
				<Rocket className="h-10 w-10 text-white" />
			</div>
			<div className="space-y-2">
				<h3 className="text-2xl font-bold">Bem-vindo à Fraga Legumes!</h3>
				<p className="text-muted-foreground">
					Seu sistema de gestão para o atacado de hortifrúti.
				</p>
			</div>
			<div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 dark:border-emerald-800 dark:bg-emerald-950/40">
				<Sparkles className="h-4 w-4 text-emerald-500" />
				<span className="text-sm font-medium">Plano {planLabel}</span>
				<span className="text-sm text-muted-foreground">— {planTagline}</span>
			</div>
			<p className="text-sm text-muted-foreground">
				Vamos te guiar pelos primeiros passos para configurar tudo.
			</p>
		</div>,

		// Step 1: Módulos disponíveis
		<div key="modules" className="space-y-4">
			<div className="text-center space-y-1">
				<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
					<LayoutGrid className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
				</div>
				<h3 className="text-xl font-bold">Seus Módulos</h3>
				<p className="text-sm text-muted-foreground">
					{availableModules.length} módulos disponíveis no seu plano{' '}
					<Badge variant="secondary" className="text-xs">
						{planLabel}
					</Badge>
				</p>
			</div>
			<div className="max-h-[320px] space-y-3 overflow-y-auto pr-1">
				{groupedModules.map((group) => (
					<div key={group.id}>
						<p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
							{group.label}
						</p>
						<div className="grid grid-cols-2 gap-1.5">
							{group.items.map((item) => {
								const Icon = item.icon;
								return (
									<div
										key={item.component}
										className="flex items-center gap-2 rounded-lg border bg-background/60 px-2.5 py-2 text-sm"
									>
										<Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
										<span className="truncate">{item.title}</span>
										{item.badge && (
											<Badge
												variant="secondary"
												className="ml-auto text-[10px] px-1.5 py-0"
											>
												{item.badge}
											</Badge>
										)}
									</div>
								);
							})}
						</div>
					</div>
				))}
			</div>
		</div>,

		// Step 2: Comece por aqui
		<div key="start" className="space-y-5">
			<div className="text-center space-y-1">
				<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
					<ArrowRight className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
				</div>
				<h3 className="text-xl font-bold">Comece por Aqui</h3>
				<p className="text-sm text-muted-foreground">
					3 passos essenciais para começar a usar o sistema
				</p>
			</div>
			<div className="space-y-3">
				{QUICK_ACTIONS.map((action, i) => {
					const Icon = action.icon;
					return (
						<button
							key={action.target}
							type="button"
							onClick={() => handleAction(action.target)}
							className="group flex w-full items-center gap-4 rounded-xl border bg-background p-4 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20"
						>
							<div className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-muted-foreground/40">
								{i + 1}
							</div>
							<div
								className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${action.color}`}
							>
								<Icon className="h-5 w-5" />
							</div>
							<div className="flex-1 min-w-0">
								<p className="font-medium">{action.title}</p>
								<p className="text-sm text-muted-foreground">
									{action.description}
								</p>
							</div>
							<ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
						</button>
					);
				})}
			</div>
		</div>,

		// Step 3: Ajuda
		<div key="help" className="space-y-6 text-center">
			<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/40">
				<CircleHelp className="h-7 w-7 text-amber-600 dark:text-amber-400" />
			</div>
			<div className="space-y-2">
				<h3 className="text-xl font-bold">Precisa de Ajuda?</h3>
				<p className="text-sm text-muted-foreground">
					O sistema está preparado para te guiar em cada módulo.
				</p>
			</div>
			<div className="space-y-3 text-left">
				<div className="flex items-start gap-3 rounded-xl border bg-background/60 p-4">
					<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
						<GraduationCap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
					</div>
					<div>
						<p className="font-medium">Tutoriais Interativos</p>
						<p className="text-sm text-muted-foreground">
							Cada módulo tem um botão de tutorial no topo da página com um
							passo-a-passo guiado.
						</p>
					</div>
				</div>
				<div className="flex items-start gap-3 rounded-xl border bg-background/60 p-4">
					<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
						<Rocket className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
					</div>
					<div>
						<p className="font-medium">Checklist de Configuração</p>
						<p className="text-sm text-muted-foreground">
							No Dashboard, você encontra um checklist mostrando o que falta
							configurar.
						</p>
					</div>
				</div>
			</div>
			<Button
				onClick={handleClose}
				className="w-full bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700"
			>
				Começar a usar o sistema
			</Button>
		</div>,
	];

	return (
		<Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
			<DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
				<DialogHeader className="sr-only">
					<DialogTitle>Guia de boas-vindas</DialogTitle>
				</DialogHeader>

				{/* Step dots */}
				<div className="flex items-center justify-center gap-1.5 pt-6">
					{Array.from({ length: totalSteps }).map((_, i) => (
						<button
							// biome-ignore lint/suspicious/noArrayIndexKey: totalSteps é constante, gera apenas os pontos de progresso
							key={i}
							type="button"
							onClick={() => setStep(i)}
							className={`h-1.5 rounded-full transition-all ${
								i === step
									? 'w-6 bg-emerald-500'
									: 'w-1.5 bg-muted-foreground/20'
							}`}
						/>
					))}
				</div>

				{/* Content */}
				<div className="px-6 py-6">{steps[step]}</div>

				{/* Navigation */}
				{step < totalSteps - 1 && (
					<div className="flex items-center justify-between border-t px-6 py-4">
						<Button
							variant="ghost"
							size="sm"
							onClick={handleClose}
							className="text-muted-foreground"
						>
							Pular
						</Button>
						<div className="flex items-center gap-2">
							{step > 0 && (
								<Button
									variant="outline"
									size="sm"
									onClick={() => setStep(step - 1)}
								>
									<ChevronLeft className="mr-1 h-4 w-4" />
									Voltar
								</Button>
							)}
							<Button
								size="sm"
								onClick={() => setStep(step + 1)}
								className="bg-emerald-600 hover:bg-emerald-700"
							>
								Próximo
								<ChevronRight className="ml-1 h-4 w-4" />
							</Button>
						</div>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
