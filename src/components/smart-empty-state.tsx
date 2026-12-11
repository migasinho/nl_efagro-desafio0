'use client';

import { ArrowRight, GraduationCap, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MODULE_DETAILS } from '@/lib/plan-features';

interface SmartEmptyStateProps {
	moduleId: string;
	icon: LucideIcon;
	title: string;
	description: string;
	actionLabel: string;
	onAction: () => void;
	/** Texto de pré-requisito (ex: "Cadastre produtos primeiro") */
	prerequisite?: string;
	/** Callback para abrir o tutorial do módulo */
	onTutorial?: () => void;
}

export function SmartEmptyState({
	moduleId,
	icon: Icon,
	title,
	description,
	actionLabel,
	onAction,
	prerequisite,
	onTutorial,
}: SmartEmptyStateProps) {
	const moduleDetails = MODULE_DETAILS[moduleId];
	const features = moduleDetails?.features ?? [];

	return (
		<div className="flex flex-col items-center justify-center py-12 px-4 sm:py-16">
			{/* Icon */}
			<div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-900/30">
				<Icon className="h-10 w-10 text-emerald-500 dark:text-emerald-400" />
			</div>

			{/* Title & Description */}
			<h3 className="mb-2 text-xl font-bold text-center">{title}</h3>
			<p className="mb-6 max-w-md text-center text-sm text-muted-foreground">
				{description}
			</p>

			{/* Prerequisite warning */}
			{prerequisite && (
				<div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
					{prerequisite}
				</div>
			)}

			{/* Features list */}
			{features.length > 0 && (
				<div className="mb-8 w-full max-w-sm">
					<p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						O que você pode fazer aqui
					</p>
					<ul className="space-y-2">
						{features.slice(0, 5).map((feature) => (
							<li
								key={feature}
								className="flex items-start gap-2 text-sm text-muted-foreground"
							>
								<div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
								{feature}
							</li>
						))}
					</ul>
				</div>
			)}

			{/* Actions */}
			<div className="flex flex-wrap items-center justify-center gap-3">
				<Button
					onClick={onAction}
					className="bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700"
				>
					{actionLabel}
					<ArrowRight className="ml-2 h-4 w-4" />
				</Button>
				{onTutorial && (
					<Button variant="outline" onClick={onTutorial}>
						<GraduationCap className="mr-2 h-4 w-4" />
						Ver Tutorial
					</Button>
				)}
			</div>
		</div>
	);
}
