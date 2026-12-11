'use client';

import {
	ChevronLeft,
	ChevronRight,
	Lightbulb,
	PartyPopper,
	Rocket,
	X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ModuleTutorialStep } from '@/lib/module-tutorial-steps';

interface InteractiveTutorialProps {
	steps: ModuleTutorialStep[];
	onClose: () => void;
}

const HIGHLIGHT_CLASSES =
	'ring-2 ring-emerald-500 ring-offset-2 ring-offset-background animate-pulse shadow-lg shadow-emerald-500/30';

export function InteractiveTutorial({
	steps,
	onClose,
}: InteractiveTutorialProps) {
	const [currentStep, setCurrentStep] = useState(0);
	const cardRef = useRef<HTMLDivElement>(null);
	const highlightedRef = useRef<Element | null>(null);

	const step = steps[currentStep];
	const isFirstStep = currentStep === 0;
	const isLastStep = currentStep === steps.length - 1;
	const totalSteps = steps.length;
	const progressPercent = ((currentStep + 1) / totalSteps) * 100;

	const clearHighlight = useCallback(() => {
		if (highlightedRef.current) {
			const prev = highlightedRef.current as HTMLElement;
			for (const cls of HIGHLIGHT_CLASSES.split(' ')) {
				prev.classList.remove(cls);
			}
			prev.style.removeProperty('z-index');
			prev.style.removeProperty('position');
			highlightedRef.current = null;
		}
	}, []);

	// Highlight target element
	useEffect(() => {
		clearHighlight();

		if (!step?.highlight) return;

		const el = document.querySelector(`[data-tutorial="${step.highlight}"]`);
		if (!el) return;

		for (const cls of HIGHLIGHT_CLASSES.split(' ')) {
			el.classList.add(cls);
		}

		const computed = window.getComputedStyle(el);
		if (computed.position === 'static') {
			(el as HTMLElement).style.position = 'relative';
		}
		(el as HTMLElement).style.zIndex = '101';

		el.scrollIntoView({ behavior: 'smooth', block: 'center' });

		highlightedRef.current = el;

		return clearHighlight;
	}, [step?.highlight, clearHighlight]);

	// Focus card on step change
	useEffect(() => {
		cardRef.current?.focus();
	}, []);

	// ESC to close
	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		window.addEventListener('keydown', handleEsc);
		return () => window.removeEventListener('keydown', handleEsc);
	}, [onClose]);

	// Clean up all highlights on unmount
	useEffect(() => {
		return () => {
			// Query all potentially highlighted elements and clean them
			document.querySelectorAll('[data-tutorial]').forEach((el) => {
				const htmlEl = el as HTMLElement;
				for (const cls of HIGHLIGHT_CLASSES.split(' ')) {
					htmlEl.classList.remove(cls);
				}
				htmlEl.style.removeProperty('z-index');
				htmlEl.style.removeProperty('position');
			});
		};
	}, []);

	const goNext = useCallback(() => {
		if (isLastStep) {
			onClose();
		} else {
			setCurrentStep((i) => i + 1);
		}
	}, [isLastStep, onClose]);

	const goPrev = useCallback(() => {
		if (currentStep > 0) setCurrentStep((i) => i - 1);
	}, [currentStep]);

	const goToStep = useCallback(
		(i: number) => {
			if (i >= 0 && i < steps.length) setCurrentStep(i);
		},
		[steps.length],
	);

	if (!step) return null;

	return createPortal(
		<>
			{/* Backdrop — dark overlay with pointer-events-none so module stays interactive */}
			<div
				className="fixed inset-0 z-[100] transition-opacity duration-500 pointer-events-none"
				style={{
					background:
						'radial-gradient(ellipse 60% 50% at 50% 50%, transparent 30%, rgba(0,0,0,0.35) 100%)',
				}}
			/>

			{/* Floating Tutorial Card */}
			<div
				ref={cardRef}
				tabIndex={-1}
				className="fixed z-[9999] bottom-6 right-6 w-[340px] md:w-[380px] max-h-[80vh] pointer-events-auto animate-in slide-in-from-bottom-4 fade-in duration-400 outline-none"
				role="dialog"
				aria-modal="true"
				aria-label={`Tutorial: ${step.title}`}
			>
				<div className="relative rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl shadow-black/20 overflow-hidden">
					{/* Progress bar */}
					<div className="h-1 bg-muted relative overflow-hidden">
						<div
							className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 transition-all duration-700 ease-out"
							style={{ width: `${progressPercent}%` }}
						/>
						<div
							className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent transition-all duration-700"
							style={{ transform: `translateX(${progressPercent - 100}%)` }}
						/>
					</div>

					{/* Content */}
					<div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto">
						{/* Header */}
						<div className="flex items-start gap-3">
							<div
								className={`flex-shrink-0 p-2.5 rounded-xl shadow-lg transition-all duration-300 ${
									isLastStep
										? 'bg-gradient-to-br from-amber-400 to-orange-500'
										: isFirstStep
											? 'bg-gradient-to-br from-emerald-500 to-emerald-600'
											: 'bg-gradient-to-br from-emerald-400 to-teal-500'
								}`}
							>
								{isFirstStep ? (
									<Rocket className="h-5 w-5 text-white" />
								) : isLastStep ? (
									<PartyPopper className="h-5 w-5 text-white" />
								) : (
									<Lightbulb className="h-5 w-5 text-white" />
								)}
							</div>

							<div className="flex-1 min-w-0">
								<div className="flex items-center gap-2 mb-1">
									<Badge
										variant="secondary"
										className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
									>
										{currentStep + 1}/{totalSteps}
									</Badge>
									{step.highlight && (
										<Badge
											variant="outline"
											className="text-[10px] px-1.5 py-0.5 border-emerald-400 text-emerald-600 dark:text-emerald-400"
										>
											Veja no módulo
										</Badge>
									)}
								</div>
								<h3 className="font-bold text-base leading-snug">
									{step.title}
								</h3>
							</div>

							<Button
								variant="ghost"
								size="icon"
								className="flex-shrink-0 h-7 w-7 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors"
								onClick={onClose}
								aria-label="Fechar tutorial"
							>
								<X className="h-3.5 w-3.5" />
							</Button>
						</div>

						{/* Description */}
						<p className="text-sm text-muted-foreground leading-relaxed">
							{step.description}
						</p>

						{/* Tips */}
						{step.tips && step.tips.length > 0 && (
							<div className="bg-accent/60 rounded-xl p-3.5 border border-border/40">
								<div className="flex items-center gap-1.5 mb-2.5">
									<Lightbulb className="h-3.5 w-3.5 text-amber-500" />
									<span className="text-[10px] font-bold text-accent-foreground/70 uppercase tracking-widest">
										Dicas
									</span>
								</div>
								<ul className="space-y-2">
									{step.tips.map((tip, index) => (
										<li
											// biome-ignore lint/suspicious/noArrayIndexKey: já combinado com currentStep, tips é lista estática do step atual
											key={`${currentStep}-${index}`}
											className="flex items-start gap-2 text-[13px] text-accent-foreground leading-snug animate-in slide-in-from-left-2 fade-in"
											style={{
												animationDelay: `${index * 80}ms`,
												animationFillMode: 'both',
											}}
										>
											<span className="leading-snug">{tip}</span>
										</li>
									))}
								</ul>
							</div>
						)}

						{/* Step dots */}
						<div className="flex justify-center items-center gap-1 pt-1">
							{steps.map((_, index) => (
								<button
									// biome-ignore lint/suspicious/noArrayIndexKey: pontos de progresso, quantidade fixa de steps
									key={index}
									onClick={() => goToStep(index)}
									aria-label={`Ir para passo ${index + 1}`}
									className={`rounded-full transition-all duration-300 ${
										index === currentStep
											? 'w-6 h-2 bg-emerald-500 shadow-sm shadow-emerald-500/40'
											: index < currentStep
												? 'w-2 h-2 bg-emerald-400/60 hover:bg-emerald-400'
												: 'w-2 h-2 bg-muted-foreground/20 hover:bg-muted-foreground/40'
									}`}
								/>
							))}
						</div>
					</div>

					{/* Footer */}
					<div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-border/40 bg-muted/30">
						<Button
							variant="ghost"
							size="sm"
							onClick={onClose}
							className="text-xs text-muted-foreground hover:text-foreground h-8"
						>
							Sair do tutorial
						</Button>

						<div className="flex items-center gap-1.5">
							{!isFirstStep && (
								<Button
									variant="outline"
									size="sm"
									onClick={goPrev}
									className="h-8 px-2.5 text-xs gap-1"
								>
									<ChevronLeft className="h-3.5 w-3.5" />
									Anterior
								</Button>
							)}

							<Button
								size="sm"
								onClick={goNext}
								className={`h-8 px-3 text-xs gap-1 font-semibold transition-all duration-300 ${
									isLastStep
										? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/30'
										: 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md shadow-emerald-500/30'
								}`}
							>
								{isLastStep ? (
									<>
										<PartyPopper className="h-3.5 w-3.5" />
										Concluir
									</>
								) : (
									<>
										Próximo
										<ChevronRight className="h-3.5 w-3.5" />
									</>
								)}
							</Button>
						</div>
					</div>
				</div>
			</div>
		</>,
		document.body,
	);
}
