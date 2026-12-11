'use client';

import {
	ArrowRight,
	Check,
	ChevronDown,
	ChevronUp,
	PartyPopper,
	Rocket,
	Settings2,
	X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useEstoque } from '@/components/estoque-context';
import { useNavigation } from '@/components/navigation-context';
import { OnboardingWizard } from '@/components/onboarding-wizard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { hasPlanOrAbove, type PlanType } from '@/lib/plan-features';
import { isStepComplete, SETUP_STEPS } from '@/lib/setup-checklist-config';

const STORAGE_KEY = 'porteira:setup-checklist-dismissed';

export function SetupChecklist() {
	const {
		produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
		company,
	} = useEstoque();
	const { setActiveComponent } = useNavigation();

	const [dismissed, setDismissed] = useState(true); // start hidden to avoid flash
	const [collapsed, setCollapsed] = useState(false);
	const [wizardOpen, setWizardOpen] = useState(false);

	useEffect(() => {
		const stored = localStorage.getItem(STORAGE_KEY);
		setDismissed(stored === 'true');
	}, []);

	// Auto-abre o wizard na primeira sessão quando o segmento ainda não foi
	// definido E o usuário não escolheu "Pular por enquanto" antes.
	// Se skipped_at está presente, o checklist fica visível mas o wizard
	// só reabre quando o user clicar no passo "segmento".
	useEffect(() => {
		if (!company) return;
		if (process.env.NEXT_PUBLIC_COMPANY_SYSTEM === 'Meta Laser') return;
		const onboardingMeta = company.onboarding_data as {
			completed_at?: string;
			skipped_at?: string;
		} | null;
		const pendente =
			!company.segmento &&
			!onboardingMeta?.completed_at &&
			!onboardingMeta?.skipped_at;
		if (pendente) {
			const t = setTimeout(() => setWizardOpen(true), 400);
			return () => clearTimeout(t);
		}
	}, [company]);

	const contextData: Record<string, unknown> = {
		produtos,
		produtos_5: produtos,
		pedidos,
		custos,
		contasBancarias,
		transacoes,
		usuarios,
		omni: false,
		arquivos: false,
		segmento: company?.segmento ?? null,
	};

	const visibleSteps = useMemo(() => {
		const plan = (company?.plan?.toUpperCase() ?? 'PRATA') as PlanType;
		return SETUP_STEPS.filter((step) => {
			if (step.requiredPlan && !hasPlanOrAbove(plan, step.requiredPlan)) {
				return false;
			}
			return true;
		});
	}, [company?.plan]);

	const completedCount = useMemo(
		() =>
			visibleSteps.filter((s) => isStepComplete(s.checkKey, contextData))
				.length,
		[visibleSteps, contextData],
	);

	const totalCount = visibleSteps.length;
	const allComplete = completedCount === totalCount;
	const progressPercent =
		totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

	const handleDismiss = () => {
		localStorage.setItem(STORAGE_KEY, 'true');
		setDismissed(true);
	};

	const handleReopen = () => {
		localStorage.removeItem(STORAGE_KEY);
		setDismissed(false);
	};

	if (!company) return null;

	// Gate por empresa: certas empresas (ex: Meta Laser) não usam o onboarding.
	if (process.env.NEXT_PUBLIC_COMPANY_SYSTEM === 'Meta Laser') return null;

	// Se o onboarding nunca foi tocado (nem concluído nem pulado), força o card
	// a aparecer expandido. Se o usuário já pulou antes (skipped_at), ele pode
	// dispensar o banner normalmente — só o banner chamativo reaparece até
	// concluir de fato.
	const onboardingMeta = company.onboarding_data as {
		completed_at?: string;
		skipped_at?: string;
	} | null;
	const segmentoPendente =
		!company.segmento &&
		!onboardingMeta?.completed_at &&
		!onboardingMeta?.skipped_at;

	// Quando dispensado e ainda não está 100%, mostra banner chamativo
	if (dismissed && !allComplete && !segmentoPendente) {
		const pendingSteps = visibleSteps.filter(
			(s) => !isStepComplete(s.checkKey, contextData),
		);
		const nextStep = pendingSteps[0];
		const _NextIcon = nextStep?.icon ?? Rocket;

		return (
			<>
				<button
					type="button"
					onClick={handleReopen}
					className="group relative mb-6 flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-emerald-300/60 bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700 p-4 text-left shadow-lg transition-all hover:shadow-xl hover:scale-[1.005] active:scale-[0.995] dark:border-emerald-700/60"
				>
					{/* Glow background */}
					<div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(255,255,255,0.1),transparent_60%)]" />
					<div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

					{/* Circular progress - grande */}
					<div className="relative h-14 w-14 shrink-0">
						<svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
							<circle
								cx="28"
								cy="28"
								r="23"
								fill="none"
								stroke="rgba(255,255,255,0.15)"
								strokeWidth="4"
							/>
							<circle
								cx="28"
								cy="28"
								r="23"
								fill="none"
								stroke="white"
								strokeWidth="4"
								strokeLinecap="round"
								strokeDasharray={`${(progressPercent / 100) * 144.51} 144.51`}
								className="transition-all duration-700 drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]"
							/>
						</svg>
						<span className="absolute inset-0 flex items-center justify-center text-base font-black text-white">
							{progressPercent}%
						</span>
					</div>

					{/* Content */}
					<div className="relative min-w-0 flex-1">
						<div className="flex items-center gap-2">
							<span className="text-base font-bold text-white">
								Seu sistema está {progressPercent}% configurado
							</span>
							<span className="hidden sm:inline-flex animate-pulse h-2 w-2 rounded-full bg-amber-400" />
						</div>
						<p className="mt-0.5 text-sm text-white/70">
							{pendingSteps.length}{' '}
							{pendingSteps.length === 1 ? 'passo falta' : 'passos faltam'} —
							próximo:{' '}
							<span className="font-medium text-white/90">
								{nextStep?.title}
							</span>
						</p>
					</div>

					{/* CTA */}
					<div className="relative hidden sm:flex items-center gap-2 rounded-xl bg-white/15 backdrop-blur-sm px-4 py-2.5 text-sm font-semibold text-white border border-white/20 transition-all group-hover:bg-white/25">
						<Settings2 className="h-4 w-4" />
						Configurar
						<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
					</div>
				</button>
				<OnboardingWizard open={wizardOpen} onOpenChange={setWizardOpen} />
			</>
		);
	}

	// Se 100% e dispensado, não mostra nada
	if (dismissed && allComplete) return null;

	return (
		<>
			<Card className="relative mb-6 border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white dark:border-emerald-800 dark:from-emerald-950/30 dark:to-background">
				{/* Header */}
				<CardHeader className="pb-3">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-3">
							{allComplete ? (
								<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<PartyPopper className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
							) : (
								<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<Rocket className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
							)}
							<div>
								<CardTitle className="text-lg">
									{allComplete
										? 'Parabéns! Sistema configurado'
										: 'Configure seu sistema'}
								</CardTitle>
								<p className="text-sm text-muted-foreground">
									{allComplete
										? 'Todos os módulos essenciais estão prontos para uso.'
										: `${completedCount} de ${totalCount} passos concluídos — complete para aproveitar 100% do sistema.`}
								</p>
							</div>
						</div>
						<div className="flex items-center gap-1">
							<Button
								variant="ghost"
								size="icon"
								className="h-8 w-8"
								onClick={() => setCollapsed(!collapsed)}
							>
								{collapsed ? (
									<ChevronDown className="h-4 w-4" />
								) : (
									<ChevronUp className="h-4 w-4" />
								)}
							</Button>
							{!segmentoPendente && (
								<Button
									variant="ghost"
									size="icon"
									className="h-8 w-8 text-muted-foreground hover:text-foreground"
									onClick={handleDismiss}
									title="Minimizar"
								>
									<X className="h-4 w-4" />
								</Button>
							)}
						</div>
					</div>

					{/* Progress bar */}
					<div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-900/40">
						<div
							className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-500 transition-all duration-700 ease-out"
							style={{ width: `${progressPercent}%` }}
						/>
					</div>
				</CardHeader>

				{/* Steps list */}
				{!collapsed && (
					<CardContent className="grid gap-2 pt-0 sm:grid-cols-2">
						{visibleSteps.map((step) => {
							const done = isStepComplete(step.checkKey, contextData);
							const Icon = step.icon;

							return (
								<button
									key={step.id}
									type="button"
									onClick={() => {
										if (done) return;
										// O passo 'segmento' abre o wizard em vez de navegar
										if (step.id === 'segmento') {
											setWizardOpen(true);
											return;
										}
										setActiveComponent(step.targetModule);
									}}
									className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
										done
											? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/20'
											: 'border-border bg-background hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20'
									}`}
								>
									{/* Status indicator */}
									<div
										className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
											done
												? 'bg-emerald-100 dark:bg-emerald-900/40'
												: 'bg-emerald-100 dark:bg-emerald-900/40'
										}`}
									>
										{done ? (
											<Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
										) : (
											<Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
										)}
									</div>

									{/* Content */}
									<div className="min-w-0 flex-1">
										<div className="flex items-center gap-2">
											<span
												className={`text-sm font-medium ${
													done
														? 'text-emerald-700 line-through dark:text-emerald-400'
														: ''
												}`}
											>
												{step.title}
											</span>
											{done && (
												<Badge
													variant="outline"
													className="border-emerald-300 text-emerald-600 dark:border-emerald-700 dark:text-emerald-400 text-[10px] px-1.5 py-0"
												>
													Feito
												</Badge>
											)}
										</div>
										<p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
											{step.description}
										</p>
									</div>

									{/* Arrow for incomplete items */}
									{!done && (
										<ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
									)}
								</button>
							);
						})}
					</CardContent>
				)}
			</Card>
			<OnboardingWizard open={wizardOpen} onOpenChange={setWizardOpen} />
		</>
	);
}
