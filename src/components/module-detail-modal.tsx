'use client';

import {
	ArrowRight,
	BarChart3,
	Calculator,
	Check,
	ChevronLeft,
	ChevronRight,
	CircleDollarSign,
	Crown,
	Diamond,
	Gem,
	LayoutGrid,
	MessageSquare,
	Package,
	Paintbrush,
	PenTool,
	Settings,
	ShoppingCart,
	Sparkles,
	Store,
	TrendingUp,
	Upload,
	Users,
	Wallet,
	Wand2,
	Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ModulePreview } from '@/components/module-preview';
import {
	ActionsListBlock,
	NextStepsFlowBlock,
	WalkthroughVisual,
} from '@/components/module-walkthrough-visuals';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
	PLAN_PRICING,
} from '@/lib/plan-features';
import { cn } from '@/lib/utils';

/** Ícone por componente (exportado para uso na página Controle do Plano). */
export const MODULE_ICONS: Record<
	string,
	React.ComponentType<{ className?: string }>
> = {
	dashboard: BarChart3,
	estoque: Package,
	'estoque-loja': Store,
	vendas: ShoppingCart,
	perdas: Calculator,
	custos: CircleDollarSign,
	financeiro: Wallet,
	relatorios: TrendingUp,
	rh: Users,
	gerenciamento: Settings,
	'personalizacao-loja': Paintbrush,
	'editor-canva': PenTool,
	arquivos: Upload,
	'ia-completa': Wand2,
	'ia-previsoes': Sparkles,
	omni: MessageSquare,
};

export interface ModuleDetailModalProps {
	moduleId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onGoToPlano?: () => void;
}

type TabValue = 'visao-geral' | 'o-que-oferece' | 'na-pratica';

export function ModuleDetailModal({
	moduleId,
	open,
	onOpenChange,
	onGoToPlano,
}: ModuleDetailModalProps) {
	const [activeTab, setActiveTab] = useState<TabValue>('visao-geral');
	const [currentStepIndex, setCurrentStepIndex] = useState(0);
	const [stepKey, setStepKey] = useState(0);

	const steps = moduleId ? getWalkthroughSteps(moduleId) : [];
	const hasWalkthrough = steps.length > 0;
	const currentStep: WalkthroughStep | undefined = steps[currentStepIndex];
	const isFirstStep = currentStepIndex === 0;
	const isLastStep = currentStepIndex === steps.length - 1;

	const detail = moduleId ? MODULE_DETAILS[moduleId] : null;
	const info = moduleId ? getRequiredPlanFor(moduleId) : undefined;
	const showcase = moduleId ? getModuleShowcaseOrDefault(moduleId) : null;

	const PlanIcon =
		info?.requiredPlan === 'PLATINA'
			? Diamond
			: info?.requiredPlan === 'OURO'
				? Crown
				: Gem;
	const IconComponent = moduleId ? (MODULE_ICONS[moduleId] ?? Zap) : Zap;

	useEffect(() => {
		if (open && moduleId) {
			setActiveTab('visao-geral');
			setCurrentStepIndex(0);
			setStepKey((k) => k + 1);
		}
	}, [open, moduleId]);

	useEffect(() => {
		setStepKey((k) => k + 1);
	}, []);

	const goNext = () => {
		if (currentStepIndex < steps.length - 1) {
			setCurrentStepIndex((i) => i + 1);
		}
	};

	const goPrev = () => {
		if (currentStepIndex > 0) {
			setCurrentStepIndex((i) => i - 1);
		}
	};

	const planGradient =
		info?.requiredPlan === 'PLATINA'
			? 'from-emerald-600 via-emerald-600 to-lime-600'
			: info?.requiredPlan === 'OURO'
				? 'from-amber-500 via-yellow-500 to-amber-600'
				: 'from-slate-500 via-slate-600 to-slate-700';

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className={cn(
					'flex max-h-[90vh] min-h-[85vh] flex-col overflow-hidden border-0 p-0 gap-0 shadow-2xl',
					'max-w-5xl',
				)}
				showCloseButton={true}
			>
				{moduleId && (detail || hasWalkthrough || showcase) && (
					<>
						{/* Header premium: gradiente + padrão + badge */}
						<DialogHeader className="relative shrink-0 overflow-hidden border-b-0 px-6 py-5 text-left">
							<div
								className={cn(
									'absolute inset-0 bg-gradient-to-br',
									planGradient,
									'opacity-95 dark:opacity-90',
								)}
							/>
							<div
								className="absolute inset-0 opacity-30"
								style={{
									backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
									backgroundSize: '24px 24px',
								}}
							/>
							<div className="relative z-10 space-y-4">
								<div className="flex flex-wrap items-center gap-3">
									<div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 shadow-lg backdrop-blur-sm">
										<IconComponent className="h-7 w-7 text-white" />
									</div>
									<div className="min-w-0 flex-1">
										<Badge className="mb-1.5 gap-1.5 bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white backdrop-blur-sm border-0">
											<PlanIcon className="h-3.5 w-3.5" />
											PLANO {info?.requiredPlan ?? ''}
										</Badge>
										<DialogTitle className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">
											{MODULE_TITLES[moduleId] ?? moduleId}
										</DialogTitle>
										<p className="mt-0.5 text-sm font-medium text-white/90">
											Disponível no plano {info?.planLabel}
										</p>
									</div>
								</div>

								{/* Tabs no header */}
								<Tabs
									value={activeTab}
									onValueChange={(v) => setActiveTab(v as TabValue)}
									className="w-full"
								>
									<TabsList className="h-9 w-full justify-start gap-0 rounded-xl bg-white/15 p-1 backdrop-blur-sm">
										<TabsTrigger
											value="visao-geral"
											className="flex-1 gap-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm text-white/90"
										>
											<LayoutGrid className="h-4 w-4" />
											Visão geral
										</TabsTrigger>
										<TabsTrigger
											value="o-que-oferece"
											className="flex-1 gap-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm text-white/90"
										>
											<Check className="h-4 w-4" />O que oferece
										</TabsTrigger>
										<TabsTrigger
											value="na-pratica"
											className="flex-1 gap-1.5 rounded-lg data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm text-white/90"
										>
											<Sparkles className="h-4 w-4" />
											Na prática
										</TabsTrigger>
									</TabsList>
								</Tabs>
							</div>
						</DialogHeader>

						{/* Conteúdo das abas */}
						<div className="flex-1 overflow-y-auto bg-gradient-to-b from-background to-muted/20 px-6 py-5">
							<Tabs
								value={activeTab}
								onValueChange={(v) => setActiveTab(v as TabValue)}
							>
								<TabsContent
									value="visao-geral"
									className="mt-0 focus-visible:outline-none"
								>
									<div className="space-y-5">
										{detail && (
											<>
												<DialogDescription asChild>
													<p className="text-sm leading-relaxed text-muted-foreground">
														{detail.longDescription}
													</p>
												</DialogDescription>
												<div className="rounded-xl border border-border/60 bg-card p-4">
													<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
														Plano {info?.planLabel} — R${' '}
														{info
															? PLAN_PRICING[info.requiredPlan].toLocaleString(
																	'pt-BR',
																)
															: ''}
														/mês
													</p>
													<p className="mt-1 text-sm text-foreground">
														Este módulo está incluído no plano {info?.planLabel}
														. Entre em contato para ativar ou fazer upgrade.
													</p>
												</div>
											</>
										)}
									</div>
								</TabsContent>

								<TabsContent
									value="o-que-oferece"
									className="mt-0 focus-visible:outline-none"
								>
									<div className="space-y-4">
										<h3 className="text-lg font-bold tracking-tight text-foreground">
											Funcionalidades incluídas
										</h3>
										{detail?.features && detail.features.length > 0 ? (
											<ul className="grid gap-2 sm:grid-cols-2">
												{detail.features.map((feature, i) => (
													<li
														// biome-ignore lint/suspicious/noArrayIndexKey: lista estática de features do módulo
														key={i}
														className="flex gap-2 rounded-xl border border-border/60 bg-card px-4 py-3 transition-colors hover:bg-muted/30"
													>
														<Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-500 mt-0.5" />
														<span className="text-sm text-muted-foreground">
															{feature}
														</span>
													</li>
												))}
											</ul>
										) : (
											<p className="text-sm text-muted-foreground">
												Nenhuma funcionalidade listada.
											</p>
										)}
									</div>
								</TabsContent>

								<TabsContent
									value="na-pratica"
									className="mt-0 focus-visible:outline-none"
								>
									{showcase?.demoType === 'preview' ? (
										<ModulePreview moduleId={moduleId} />
									) : hasWalkthrough && currentStep ? (
										<div
											key={stepKey}
											className="animate-modal-step-in space-y-5"
										>
											<div className="flex items-center justify-between gap-4">
												<div>
													<h3 className="text-xl font-bold tracking-tight text-foreground">
														{currentStep.title}
													</h3>
													<DialogDescription asChild>
														<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
															{currentStep.description}
														</p>
													</DialogDescription>
												</div>
												<div className="flex gap-2 shrink-0">
													<Button
														variant="outline"
														size="sm"
														onClick={goPrev}
														disabled={isFirstStep}
														className="gap-1"
													>
														<ChevronLeft className="h-4 w-4" />
														Anterior
													</Button>
													<Button
														size="sm"
														onClick={goNext}
														disabled={isLastStep}
														className="gap-1 bg-gradient-to-r from-emerald-600 to-emerald-600 text-white"
													>
														Próximo
														<ChevronRight className="h-4 w-4" />
													</Button>
												</div>
											</div>
											<div className="mt-5">
												<WalkthroughVisual step={currentStep} />
											</div>
											<div className="flex items-center justify-between text-xs text-muted-foreground">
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
									) : (
										<div className="space-y-4">
											<p className="text-sm text-muted-foreground">
												Conheça as ações e os próximos passos abaixo para
												começar a usar este módulo.
											</p>
											{showcase && showcase.actions.length > 0 && (
												<div>
													<h4 className="text-sm font-bold text-foreground mb-3">
														Ações principais
													</h4>
													<ActionsListBlock
														actions={showcase.actions.map((a) => ({
															label: a.label,
															description: a.description,
															iconKey: a.iconKey,
														}))}
													/>
												</div>
											)}
										</div>
									)}
								</TabsContent>
							</Tabs>
						</div>

						{/* Seção fixa: Ações e Próximos passos */}
						{showcase &&
							(showcase.actions.length > 0 ||
								showcase.nextSteps.length > 0) && (
								<div className="shrink-0 border-t border-border/60 bg-muted/20 px-6 py-4">
									<h4 className="text-sm font-bold text-foreground mb-3">
										Ações e próximos passos
									</h4>
									<div className="grid gap-4 sm:grid-cols-2">
										{showcase.actions.length > 0 && (
											<div>
												<p className="text-xs font-medium text-muted-foreground mb-2">
													O que você poderá fazer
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
											<div>
												<p className="text-xs font-medium text-muted-foreground mb-2">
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
							)}

						{/* Footer com CTA em destaque */}
						<DialogFooter className="shrink-0 flex-row flex-wrap items-center justify-between gap-4 border-t border-border/60 bg-muted/30 px-6 py-4 backdrop-blur-sm">
							<Button
								variant="outline"
								onClick={() => onOpenChange(false)}
								className="transition-all hover:scale-105"
							>
								Fechar
							</Button>
							<div className="flex items-center gap-3">
								{info && (
									<span className="text-sm font-medium text-muted-foreground hidden sm:inline">
										Plano {info.planLabel} — R${' '}
										{PLAN_PRICING[info.requiredPlan].toLocaleString('pt-BR')}
										/mês
									</span>
								)}
								{info && onGoToPlano ? (
									<Button
										onClick={() => {
											onGoToPlano();
											onOpenChange(false);
										}}
										className={cn(
											'gap-2 bg-gradient-to-r from-emerald-600 to-emerald-600 font-semibold text-white shadow-lg transition-all hover:scale-105 hover:from-emerald-500 hover:to-emerald-500 hover:shadow-xl animate-modal-cta-glow',
										)}
									>
										<Sparkles className="h-4 w-4" />
										Quero este módulo
										<ArrowRight className="h-4 w-4" />
									</Button>
								) : info ? (
									<Button
										asChild
										className={cn(
											'gap-2 bg-gradient-to-r from-emerald-600 to-emerald-600 font-semibold text-white shadow-lg transition-all hover:scale-105 hover:from-emerald-500 hover:to-emerald-500 hover:shadow-xl animate-modal-cta-glow',
										)}
									>
										<a
											href={getPlanContactUrl(info.requiredPlan)}
											target="_blank"
											rel="noopener noreferrer"
										>
											<Sparkles className="h-4 w-4" />
											Quero este módulo
											<ArrowRight className="h-4 w-4" />
										</a>
									</Button>
								) : null}
							</div>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
