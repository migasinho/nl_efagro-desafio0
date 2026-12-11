'use client';

import {
	ArrowRight,
	Check,
	ChevronLeft,
	ChevronRight,
	Factory,
	HelpCircle,
	Loader2,
	Lock,
	MessageSquare,
	Package,
	Palette,
	ShoppingCart,
	Sparkles,
	Store,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useEstoque } from '@/components/estoque-context';
import { OmniIAConfig } from '@/components/omni-ia-config';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { getCatalogTemplate } from '@/lib/catalog-templates';
import {
	CANAIS_VENDA,
	MATERIAS_PRIMAS,
	SEGMENTOS,
	VOLUMES_SKU,
} from '@/lib/segmentos';

const TOTAL_STEPS = 6;

const WHATSAPP_TREINAMENTO = '5515997438186';
const WHATSAPP_MSG = encodeURIComponent(
	'Olá! Estou no onboarding do sistema e gostaria de agendar um treinamento.',
);
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_TREINAMENTO}?text=${WHATSAPP_MSG}`;

const STEP_META = [
	{ label: 'Negócio', icon: Store },
	{ label: 'Volume', icon: Package },
	{ label: 'Canais', icon: ShoppingCart },
	{ label: 'Materiais', icon: Palette },
	{ label: 'Produtos', icon: Factory },
	{ label: 'IA', icon: MessageSquare },
] as const;

interface OnboardingWizardProps {
	/** Controle externo: se passado, o wizard é controlado pelo caller */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}

export function OnboardingWizard({
	open: controlledOpen,
	onOpenChange,
}: OnboardingWizardProps = {}) {
	const { company, canAccessByPlan } = useEstoque();
	const router = useRouter();
	const [internalOpen, setInternalOpen] = useState(false);
	const [step, setStep] = useState(0);
	const [saving, setSaving] = useState(false);

	const isControlled = controlledOpen !== undefined;
	const open = isControlled ? controlledOpen : internalOpen;
	const setOpen = (v: boolean) => {
		if (isControlled) {
			onOpenChange?.(v);
		} else {
			setInternalOpen(v);
		}
	};

	const [segmento, setSegmento] = useState<string>('');
	const [volume, setVolume] = useState<string>('');
	const [canais, setCanais] = useState<string[]>([]);
	const [materias, setMaterias] = useState<string[]>([]);

	// Step 4 — seleção de produtos do catálogo
	const [produtosSelecionados, setProdutosSelecionados] = useState<Set<string>>(
		new Set(),
	);
	// Step 5 — Omni (instância IA/WhatsApp)
	const [creatingOmni, setCreatingOmni] = useState(false);
	const [omniCreated, setOmniCreated] = useState(false);

	const template = useMemo(() => getCatalogTemplate(segmento), [segmento]);
	const temOmni = canAccessByPlan('omni');

	// Pré-seleciona todos os produtos quando chega no step 4
	useEffect(() => {
		if (template && produtosSelecionados.size === 0) {
			setProdutosSelecionados(new Set(template.produtos.map((p) => p.name)));
		}
	}, [template, produtosSelecionados.size]);

	const needsOnboarding = useMemo(() => {
		if (!company) return false;
		if (company.segmento && company.segmento.length > 0) return false;
		const done = (company.onboarding_data as { completed_at?: string } | null)
			?.completed_at;
		return !done;
	}, [company]);

	// Auto-abre apenas no modo não-controlado (mantém compatibilidade caso seja
	// usado stand-alone). No modo controlado, o caller decide quando abrir.
	useEffect(() => {
		if (!isControlled && needsOnboarding) {
			const t = setTimeout(() => setInternalOpen(true), 400);
			return () => clearTimeout(t);
		}
	}, [isControlled, needsOnboarding]);

	const toggle = (arr: string[], setArr: (v: string[]) => void, id: string) => {
		setArr(arr.includes(id) ? arr.filter((i) => i !== id) : [...arr, id]);
	};

	const toggleProduto = (name: string) => {
		setProdutosSelecionados((prev) => {
			const next = new Set(prev);
			if (next.has(name)) next.delete(name);
			else next.add(name);
			return next;
		});
	};

	const canAdvance = () => {
		if (step === 0) return segmento.length > 0;
		if (step === 1) return volume.length > 0;
		if (step === 2) return canais.length > 0;
		return true;
	};

	const importarProdutos = async () => {
		if (!template || produtosSelecionados.size === 0) return;
		const produtos = template.produtos.filter((p) =>
			produtosSelecionados.has(p.name),
		);
		const res = await fetch('/api/produto/bulk-import', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ produtos }),
		});
		if (!res.ok) {
			const data = await res.json().catch(() => null);
			throw new Error(data?.error || 'Falha ao importar produtos');
		}
	};

	const criarOmni = async () => {
		setCreatingOmni(true);
		try {
			const res = await fetch('/api/omni/instance/create', { method: 'POST' });
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || 'Falha ao criar instância');
			setOmniCreated(true);
			toast.success(
				'Instância de IA criada! Escaneie o QR Code no módulo Omni.',
			);
		} catch (err) {
			console.error(err);
			toast.error(
				err instanceof Error ? err.message : 'Não foi possível criar',
			);
		} finally {
			setCreatingOmni(false);
		}
	};

	const handleSave = async (skipped = false) => {
		setSaving(true);
		try {
			// Importa produtos selecionados antes de concluir (se houver)
			if (!skipped && produtosSelecionados.size > 0 && template) {
				try {
					await importarProdutos();
				} catch (err) {
					console.error('[onboarding] falha ao importar produtos:', err);
					toast.error(
						err instanceof Error
							? err.message
							: 'Falha ao importar produtos — tente pela tela de estoque',
					);
				}
			}

			const res = await fetch('/api/company/onboarding', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					segmento,
					skipped,
					onboarding_data: {
						segmento,
						volume_skus: volume,
						canais_venda: canais,
						materias_primas: materias,
						produtos_importados: skipped ? 0 : produtosSelecionados.size,
						omni_criado: omniCreated,
					},
				}),
			});
			if (!res.ok) throw new Error('Falha ao salvar');
			if (skipped) {
				toast.success('Você pode retomar a configuração a qualquer momento.');
			} else {
				toast.success('Tudo pronto! Seu sistema foi personalizado.');
			}
			setOpen(false);
			router.refresh();
		} catch (err) {
			console.error(err);
			toast.error('Não foi possível salvar. Tente novamente.');
		} finally {
			setSaving(false);
		}
	};

	// Gate por empresa: certas empresas (ex: Meta Laser) não usam o onboarding
	// automático. Ignorado tanto no modo controlado quanto no auto.
	if (process.env.NEXT_PUBLIC_COMPANY_SYSTEM === 'Meta Laser') return null;

	// Modo uncontrolled: só renderiza se a company ainda precisa onboarding.
	// Modo controlled (via props): sempre renderiza — o caller decide quando abrir.
	if (!isControlled && !needsOnboarding) return null;

	// No step 5 após criar instância, a modal fica mais larga para caber o
	// painel de configuração da IA (mesmo componente usado em /omni).
	const modalWide = step === 5 && omniCreated;

	const currentMeta = STEP_META[step];
	const CurrentIcon = currentMeta.icon;

	return (
		<Dialog open={open} onOpenChange={() => {}}>
			<DialogContent
				className={`${modalWide ? 'max-w-5xl' : 'max-w-2xl'} p-0 gap-0 overflow-hidden [&>button]:hidden`}
			>
				<DialogHeader className="sr-only">
					<DialogTitle>Onboarding — {currentMeta.label}</DialogTitle>
				</DialogHeader>

				{/* Header — título compacto + step pills navegáveis */}
				<div className="border-b bg-gradient-to-b from-emerald-50/60 to-background px-6 pt-5 pb-3 dark:from-emerald-950/20">
					<div className="mb-4 flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-500/30">
							<Sparkles className="h-4 w-4" />
						</div>
						<div className="flex-1 min-w-0">
							<h2 className="text-base font-semibold leading-tight">
								Vamos configurar seu sistema
							</h2>
							<p className="text-xs text-muted-foreground">
								Leva menos de 2 minutos · {step + 1} de {TOTAL_STEPS}
							</p>
						</div>
					</div>

					{/* Step pills — navegáveis para steps já visitados */}
					<div className="flex items-center gap-1 overflow-x-auto">
						{STEP_META.map((meta, i) => {
							const Icon = meta.icon;
							const isActive = i === step;
							const isPast = i < step;
							const canGo = isPast || isActive;
							return (
								<button
									key={meta.label}
									type="button"
									onClick={() => canGo && setStep(i)}
									disabled={!canGo}
									className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
										isActive
											? 'bg-emerald-600 text-white shadow-sm'
											: isPast
												? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 cursor-pointer dark:bg-emerald-900/40 dark:text-emerald-300'
												: 'text-muted-foreground/60'
									}`}
								>
									{isPast ? (
										<Check className="h-3 w-3" />
									) : (
										<Icon className="h-3 w-3" />
									)}
									<span className="hidden sm:inline">{meta.label}</span>
								</button>
							);
						})}
					</div>
				</div>

				{/* Progress bar fina */}
				<div className="h-0.5 w-full overflow-hidden bg-muted">
					<div
						className="h-full bg-gradient-to-r from-emerald-500 to-emerald-500 transition-all duration-500 ease-out"
						style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
					/>
				</div>

				<div className="max-h-[60vh] overflow-y-auto px-6 py-6">
					{step === 0 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										O que você vende?
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										Vamos usar isso para sugerir produtos, categorias e
										templates.
									</p>
								</div>
							</div>
							<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
								{SEGMENTOS.map((s) => {
									const active = segmento === s.id;
									return (
										<button
											type="button"
											key={s.id}
											onClick={() => {
												setSegmento(s.id);
												// Reset seleção de produtos ao mudar segmento
												setProdutosSelecionados(new Set());
											}}
											className={`flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all ${
												active
													? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
													: 'border-border hover:border-emerald-300'
											}`}
										>
											<span className="text-2xl">{s.emoji}</span>
											<div className="flex-1 min-w-0">
												<p className="font-medium">{s.label}</p>
												<p className="text-xs text-muted-foreground line-clamp-2">
													{s.description}
												</p>
											</div>
											{active && (
												<Check className="h-5 w-5 shrink-0 text-emerald-600" />
											)}
										</button>
									);
								})}
							</div>
						</div>
					)}

					{step === 1 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										Quantos produtos você tem?
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										Isso nos ajuda a recomendar o melhor caminho para alimentar
										seu estoque.
									</p>
								</div>
							</div>
							<RadioGroup
								value={volume}
								onValueChange={setVolume}
								className="space-y-2"
							>
								{VOLUMES_SKU.map((v) => (
									<Label
										key={v.id}
										htmlFor={`vol-${v.id}`}
										className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-all ${
											volume === v.id
												? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
												: 'border-border hover:border-emerald-300'
										}`}
									>
										<RadioGroupItem value={v.id} id={`vol-${v.id}`} />
										<span className="font-medium">{v.label}</span>
									</Label>
								))}
							</RadioGroup>
						</div>
					)}

					{step === 2 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										Onde você vende?
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										Selecione todos os canais que você utiliza hoje.
									</p>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
								{CANAIS_VENDA.map((c) => {
									const active = canais.includes(c.id);
									return (
										<button
											type="button"
											key={c.id}
											onClick={() => toggle(canais, setCanais, c.id)}
											className={`flex flex-col items-center gap-1 rounded-xl border-2 p-3 transition-all ${
												active
													? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
													: 'border-border hover:border-emerald-300'
											}`}
										>
											<span className="text-2xl">{c.emoji}</span>
											<span className="text-sm font-medium">{c.label}</span>
											{active && <Check className="h-4 w-4 text-emerald-600" />}
										</button>
									);
								})}
							</div>
						</div>
					)}

					{step === 3 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										Quais matérias-primas você usa?
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										Opcional — selecione as mais usadas para sugerir variações e
										custos.
									</p>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
								{MATERIAS_PRIMAS.map((m) => {
									const active = materias.includes(m.id);
									return (
										<Label
											key={m.id}
											className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 p-3 transition-all ${
												active
													? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
													: 'border-border hover:border-emerald-300'
											}`}
										>
											<Checkbox
												checked={active}
												onCheckedChange={() =>
													toggle(materias, setMaterias, m.id)
												}
											/>
											<span className="text-sm font-medium">{m.label}</span>
										</Label>
									);
								})}
							</div>
						</div>
					)}

					{step === 4 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										Seus primeiros produtos
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										{template
											? `Selecionamos ${template.produtos.length} produtos típicos de ${template.label.toLowerCase()}. Desmarque os que não quer.`
											: 'Não temos um catálogo pronto para esse segmento — você pode pular e cadastrar manualmente depois.'}
									</p>
								</div>
							</div>
							{template ? (
								<div className="space-y-2">
									<div className="flex items-center justify-between text-xs text-muted-foreground">
										<span>
											{produtosSelecionados.size} de {template.produtos.length}{' '}
											selecionados
										</span>
										<button
											type="button"
											className="text-emerald-600 hover:underline"
											onClick={() =>
												setProdutosSelecionados(
													produtosSelecionados.size === template.produtos.length
														? new Set()
														: new Set(template.produtos.map((p) => p.name)),
												)
											}
										>
											{produtosSelecionados.size === template.produtos.length
												? 'Desmarcar todos'
												: 'Marcar todos'}
										</button>
									</div>
									<div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
										{template.produtos.map((p) => {
											const active = produtosSelecionados.has(p.name);
											return (
												<button
													type="button"
													key={p.name}
													onClick={() => toggleProduto(p.name)}
													className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition-all ${
														active
															? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
															: 'border-border hover:border-emerald-300'
													}`}
												>
													<Checkbox checked={active} />
													<div className="flex-1 min-w-0">
														<p className="font-medium truncate">{p.name}</p>
														<p className="text-xs text-muted-foreground">
															{p.category} · {p.variations.length} variação(ões)
														</p>
													</div>
													<span className="text-sm font-semibold">
														R$ {p.basePrice.toFixed(2).replace('.', ',')}
													</span>
												</button>
											);
										})}
									</div>
								</div>
							) : (
								<div className="rounded-xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">
									Você pode usar o auto-preenchimento com IA, importar planilha
									ou foto-lote depois, pela tela de Estoque.
								</div>
							)}
						</div>
					)}

					{step === 5 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/40">
									<CurrentIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								</div>
								<div>
									<h3 className="text-xl font-bold leading-tight">
										Atendimento com IA no WhatsApp
									</h3>
									<p className="mt-1 text-sm text-muted-foreground">
										Crie uma instância de WhatsApp com IA que atende seus
										clientes, envia fotos e fecha pedidos 24/7.
									</p>
								</div>
							</div>

							{!temOmni && (
								<div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/20">
									<Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
									<div className="flex-1">
										<p className="text-sm font-medium text-amber-900 dark:text-amber-200">
											Disponível no plano Platina
										</p>
										<p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
											Faça upgrade para ativar o atendimento automático com IA.
											Você pode continuar o onboarding sem ativar agora.
										</p>
									</div>
								</div>
							)}

							{temOmni && omniCreated && (
								<div className="space-y-4">
									<div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
										<Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
										<div className="flex-1">
											<p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
												Instância criada com sucesso
											</p>
											<p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
												Abra o módulo Omni depois do onboarding para escanear o
												QR Code. Enquanto isso, configure abaixo como a IA deve
												atender seus clientes.
											</p>
										</div>
									</div>
									<div>
										<h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
											<Sparkles className="h-4 w-4 text-emerald-500" />
											Configure sua IA
										</h4>
										<p className="text-xs text-muted-foreground mb-3">
											Os campos abaixo ensinam sua IA sobre o negócio. Você pode
											editar depois no módulo Omni.
										</p>
										{/* Reusa o mesmo painel de configuração do módulo Omni — mesma API (PUT /api/ai-business-config) */}
										<div className="rounded-xl border bg-background">
											<OmniIAConfig onClose={() => {}} />
										</div>
									</div>
								</div>
							)}

							{temOmni && !omniCreated && (
								<div className="space-y-3">
									<div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
										<p className="text-sm font-medium">
											O que você ganha com a IA conectada:
										</p>
										<ul className="mt-2 space-y-1 text-xs text-muted-foreground">
											<li>• Atendimento 24/7 no WhatsApp da sua empresa</li>
											<li>• Respostas automáticas com base no seu catálogo</li>
											<li>• Envio de prévias e cotações em segundos</li>
											<li>• Transferência para humano quando necessário</li>
										</ul>
									</div>
									<Button
										onClick={criarOmni}
										disabled={creatingOmni}
										className="w-full bg-emerald-600 hover:bg-emerald-700"
									>
										{creatingOmni ? (
											<>
												<Loader2 className="mr-2 h-4 w-4 animate-spin" />
												Criando instância...
											</>
										) : (
											<>
												<MessageSquare className="mr-2 h-4 w-4" />
												Criar minha instância de IA
											</>
										)}
									</Button>
									<p className="text-xs text-muted-foreground text-center">
										Sem compromisso — você conecta o WhatsApp no módulo Omni
										depois.
									</p>
								</div>
							)}
						</div>
					)}
				</div>

				{/* Footer — navegação + CTA WhatsApp de treinamento */}
				<div className="flex flex-col gap-3 border-t bg-muted/20 px-6 py-4">
					{/* Linha principal: voltar/pular + próximo/concluir */}
					<div className="flex items-center justify-between">
						<Button
							variant="ghost"
							size="sm"
							onClick={() => {
								if (step === 0) {
									void handleSave(true);
								} else {
									setStep(step - 1);
								}
							}}
							disabled={saving}
							className="text-muted-foreground"
						>
							{step === 0 ? (
								'Pular por enquanto'
							) : (
								<>
									<ChevronLeft className="mr-1 h-4 w-4" />
									Voltar
								</>
							)}
						</Button>

						{step < TOTAL_STEPS - 1 ? (
							<Button
								size="sm"
								disabled={!canAdvance() || saving}
								onClick={() => setStep(step + 1)}
								className="bg-emerald-600 hover:bg-emerald-700"
							>
								Próximo
								<ChevronRight className="ml-1 h-4 w-4" />
							</Button>
						) : (
							<Button
								size="sm"
								disabled={saving}
								onClick={() => handleSave(false)}
								className="bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700"
							>
								{saving ? (
									<>
										<Loader2 className="mr-1 h-4 w-4 animate-spin" />
										Salvando...
									</>
								) : (
									<>
										Concluir
										<ArrowRight className="ml-1 h-4 w-4" />
									</>
								)}
							</Button>
						)}
					</div>

					{/* CTA de treinamento via WhatsApp — mais destacado no último step */}
					<a
						href={WHATSAPP_LINK}
						target="_blank"
						rel="noopener noreferrer"
						className={`flex items-center justify-center gap-2 rounded-lg border text-xs transition-all ${
							step === TOTAL_STEPS - 1
								? 'border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
								: 'border-transparent px-2 py-1 text-muted-foreground hover:text-foreground'
						}`}
					>
						<HelpCircle className="h-3.5 w-3.5" />
						{step === TOTAL_STEPS - 1
							? 'Ficou com dúvida? Agendar treinamento gratuito no WhatsApp'
							: 'Precisa de ajuda? Falar com um especialista no WhatsApp'}
					</a>
				</div>
			</DialogContent>
		</Dialog>
	);
}
