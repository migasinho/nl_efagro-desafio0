'use client';

import {
	ArrowRight,
	Bot,
	Check,
	Crown,
	Diamond,
	Eye,
	Gem,
	Headphones,
	Lock,
	MessageSquare,
	Power,
	Shield,
	TrendingUp,
	Users,
	Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useEstoque } from '@/components/estoque-context';
import {
	MODULE_ICONS,
	ModuleDetailModal,
} from '@/components/module-detail-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
} from '@/components/ui/card';
import {
	MODULE_PLAN_MAP,
	MODULE_TITLES,
	PLAN_BENEFITS,
	PLAN_LABELS,
	PLAN_PRICING,
	PLAN_TAGLINES,
	type PlanType,
	planLevel,
} from '@/lib/plan-features';

const PLAN_ORDER: PlanType[] = ['PRATA', 'OURO', 'PLATINA'];

const STORE_URL =
	'https://profissao-laser-profissao-laser-front.1nwz76.easypanel.host/store';

/** Módulos visíveis na lista (exclui a própria página) */
const MODULES_FOR_LIST = MODULE_PLAN_MAP.filter(
	(m) => m.component !== 'controle-plano',
);

export function ControlePlano() {
	const { company, canAccessByPlan, isOnlyProfissao } = useEstoque();
	const currentPlan = (company?.plan as PlanType) ?? null;
	const effectivePlan = isOnlyProfissao ? null : currentPlan;
	const [openModuleId, setOpenModuleId] = useState<string | null>(null);

	const totalModules = MODULES_FOR_LIST.length;
	const includedCount = MODULES_FOR_LIST.filter((m) =>
		canAccessByPlan(m.component),
	).length;
	const hasIA = effectivePlan === 'PLATINA';

	const modulesByCategory = {
		essenciais: MODULES_FOR_LIST.filter((m) => m.requiredPlan === 'PRATA'),
		avancados: MODULES_FOR_LIST.filter((m) => m.requiredPlan === 'OURO'),
		iaWhatsApp: MODULES_FOR_LIST.filter((m) => m.requiredPlan === 'PLATINA'),
	};

	const allIncludedInCategory = (mods: typeof MODULES_FOR_LIST) =>
		mods.every((m) => canAccessByPlan(m.component));

	return (
		<div className="flex flex-col min-h-0">
			{/* Header: gradiente escuro + padrão */}
			<div
				data-tutorial="plano-atual"
				className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 p-6 md:p-8"
			>
				<div
					className="absolute inset-0 opacity-[0.07]"
					style={{
						backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0V0zm20 20h20v20H20V20z' fill='%23fff' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
					}}
				/>
				<div className="relative">
					<p className="text-xs font-medium uppercase tracking-widest text-white/70">
						{isOnlyProfissao ? 'Sistema' : 'Meu Plano'}
					</p>
					<div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
						<div className="space-y-2">
							<Badge
								variant="secondary"
								className="border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white"
							>
								<Diamond className="mr-1.5 h-3 w-3" />
								{effectivePlan
									? `Plano ${PLAN_LABELS[effectivePlan]}`
									: 'Nenhum plano ativo'}
							</Badge>
							<h1 className="text-3xl font-bold tracking-tight md:text-4xl">
								{isOnlyProfissao ? (
									<span className="text-white">
										Desbloqueie o Sistema Completo
									</span>
								) : (
									<>
										<span className="text-white">Plano </span>
										<span
											className={
												effectivePlan === 'PLATINA'
													? 'text-lime-400'
													: effectivePlan === 'OURO'
														? 'text-amber-400'
														: 'text-slate-300'
											}
										>
											{effectivePlan ? PLAN_LABELS[effectivePlan] : '—'}
										</span>
									</>
								)}
							</h1>
							<p className="text-sm text-white/80">
								{isOnlyProfissao
									? 'Você usa o Profissão Laser. Assine um plano para acessar todos os módulos de gestão.'
									: effectivePlan === 'PLATINA'
										? 'Tudo + IA WhatsApp 24/7'
										: effectivePlan === 'OURO'
											? 'Gestão completa + IA de prévias'
											: 'Sistema completo de gestão empresarial'}
							</p>
						</div>
						<div className="flex flex-col items-start md:items-end">
							<span className="text-4xl font-bold text-white md:text-5xl">
								{effectivePlan ? (
									<>
										<span className="text-lg font-normal text-white/80">
											R${' '}
										</span>
										{PLAN_PRICING[effectivePlan]}
										<span className="text-lg font-normal text-white/80">
											/mês
										</span>
									</>
								) : (
									<span className="text-lg font-normal text-white/80">
										Escolha um plano abaixo
									</span>
								)}
							</span>
						</div>
					</div>

					{/* Cards de métricas */}
					<div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
						<div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
							<div className="flex items-center gap-2 text-white/70">
								<Users className="h-4 w-4" />
								<span className="text-xs font-medium">
									Profissionais ativos
								</span>
							</div>
							<p className="mt-1 text-xl font-semibold text-white">∞</p>
						</div>
						<div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
							<div className="flex items-center gap-2 text-white/70">
								<Zap className="h-4 w-4" />
								<span className="text-xs font-medium">Módulos ativos</span>
							</div>
							<p className="mt-1 text-xl font-semibold text-white">
								{includedCount}/{totalModules}
							</p>
							<div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
								<div
									className="h-full rounded-full bg-emerald-400 transition-all"
									style={{
										width: `${totalModules ? (includedCount / totalModules) * 100 : 0}%`,
									}}
								/>
							</div>
						</div>
						<div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
							<div className="flex items-center gap-2 text-white/70">
								<MessageSquare className="h-4 w-4" />
								<span className="text-xs font-medium">IA WhatsApp</span>
							</div>
							<p className="mt-1 flex items-center gap-1.5 text-xl font-semibold">
								{hasIA ? (
									<>
										<span className="text-emerald-400">ON</span>
										<Power className="h-4 w-4 text-emerald-400" />
									</>
								) : (
									<span className="text-white/50">OFF</span>
								)}
							</p>
						</div>
						<div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
							<div className="flex items-center gap-2 text-white/70">
								<TrendingUp className="h-4 w-4" />
								<span className="text-xs font-medium">Custo flexível</span>
							</div>
							<p className="mt-1 text-xl font-semibold text-white">
								{effectivePlan ? `R$ ${PLAN_PRICING[effectivePlan]}` : '—'}
							</p>
						</div>
					</div>
				</div>
			</div>

			{/* Seção: Seus Módulos */}
			<div data-tutorial="plano-modulos" className="mt-8">
				<h2 className="text-xl font-bold tracking-tight text-foreground">
					Seus Módulos
				</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					{includedCount} de {totalModules} módulos disponíveis no seu plano
				</p>

				<div className="mt-6 space-y-8">
					{/* Essenciais */}
					<div>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div className="flex items-center gap-2">
								<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
									<Shield className="h-5 w-5 text-slate-600 dark:text-slate-400" />
								</div>
								<div>
									<h3 className="font-semibold text-foreground">Essenciais</h3>
									<p className="text-xs text-muted-foreground">
										Incluídos em todos os planos
									</p>
								</div>
							</div>
							{allIncludedInCategory(modulesByCategory.essenciais) && (
								<Badge className="gap-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400">
									<Check className="h-3 w-3" />
									Todos incluídos
								</Badge>
							)}
						</div>
						<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{modulesByCategory.essenciais.map((mod) => {
								const hasAccess = canAccessByPlan(mod.component);
								const Title = MODULE_ICONS[mod.component] ?? Zap;
								return (
									<div
										key={mod.component}
										role={hasAccess ? undefined : 'button'}
										tabIndex={hasAccess ? undefined : 0}
										onClick={
											hasAccess
												? undefined
												: () => setOpenModuleId(mod.component)
										}
										onKeyDown={
											hasAccess
												? undefined
												: (e) =>
														e.key === 'Enter' && setOpenModuleId(mod.component)
										}
										className={`group relative flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-all ${
											!hasAccess
												? 'cursor-pointer hover:border-primary/30 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ring'
												: ''
										}`}
									>
										<div
											className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
												hasAccess
													? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'
													: 'bg-muted text-muted-foreground'
											}`}
										>
											<Title className="h-4 w-4" />
										</div>
										<span className="flex-1 truncate text-sm font-medium">
											{MODULE_TITLES[mod.component] ?? mod.component}
										</span>
										{hasAccess ? (
											<Check className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-500" />
										) : (
											<>
												<Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
												<div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary/90 opacity-0 transition-opacity group-hover:opacity-100">
													<span className="flex items-center gap-2 rounded-md bg-background px-3 py-1.5 text-sm font-medium text-primary">
														<Eye className="h-4 w-4" />
														Ver módulo
														<ArrowRight className="h-3.5 w-3.5" />
													</span>
												</div>
											</>
										)}
									</div>
								);
							})}
						</div>
					</div>

					{/* Avançados */}
					<div>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div className="flex items-center gap-2">
								<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
									<Crown className="h-5 w-5 text-amber-600 dark:text-amber-500" />
								</div>
								<div>
									<h3 className="font-semibold text-foreground">Avançados</h3>
									<p className="text-xs text-muted-foreground">
										Plano Ouro e Platina
									</p>
								</div>
							</div>
							{allIncludedInCategory(modulesByCategory.avancados) && (
								<Badge className="gap-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400">
									<Check className="h-3 w-3" />
									Todos incluídos
								</Badge>
							)}
						</div>
						<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{modulesByCategory.avancados.map((mod) => {
								const hasAccess = canAccessByPlan(mod.component);
								const Title = MODULE_ICONS[mod.component] ?? Zap;
								return (
									<div
										key={mod.component}
										role={hasAccess ? undefined : 'button'}
										tabIndex={hasAccess ? undefined : 0}
										onClick={
											hasAccess
												? undefined
												: () => setOpenModuleId(mod.component)
										}
										onKeyDown={
											hasAccess
												? undefined
												: (e) =>
														e.key === 'Enter' && setOpenModuleId(mod.component)
										}
										className={`group relative flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-all ${
											!hasAccess
												? 'cursor-pointer hover:border-primary/30 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ring'
												: ''
										}`}
									>
										<div
											className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
												hasAccess
													? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'
													: 'bg-muted text-muted-foreground'
											}`}
										>
											<Title className="h-4 w-4" />
										</div>
										<span className="flex-1 truncate text-sm font-medium">
											{MODULE_TITLES[mod.component] ?? mod.component}
										</span>
										{hasAccess ? (
											<Check className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-500" />
										) : (
											<>
												<Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
												<div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary/90 opacity-0 transition-opacity group-hover:opacity-100">
													<span className="flex items-center gap-2 rounded-md bg-background px-3 py-1.5 text-sm font-medium text-primary">
														<Eye className="h-4 w-4" />
														Ver módulo
														<ArrowRight className="h-3.5 w-3.5" />
													</span>
												</div>
											</>
										)}
									</div>
								);
							})}
						</div>
					</div>

					{/* IA + WhatsApp */}
					<div>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div className="flex items-center gap-2">
								<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
									<Bot className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="font-semibold text-foreground">
										IA + WhatsApp
									</h3>
									<p className="text-xs text-muted-foreground">
										Exclusivo Plano Platina
									</p>
								</div>
							</div>
							{allIncludedInCategory(modulesByCategory.iaWhatsApp) && (
								<Badge className="gap-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400">
									<Check className="h-3 w-3" />
									Todos incluídos
								</Badge>
							)}
						</div>
						<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{modulesByCategory.iaWhatsApp.map((mod) => {
								const hasAccess = canAccessByPlan(mod.component);
								const Title = MODULE_ICONS[mod.component] ?? Bot;
								return (
									<div
										key={mod.component}
										role={hasAccess ? undefined : 'button'}
										tabIndex={hasAccess ? undefined : 0}
										onClick={
											hasAccess
												? undefined
												: () => setOpenModuleId(mod.component)
										}
										onKeyDown={
											hasAccess
												? undefined
												: (e) =>
														e.key === 'Enter' && setOpenModuleId(mod.component)
										}
										className={`group relative flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2.5 transition-all dark:border-emerald-800/50 dark:bg-emerald-950/20 ${
											!hasAccess
												? 'cursor-pointer hover:border-emerald-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500'
												: ''
										}`}
									>
										<div
											className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
												hasAccess
													? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'
													: 'bg-muted text-muted-foreground'
											}`}
										>
											<Title className="h-4 w-4" />
										</div>
										<span className="flex-1 truncate text-sm font-medium">
											{MODULE_TITLES[mod.component] ?? mod.component}
										</span>
										{hasAccess ? (
											<Check className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-500" />
										) : (
											<>
												<Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
												<div className="absolute inset-0 flex items-center justify-center rounded-lg bg-emerald-600/90 opacity-0 transition-opacity group-hover:opacity-100">
													<span className="flex items-center gap-2 rounded-md bg-background px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
														<Eye className="h-4 w-4" />
														Ver módulo
														<ArrowRight className="h-3.5 w-3.5" />
													</span>
												</div>
											</>
										)}
									</div>
								);
							})}
						</div>
					</div>
				</div>
			</div>

			<ModuleDetailModal
				moduleId={openModuleId}
				open={!!openModuleId}
				onOpenChange={(open) => !open && setOpenModuleId(null)}
				onGoToPlano={
					isOnlyProfissao
						? () => {
								setOpenModuleId(null);
							}
						: undefined
				}
			/>

			{/* Compare os Planos */}
			<div className="mt-12">
				<h2 className="text-xl font-bold tracking-tight text-foreground">
					Compare os Planos
				</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Escolha o plano ideal para o tamanho da sua empresa
				</p>

				<div className="mt-6 grid gap-4 md:grid-cols-3">
					{PLAN_ORDER.map((plan) => {
						const isCurrent = effectivePlan === plan;
						const isInferior =
							effectivePlan && planLevel(effectivePlan) > planLevel(plan);

						const cardStyles = {
							PRATA: 'border-slate-200 dark:border-slate-700',
							OURO: 'border-amber-200 dark:border-amber-800',
							PLATINA: isCurrent
								? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/10'
								: 'border-emerald-200 dark:border-emerald-800',
						};

						const headerBg = {
							PRATA: 'bg-slate-100 dark:bg-slate-800',
							OURO: 'bg-amber-100 dark:bg-amber-900/40',
							PLATINA: 'bg-emerald-600 dark:bg-emerald-700',
						};

						const PlanIcon =
							plan === 'PLATINA' ? Diamond : plan === 'OURO' ? Crown : Gem;

						return (
							<Card
								key={plan}
								className={`relative flex flex-col transition-all ${cardStyles[plan]}`}
							>
								{isCurrent && (
									<Badge className="absolute -top-2 right-4 bg-emerald-600 text-white hover:bg-emerald-600">
										Seu plano
									</Badge>
								)}
								<CardHeader className="pb-2">
									<div
										className={`inline-flex w-fit items-center gap-2 rounded-lg px-3 py-2 ${headerBg[plan]}`}
									>
										<div
											className={`flex h-8 w-8 items-center justify-center rounded-full ${
												plan === 'PLATINA'
													? 'bg-white/20 text-white'
													: plan === 'OURO'
														? 'bg-amber-600/20 text-amber-700 dark:text-amber-400'
														: 'bg-slate-600/20 text-slate-700 dark:text-slate-400'
											}`}
										>
											<PlanIcon className="h-4 w-4" />
										</div>
										<span
											className={`font-semibold ${
												plan === 'PLATINA'
													? 'text-white'
													: plan === 'OURO'
														? 'text-amber-800 dark:text-amber-200'
														: 'text-slate-800 dark:text-slate-200'
											}`}
										>
											{PLAN_LABELS[plan]}
										</span>
									</div>
									<div className="mt-4">
										<p className="text-2xl font-bold text-foreground">
											R$ {PLAN_PRICING[plan]}
											<span className="text-sm font-normal text-muted-foreground">
												/mês
											</span>
										</p>
										<CardDescription className="mt-1">
											{PLAN_TAGLINES[plan]}
										</CardDescription>
									</div>
								</CardHeader>
								<CardContent className="flex-1 space-y-3">
									<ul className="space-y-2 text-sm text-muted-foreground">
										{PLAN_BENEFITS[plan].slice(0, 3).map((benefit, i) => (
											// biome-ignore lint/suspicious/noArrayIndexKey: lista estática (constante PLAN_BENEFITS)
											<li key={i} className="flex gap-2">
												<Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-500 mt-0.5" />
												<span>{benefit}</span>
											</li>
										))}
									</ul>
									{plan === 'PLATINA' && (
										<div className="flex items-center gap-2 text-sm">
											<Bot className="h-4 w-4 text-emerald-500" />
											<span>IA WhatsApp 24/7</span>
										</div>
									)}
									{plan === 'PLATINA' && (
										<div className="flex items-center gap-2 text-sm">
											<Headphones className="h-4 w-4 text-emerald-500" />
											<span>Atendimento automático completo</span>
										</div>
									)}
								</CardContent>
								<CardFooter className="pt-4">
									{isCurrent ? (
										<Button
											className="w-full bg-emerald-600 hover:bg-emerald-700"
											disabled
										>
											Seu plano atual
										</Button>
									) : isInferior ? (
										<Button variant="secondary" className="w-full" disabled>
											Plano inferior ao atual
										</Button>
									) : (
										<Button className="w-full" asChild>
											<a
												href={STORE_URL}
												target="_blank"
												rel="noopener noreferrer"
											>
												Comprar
											</a>
										</Button>
									)}
								</CardFooter>
							</Card>
						);
					})}
				</div>
			</div>
		</div>
	);
}
