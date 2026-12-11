'use client';

import {
	BarChart3,
	Bot,
	Calculator,
	Calendar,
	Check,
	CircleDollarSign,
	Clock,
	CreditCard,
	FileText,
	Folder,
	Image,
	MessageCircle,
	Package,
	PenTool,
	Settings,
	Shield,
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
import type {
	WalkthroughStep,
	WalkthroughStepAction,
} from '@/lib/module-walkthrough';
import { cn } from '@/lib/utils';

const ACTION_ICON_MAP: Record<
	string,
	React.ComponentType<{ className?: string }>
> = {
	BarChart3,
	Bot,
	Calculator,
	Calendar,
	Check,
	CircleDollarSign,
	Clock,
	CreditCard,
	FileText,
	Folder,
	Image,
	MessageCircle,
	Package,
	PenTool,
	Settings,
	Shield,
	ShoppingCart,
	Sparkles,
	Store,
	TrendingUp,
	Upload,
	Users,
	Wallet,
	Wand2,
	Zap,
};

function MockChatWindow({
	messages,
}: {
	messages: { from: 'user' | 'ia'; text: string }[];
}) {
	return (
		<div className="animate-modal-card-enter rounded-2xl border border-border/80 bg-gradient-to-b from-muted/40 to-muted/20 p-5 shadow-lg shadow-black/5 transition-shadow duration-300 hover:shadow-xl dark:shadow-black/20">
			<div className="mb-4 flex items-center gap-2 rounded-lg bg-background/60 px-3 py-2 text-xs font-medium text-muted-foreground backdrop-blur-sm">
				<MessageCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
				<span>WhatsApp · Atendimento 24/7</span>
			</div>
			<div className="space-y-3">
				{messages.map((msg, i) => (
					<div
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className={cn(
							'max-w-[88%] rounded-2xl px-4 py-2.5 text-sm shadow-md transition-transform duration-200 hover:scale-[1.01]',
							msg.from === 'user'
								? 'ml-auto bg-gradient-to-r from-emerald-600 to-emerald-600 text-white animate-modal-bubble-user'
								: 'bg-card border border-border/60 text-foreground animate-modal-bubble-ia',
						)}
						style={{ animationDelay: `${i * 120}ms` }}
					>
						<p className="text-xs font-semibold opacity-90">
							{msg.from === 'user' ? 'Cliente' : 'IA'}
						</p>
						<p className="mt-0.5 leading-relaxed">{msg.text}</p>
					</div>
				))}
			</div>
		</div>
	);
}

function MockFormBlock({
	fields,
}: {
	fields: { label: string; value?: string }[];
}) {
	return (
		<div className="animate-modal-card-enter rounded-2xl border border-border/80 bg-card p-5 shadow-lg shadow-black/5 transition-all duration-300 hover:shadow-xl dark:shadow-black/20">
			<div className="space-y-4">
				{fields.map((field, i) => (
					<div
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className="flex flex-col gap-1 rounded-xl border border-border/50 bg-muted/20 px-4 py-3 transition-colors hover:bg-muted/30"
						style={{ animationDelay: `${i * 80}ms` }}
					>
						<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							{field.label}
						</p>
						<p className="text-sm font-medium text-foreground">
							{field.value ?? '—'}
						</p>
					</div>
				))}
			</div>
		</div>
	);
}

function MockListBlock({
	items,
}: {
	items: { title: string; subtitle?: string }[];
}) {
	return (
		<div className="animate-modal-card-enter overflow-hidden rounded-2xl border border-border/80 bg-card shadow-lg shadow-black/5 transition-all duration-300 hover:shadow-xl dark:shadow-black/20">
			<ul className="divide-y divide-border/60">
				{items.map((item, i) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className="flex items-center justify-between px-5 py-4 transition-colors hover:bg-muted/30"
					>
						<div>
							<p className="text-sm font-semibold text-foreground">
								{item.title}
							</p>
							{item.subtitle && (
								<p className="mt-0.5 text-xs text-muted-foreground">
									{item.subtitle}
								</p>
							)}
						</div>
						<div className="h-2 w-2 rounded-full bg-emerald-500" />
					</li>
				))}
			</ul>
		</div>
	);
}

function MockDashboardCards({
	cards,
}: {
	cards: { label: string; value: string }[];
}) {
	return (
		<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
			{cards.map((card, i) => (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
					key={i}
					className="animate-modal-card-enter rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/30 p-4 shadow-lg shadow-black/5 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-emerald-500/10 dark:shadow-black/20"
					style={{ animationDelay: `${i * 70}ms` }}
				>
					<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
						{card.label}
					</p>
					<p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
						{card.value}
					</p>
				</div>
			))}
		</div>
	);
}

function KeyPointsBlock({ points }: { points: string[] }) {
	return (
		<ul className="space-y-3">
			{points.map((point, i) => (
				<li
					// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
					key={i}
					className="animate-modal-card-enter flex gap-3 rounded-xl border border-border/60 bg-gradient-to-r from-emerald-500/5 to-transparent px-4 py-3 transition-all duration-200 hover:from-emerald-500/10 hover:shadow-md"
					style={{ animationDelay: `${i * 80}ms` }}
				>
					<span
						className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 animate-modal-check-in"
						style={{ animationDelay: `${i * 60}ms` }}
					>
						<Check className="h-3.5 w-3.5" strokeWidth={2.5} />
					</span>
					<span className="text-sm font-medium text-foreground leading-snug">
						{point}
					</span>
				</li>
			))}
		</ul>
	);
}

function MockPreviewFlow({
	title,
	steps: stepLabels,
}: {
	title: string;
	steps: string[];
}) {
	return (
		<div className="animate-modal-card-enter rounded-2xl border border-border/80 bg-card p-5 shadow-lg shadow-black/5 transition-all duration-300 hover:shadow-xl dark:shadow-black/20">
			<p className="mb-4 text-sm font-bold text-foreground">{title}</p>
			<ol className="space-y-3">
				{stepLabels.map((label, i) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className="flex gap-3 rounded-xl bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
					>
						<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-sm font-bold text-white shadow-md">
							{i + 1}
						</span>
						<span className="text-sm font-medium text-foreground leading-snug">
							{label}
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}

export function ActionsListBlock({
	actions,
}: {
	actions: WalkthroughStepAction[];
}) {
	return (
		<ul className="space-y-3">
			{actions.map((action, i) => {
				const Icon = action.iconKey
					? (ACTION_ICON_MAP[action.iconKey] ?? Zap)
					: Zap;
				return (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className="animate-modal-card-enter flex gap-3 rounded-xl border border-border/60 bg-gradient-to-r from-emerald-500/5 to-transparent px-4 py-3 transition-all duration-200 hover:from-emerald-500/10 hover:shadow-md"
						style={{ animationDelay: `${i * 80}ms` }}
					>
						<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
							<Icon className="h-4 w-4" />
						</span>
						<div className="min-w-0 flex-1">
							<p className="text-sm font-semibold text-foreground">
								{action.label}
							</p>
							{action.description && (
								<p className="mt-0.5 text-xs text-muted-foreground">
									{action.description}
								</p>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}

export function NextStepsFlowBlock({
	steps,
	showTitle = true,
}: {
	steps: string[];
	showTitle?: boolean;
}) {
	return (
		<div className="animate-modal-card-enter rounded-2xl border border-border/80 bg-card p-5 shadow-lg shadow-black/5 transition-all duration-300 hover:shadow-xl dark:shadow-black/20">
			{showTitle && (
				<p className="mb-4 text-sm font-bold text-foreground">
					Próximos passos após adquirir
				</p>
			)}
			<ol className={cn('space-y-3', !showTitle && 'mt-0')}>
				{steps.map((label, i) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: conteúdo estático de ilustração/onboarding, vindo de props constantes
						key={i}
						className="flex gap-3 rounded-xl bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
					>
						<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-sm font-bold text-white shadow-md">
							{i + 1}
						</span>
						<span className="text-sm font-medium text-foreground leading-snug">
							{label}
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}

export interface WalkthroughVisualProps {
	step: WalkthroughStep;
	className?: string;
}

/** Renderiza o visual do passo conforme visualType e visualPayload. */
export function WalkthroughVisual({
	step,
	className: _className,
}: WalkthroughVisualProps) {
	const payload = step.visualPayload;
	if (!payload) return null;

	switch (step.visualType) {
		case 'mock-chat':
			return payload.messages?.length ? (
				<MockChatWindow messages={payload.messages} />
			) : null;
		case 'mock-form':
			return payload.fields?.length ? (
				<MockFormBlock fields={payload.fields} />
			) : null;
		case 'mock-list':
			return payload.items?.length ? (
				<MockListBlock items={payload.items} />
			) : null;
		case 'mock-dashboard':
			return payload.cards?.length ? (
				<MockDashboardCards cards={payload.cards} />
			) : null;
		case 'key-points':
			return payload.points?.length ? (
				<KeyPointsBlock points={payload.points} />
			) : null;
		case 'mock-preview':
			return payload.title && payload.steps?.length ? (
				<MockPreviewFlow title={payload.title} steps={payload.steps} />
			) : null;
		case 'actions-list':
			return payload.actions?.length ? (
				<ActionsListBlock actions={payload.actions} />
			) : null;
		case 'next-steps-flow':
			return payload.steps?.length ? (
				<NextStepsFlowBlock steps={payload.steps} />
			) : null;
		default:
			return null;
	}
}
