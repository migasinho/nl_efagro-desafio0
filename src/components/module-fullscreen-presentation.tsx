'use client';

import {
	ArrowRight,
	Check,
	ChevronLeft,
	ChevronRight,
	Crown,
	Diamond,
	ExternalLink,
	Gem,
	Layers,
	Lock,
	MessageCircle,
	Sparkles,
	Zap,
} from 'lucide-react';
import { useState } from 'react';
import { MODULE_ICONS } from '@/components/module-detail-modal';
import {
	ActionsListBlock,
	NextStepsFlowBlock,
	WalkthroughVisual,
} from '@/components/module-walkthrough-visuals';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getModuleShowcaseOrDefault } from '@/lib/module-showcase';
import {
	getWalkthroughSteps,
	type WalkthroughStep,
} from '@/lib/module-walkthrough';
import {
	getPlanContactUrl,
	getRequiredPlanFor,
	MODULE_DETAILS,
	MODULE_TITLES,
	PLAN_LABELS,
	PLAN_PRICING,
} from '@/lib/plan-features';
import { cn } from '@/lib/utils';

interface ModuleFullscreenPresentationProps {
	moduleId: string;
	onGoToPlano: () => void;
}

export function ModuleFullscreenPresentation({
	moduleId,
	onGoToPlano,
}: ModuleFullscreenPresentationProps) {
	const [currentStepIndex, setCurrentStepIndex] = useState(0);

	const detail = MODULE_DETAILS[moduleId];
	const info = getRequiredPlanFor(moduleId);
	const steps = getWalkthroughSteps(moduleId);
	const showcase = getModuleShowcaseOrDefault(moduleId);
	const title = MODULE_TITLES[moduleId] ?? moduleId;
	const IconComponent = MODULE_ICONS[moduleId] ?? Zap;

	const hasWalkthrough = steps.length > 0;
	const currentStep: WalkthroughStep | undefined = steps[currentStepIndex];
	const isFirstStep = currentStepIndex === 0;
	const isLastStep = currentStepIndex === steps.length - 1;

	const PlanIcon =
		info?.requiredPlan === 'PLATINA'
			? Diamond
			: info?.requiredPlan === 'OURO'
				? Crown
				: Gem;

	const planGradient =
		info?.requiredPlan === 'PLATINA'
			? 'from-emerald-600 via-emerald-600 to-lime-600'
			: info?.requiredPlan === 'OURO'
				? 'from-amber-500 via-yellow-500 to-amber-600'
				: 'from-slate-500 via-slate-600 to-slate-700';

	const planGradientLight =
		info?.requiredPlan === 'PLATINA'
			? 'from-emerald-50 via-emerald-50 to-lime-50 dark:from-emerald-950/30 dark:via-emerald-950/20 dark:to-lime-950/10'
			: info?.requiredPlan === 'OURO'
				? 'from-amber-50 via-yellow-50 to-amber-50 dark:from-amber-950/30 dark:via-yellow-950/20 dark:to-amber-950/10'
				: 'from-slate-50 via-gray-50 to-slate-50 dark:from-slate-950/30 dark:via-gray-950/20 dark:to-slate-950/10';

	const contactUrl = info ? getPlanContactUrl(info.requiredPlan) : '#';

	return (
		<div className="relative flex flex-1 flex-col min-h-0">
			{/* Scrollable content */}
			<div className="flex-1 overflow-y-auto pb-24">
				{/* Hero Section */}
				<div
					className={cn(
						'relative overflow-hidden',
						'px-6 py-10 md:px-12 md:py-16',
					)}
				>
					<div
						className={cn(
							'absolute inset-0 bg-gradient-to-br',
							planGradient,
							'opacity-95 dark:opacity-90',
						)}
					/>
					<div
						className="absolute inset-0 opacity-20"
						style={{
							backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
							backgroundSize: '24px 24px',
						}}
					/>
					<div className="relative z-10 mx-auto max-w-5xl">
						<div className="flex flex-col items-center text-center gap-6">
							{/* Lock badge */}
							<div className="flex items-center gap-2">
								<Badge className="gap-1.5 bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm border-0">
									<Lock className="h-3 w-3" />
									Módulo Bloqueado
								</Badge>
								<Badge className="gap-1.5 bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm border-0">
									<PlanIcon className="h-3 w-3" />
									Plano {info?.planLabel ?? ''}
								</Badge>
							</div>

							{/* Icon + Title */}
							<div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/20 shadow-2xl backdrop-blur-sm">
								<IconComponent className="h-10 w-10 text-white" />
							</div>
							<div className="space-y-3">
								<h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl lg:text-5xl drop-shadow-sm">
									{title}
								</h1>
								{detail && (
									<p className="mx-auto max-w-2xl text-base text-white/90 leading-relaxed md:text-lg">
										{detail.longDescription}
									</p>
								)}
							</div>

							{/* Stats row */}
							<div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 w-full max-w-2xl">
								<div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
									<div className="flex items-center justify-center gap-1.5 text-white/70">
										<Check className="h-3.5 w-3.5" />
										<span className="text-xs font-medium">Funcionalidades</span>
									</div>
									<p className="mt-1 text-center text-2xl font-bold text-white">
										{detail?.features.length ?? 0}
									</p>
								</div>
								<div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
									<div className="flex items-center justify-center gap-1.5 text-white/70">
										<Layers className="h-3.5 w-3.5" />
										<span className="text-xs font-medium">Tutorial</span>
									</div>
									<p className="mt-1 text-center text-2xl font-bold text-white">
										{steps.length}{' '}
										<span className="text-sm font-normal">passos</span>
									</p>
								</div>
								<div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
									<div className="flex items-center justify-center gap-1.5 text-white/70">
										<PlanIcon className="h-3.5 w-3.5" />
										<span className="text-xs font-medium">Plano Mínimo</span>
									</div>
									<p className="mt-1 text-center text-lg font-bold text-white">
										{info?.planLabel ?? '—'}
									</p>
								</div>
								<div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
									<div className="flex items-center justify-center gap-1.5 text-white/70">
										<Sparkles className="h-3.5 w-3.5" />
										<span className="text-xs font-medium">A partir de</span>
									</div>
									<p className="mt-1 text-center text-lg font-bold text-white">
										R$ {info ? PLAN_PRICING[info.requiredPlan] : '—'}
										<span className="text-xs font-normal text-white/80">
											/mês
										</span>
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Features Grid */}
				{detail && detail.features.length > 0 && (
					<div
						className={cn(
							'px-6 py-10 md:px-12 bg-gradient-to-b',
							planGradientLight,
						)}
					>
						<div className="mx-auto max-w-5xl">
							<div className="flex items-center gap-3 mb-6">
								<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h2 className="text-xl font-bold tracking-tight text-foreground">
										O que este módulo oferece
									</h2>
									<p className="text-sm text-muted-foreground">
										{detail.features.length} funcionalidades incluídas
									</p>
								</div>
							</div>
							<div className="grid gap-3 sm:grid-cols-2">
								{detail.features.map((feature, i) => (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: lista estática de features do módulo
										key={i}
										className="flex gap-3 rounded-xl border border-border/60 bg-card px-4 py-3.5 transition-all hover:bg-muted/30 hover:shadow-sm"
									>
										<Check className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-500 mt-0.5" />
										<span className="text-sm text-foreground leading-relaxed">
											{feature}
										</span>
									</div>
								))}
							</div>
						</div>
					</div>
				)}

				{/* Walkthrough Section */}
				{hasWalkthrough && currentStep && (
					<div className="px-6 py-10 md:px-12 border-t border-border/40">
						<div className="mx-auto max-w-5xl">
							<div className="flex items-center gap-3 mb-6">
								<div
									className={cn(
										'flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br',
										planGradient,
									)}
								>
									<Sparkles className="h-5 w-5 text-white" />
								</div>
								<div>
									<h2 className="text-xl font-bold tracking-tight text-foreground">
										Veja como funciona na prática
									</h2>
									<p className="text-sm text-muted-foreground">
										Tutorial interativo — passo {currentStepIndex + 1} de{' '}
										{steps.length}
									</p>
								</div>
							</div>

							<div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
								<div className="flex items-center justify-between gap-4 mb-5">
									<div>
										<h3 className="text-lg font-bold tracking-tight text-foreground">
											{currentStep.title}
										</h3>
										<p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
											{currentStep.description}
										</p>
									</div>
									<div className="flex gap-2 shrink-0">
										<Button
											variant="outline"
											size="sm"
											onClick={() => setCurrentStepIndex((i) => i - 1)}
											disabled={isFirstStep}
											className="gap-1"
										>
											<ChevronLeft className="h-4 w-4" />
											Anterior
										</Button>
										<Button
											size="sm"
											onClick={() => setCurrentStepIndex((i) => i + 1)}
											disabled={isLastStep}
											className={cn(
												'gap-1 bg-gradient-to-r text-white',
												planGradient,
											)}
										>
											Próximo
											<ChevronRight className="h-4 w-4" />
										</Button>
									</div>
								</div>

								<WalkthroughVisual step={currentStep} />

								{/* Step indicators */}
								<div className="flex items-center justify-between mt-5 text-xs text-muted-foreground">
									<span>
										Passo {currentStepIndex + 1} de {steps.length}
									</span>
									<div className="flex gap-1">
										{steps.map((_, i) => (
											<button
												// biome-ignore lint/suspicious/noArrayIndexKey: pontos de progresso, quantidade fixa de steps
												key={i}
												type="button"
												onClick={() => setCurrentStepIndex(i)}
												className={cn(
													'h-1.5 rounded-full transition-all',
													i === currentStepIndex
														? 'w-6 bg-primary'
														: 'w-1.5 bg-muted-foreground/40',
												)}
												aria-label={`Passo ${i + 1}`}
											/>
										))}
									</div>
								</div>
							</div>
						</div>
					</div>
				)}

				{/* Actions & Next Steps */}
				{showcase &&
					(showcase.actions.length > 0 || showcase.nextSteps.length > 0) && (
						<div className="px-6 py-10 md:px-12 border-t border-border/40 bg-muted/20">
							<div className="mx-auto max-w-5xl">
								<div className="flex items-center gap-3 mb-6">
									<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/40">
										<Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
									</div>
									<div>
										<h2 className="text-xl font-bold tracking-tight text-foreground">
											Ações e próximos passos
										</h2>
										<p className="text-sm text-muted-foreground">
											O que você poderá fazer com este módulo
										</p>
									</div>
								</div>

								<div className="grid gap-6 sm:grid-cols-2">
									{showcase.actions.length > 0 && (
										<div className="rounded-2xl border border-border/60 bg-card p-5">
											<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
												Ações principais
											</p>
											<ActionsListBlock
												actions={showcase.actions.map((a) => ({
													label: a.label,
													description: a.description,
													iconKey: a.iconKey,
												}))}
											/>
										</div>
									)}
									{showcase.nextSteps.length > 0 && (
										<div className="rounded-2xl border border-border/60 bg-card p-5">
											<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
												Após adquirir o módulo
											</p>
											<NextStepsFlowBlock
												steps={showcase.nextSteps}
												showTitle={false}
											/>
										</div>
									)}
								</div>
							</div>
						</div>
					)}

				{/* CTA Section before sticky footer */}
				<div
					className={cn(
						'px-6 py-12 md:px-12 bg-gradient-to-br',
						planGradient,
						'opacity-95 dark:opacity-90',
					)}
				>
					<div className="mx-auto max-w-3xl text-center space-y-6">
						<div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
							<IconComponent className="h-8 w-8 text-white" />
						</div>
						<h2 className="text-2xl font-bold text-white md:text-3xl">
							Desbloqueie o {title}
						</h2>
						<p className="text-white/90 text-base leading-relaxed max-w-xl mx-auto">
							Assine o sistema completo e tenha acesso a este e todos os outros
							módulos. Transforme a gestão do seu negócio com ferramentas
							profissionais integradas.
						</p>
						<div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
							<Button
								variant="outline"
								className="gap-2 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white backdrop-blur-sm px-6"
								asChild
							>
								<a
									href={contactUrl}
									target={contactUrl.startsWith('http') ? '_blank' : undefined}
									rel={
										contactUrl.startsWith('http')
											? 'noopener noreferrer'
											: undefined
									}
								>
									<MessageCircle className="h-4 w-4" />
									Falar com Vendas
									<ExternalLink className="h-3.5 w-3.5" />
								</a>
							</Button>
							<Button
								onClick={onGoToPlano}
								className="gap-2 bg-white text-foreground hover:bg-white/90 font-semibold shadow-lg px-6"
							>
								<Sparkles className="h-4 w-4" />
								Ver Planos
								<ArrowRight className="h-4 w-4" />
							</Button>
						</div>
					</div>
				</div>
			</div>

			{/* Sticky CTA Footer */}
			<div className="sticky bottom-0 z-20 border-t border-border/60 bg-background/95 backdrop-blur-sm px-6 py-3">
				<div className="mx-auto max-w-5xl flex items-center justify-between gap-4">
					<div className="flex items-center gap-3">
						<div
							className={cn(
								'flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br',
								planGradient,
							)}
						>
							<IconComponent className="h-4 w-4 text-white" />
						</div>
						<div className="hidden sm:block">
							<p className="text-sm font-semibold text-foreground">{title}</p>
							<p className="text-xs text-muted-foreground">
								{info
									? `Plano ${PLAN_LABELS[info.requiredPlan]} — R$ ${PLAN_PRICING[info.requiredPlan]}/mês`
									: ''}
							</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<Button variant="outline" size="sm" className="gap-1.5" asChild>
							<a
								href={contactUrl}
								target={contactUrl.startsWith('http') ? '_blank' : undefined}
								rel={
									contactUrl.startsWith('http')
										? 'noopener noreferrer'
										: undefined
								}
							>
								<MessageCircle className="h-3.5 w-3.5" />
								Falar com Vendas
							</a>
						</Button>
						<Button
							size="sm"
							onClick={onGoToPlano}
							className={cn(
								'gap-1.5 bg-gradient-to-r font-semibold text-white shadow-lg hover:shadow-xl transition-all',
								planGradient,
							)}
						>
							<Sparkles className="h-3.5 w-3.5" />
							Ver Planos
							<ArrowRight className="h-3.5 w-3.5" />
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
