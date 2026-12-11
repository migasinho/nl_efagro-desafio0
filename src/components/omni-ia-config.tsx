'use client';

import { upload } from '@vercel/blob/client';
import type { LucideIcon } from 'lucide-react';
import {
	ArrowLeft,
	Bot,
	Check,
	Clock,
	CreditCard,
	Globe,
	Image,
	Loader2,
	MessageCircle,
	Package,
	Plus,
	RefreshCw,
	Save,
	Send,
	Sparkles,
	Trash2,
	Truck,
	Upload,
	Users,
	Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { AIBusinessConfig } from '@/lib/ai-business-config';

/* ───── Banco de Prévias types ───── */
interface BancoPrevia {
	id: string;
	nome_produto: string;
	imagem: string;
	categoria: string;
	tipo_imagem: string;
}

/* ───── Compact Field ───── */
function Field({
	label,
	hint,
	optional,
	children,
}: {
	label: string;
	hint?: string;
	optional?: boolean;
	children: React.ReactNode;
}) {
	return (
		<div className="space-y-1.5">
			<div className="flex items-center gap-1.5">
				<Label className="text-xs font-medium text-foreground/80">
					{label}
				</Label>
				{optional && (
					<span className="text-[9px] font-medium px-1.5 py-px rounded-full bg-muted text-muted-foreground">
						Opcional
					</span>
				)}
			</div>
			{children}
			{hint && (
				<p className="text-[11px] text-muted-foreground/70 leading-tight">
					{hint}
				</p>
			)}
		</div>
	);
}

/* ───── Section Header ───── */
function SectionHeader({
	icon: Icon,
	title,
	children,
}: {
	icon: LucideIcon;
	title: string;
	children?: React.ReactNode;
}) {
	return (
		<div className="flex items-center justify-between mb-4">
			<div className="flex items-center gap-2">
				<div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
					<Icon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
				</div>
				<h3 className="text-sm font-semibold">{title}</h3>
			</div>
			{children}
		</div>
	);
}

/* ═══════════════════════════════════════════════════════
   OMNI IA CONFIG — Painel de configuração da IA dentro do Omni
   ═══════════════════════════════════════════════════════ */
export function OmniIAConfig({
	onClose,
	onConfigLoaded,
	showWelcomeBanner = false,
}: {
	onClose: () => void;
	onConfigLoaded?: (filledCount: number) => void;
	showWelcomeBanner?: boolean;
}) {
	const [config, setConfig] = useState<AIBusinessConfig | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [saveSuccess, setSaveSuccess] = useState(false);
	const [hasWorkflow, setHasWorkflow] = useState(false);
	const [companyName, setCompanyName] = useState('');

	// Banco de Prévias
	const [bancoPrevias, setBancoPrevias] = useState<BancoPrevia[]>([]);
	const [showBancoForm, setShowBancoForm] = useState(false);
	const [novoProdutoNome, setNovoProdutoNome] = useState('');
	const [novoProdutoImagem, setNovoProdutoImagem] = useState<File | null>(null);
	const [novoProdutoImagemPreview, setNovoProdutoImagemPreview] = useState('');
	const [novoProdutoCategoria, setNovoProdutoCategoria] = useState('');
	const [novoProdutoTipo, setNovoProdutoTipo] = useState<'base' | 'normal'>(
		'normal',
	);
	const [isUploadingBanco, setIsUploadingBanco] = useState(false);
	const [bancoLoaded, setBancoLoaded] = useState(false);

	/* ── Load config ── */
	const loadConfig = useCallback(async () => {
		setIsLoading(true);
		try {
			const res = await fetch('/api/ai-business-config');
			if (res.ok) {
				const data = await res.json();
				setConfig(data.config);
				setHasWorkflow(data.hasWorkflow);
				setCompanyName(data.companyName || '');
			} else {
				toast.error('Erro ao carregar configurações');
			}
		} catch {
			toast.error('Erro ao conectar com o servidor');
		} finally {
			setIsLoading(false);
		}
	}, []);

	// biome-ignore lint/correctness/useExhaustiveDependencies: loadConfig is stable
	useEffect(() => {
		loadConfig();
	}, [loadConfig]);

	/* ── Save config ── */
	const saveConfig = async () => {
		if (!config) return;
		setIsSaving(true);
		setSaveSuccess(false);
		try {
			const res = await fetch('/api/ai-business-config', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(config),
			});
			const data = await res.json();
			if (res.ok) {
				if (data.n8nUpdated) {
					toast.success('Prompt da IA atualizado com sucesso!');
				} else if (data.n8nError) {
					toast.warning(
						`Configurações salvas, mas o workflow não atualizou: ${data.n8nError}`,
						{ duration: 6000 },
					);
				} else {
					toast.success(data.message || 'Configurações salvas!');
				}
				setSaveSuccess(true);
				setTimeout(() => setSaveSuccess(false), 2500);
			} else {
				toast.error(data.error || 'Erro ao salvar');
			}
		} catch {
			toast.error('Erro ao conectar com o servidor');
		} finally {
			setIsSaving(false);
		}
	};

	const updateField = useCallback(
		<K extends keyof AIBusinessConfig>(
			field: K,
			value: AIBusinessConfig[K],
		) => {
			setConfig((prev) => (prev ? { ...prev, [field]: value } : prev));
		},
		[],
	);

	/* ── Banco de Prévias ── */
	const loadBancoPrevias = async () => {
		try {
			const response = await fetch('/api/banco-previas');
			if (response.ok) {
				const data = await response.json();
				setBancoPrevias(data);
				setBancoLoaded(true);
			}
		} catch {
			/* silent */
		}
	};

	const handleAddToBanco = async () => {
		if (!novoProdutoNome || !novoProdutoImagem || !novoProdutoCategoria) return;
		if (novoProdutoTipo === 'base') {
			const baseExistente = bancoPrevias.find(
				(p) => p.categoria === novoProdutoCategoria && p.tipo_imagem === 'base',
			);
			if (baseExistente) {
				toast.warning(
					`Já existe uma imagem base para "${novoProdutoCategoria}"`,
				);
				return;
			}
		}
		setIsUploadingBanco(true);
		try {
			const blobImagem = await upload(
				novoProdutoImagem.name,
				novoProdutoImagem,
				{ access: 'public', handleUploadUrl: '/api/upload' },
			);
			const response = await fetch('/api/banco-previas', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome_produto: novoProdutoNome,
					imagem: blobImagem.url,
					categoria: novoProdutoCategoria,
					tipo_imagem: novoProdutoTipo,
				}),
			});
			if (response.ok) {
				await loadBancoPrevias();
				setNovoProdutoNome('');
				setNovoProdutoImagem(null);
				setNovoProdutoImagemPreview('');
				setNovoProdutoCategoria('');
				setNovoProdutoTipo('normal');
				setShowBancoForm(false);
				toast.success('Produto adicionado ao banco de prévias!');
			}
		} catch {
			toast.error('Erro ao adicionar ao banco de prévias');
		} finally {
			setIsUploadingBanco(false);
		}
	};

	const handleDeleteBanco = async (id: string) => {
		try {
			const response = await fetch(`/api/banco-previas/${id}`, {
				method: 'DELETE',
			});
			if (response.ok) {
				setBancoPrevias((prev) => prev.filter((p) => p.id !== id));
				toast.success('Produto removido');
			}
		} catch {
			toast.error('Erro ao remover produto');
		}
	};

	/* ── AI preview greeting ── */
	const previewGreeting = useMemo(() => {
		if (!config) return '';
		if (config.greetingMessage) return config.greetingMessage;
		const cats = config.productCategories
			? ` Trabalhamos com${config.companyDescription ? ` ${config.companyDescription.toLowerCase()} em` : ''}: ${config.productCategories}. Por qual categoria posso te ajudar hoje?`
			: ' Como posso te ajudar hoje?';
		return `Olá! Bem-vindo(a) à ${companyName || 'Sua Empresa'} ✨${cats}`;
	}, [config, companyName]);

	/* ── Count filled fields ── */
	const filledCount = useMemo(() => {
		if (!config) return 0;
		let count = 0;
		if (config.companyDescription) count++;
		if (config.productCategories) count++;
		if (config.greetingMessage) count++;
		if (config.paymentMethod) count++;
		if (config.paymentTerms) count++;
		if (config.localPickupCity) count++;
		if (config.deliveryPolicy) count++;
		if (config.businessLocation) count++;
		if (config.businessHours) count++;
		if (config.marketplaceUrl) count++;
		if (config.exchangePolicy) count++;
		if (config.acceptedFormats) count++;
		if (config.humanTransferPriority) count++;
		if (config.toneOfVoice) count++;
		return count;
	}, [config]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: report filled count to parent
	useEffect(() => {
		onConfigLoaded?.(filledCount);
	}, [filledCount, onConfigLoaded]);

	/* ═══ LOADING STATE ═══ */
	if (isLoading) {
		return (
			<div className="flex-1 flex items-center justify-center">
				<div className="text-center space-y-4">
					<div className="relative mx-auto w-14 h-14">
						<div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 animate-pulse" />
						<Bot className="absolute inset-0 m-auto h-7 w-7 text-white" />
					</div>
					<p className="text-sm text-muted-foreground">
						Carregando configurações...
					</p>
				</div>
			</div>
		);
	}

	if (!config) return null;

	/* ═══════════════════════════════════════════════════════
	   MAIN RENDER
	   ═══════════════════════════════════════════════════════ */
	return (
		<div className="flex-1 flex flex-col overflow-y-auto">
			<div className="max-w-5xl mx-auto w-full space-y-6 p-4 md:p-6 pb-24">
				{/* ── Header ── */}
				<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div className="flex items-center gap-3">
						<Button
							variant="ghost"
							size="sm"
							onClick={onClose}
							className="h-8 w-8 p-0 rounded-lg shrink-0"
						>
							<ArrowLeft className="h-4 w-4" />
						</Button>
						<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20">
							<Bot className="h-5 w-5" />
						</div>
						<div>
							<h1 className="text-lg font-bold tracking-tight">
								Configuração da IA
							</h1>
							<p className="text-xs text-muted-foreground">
								{companyName || 'Sua empresa'} — Personalize o atendimento
								automático
							</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<div className="flex gap-1.5">
							<Badge
								variant="outline"
								className={`text-[10px] gap-1 ${hasWorkflow ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400' : 'border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400'}`}
							>
								<Zap className="h-2.5 w-2.5" />
								{hasWorkflow ? 'Workflow ativo' : 'Sem workflow'}
							</Badge>
							<Badge
								variant="outline"
								className="text-[10px] gap-1 border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-400"
							>
								<Clock className="h-2.5 w-2.5" />
								24/7
							</Badge>
						</div>
						<Badge variant="secondary" className="text-[10px] font-mono">
							{filledCount}/14
						</Badge>
					</div>
				</div>

				{/* ── Welcome Banner (mostrado ao vir direto do setup de workflows) ── */}
				{showWelcomeBanner && (
					<div className="relative rounded-2xl border border-emerald-300/60 dark:border-emerald-700/60 bg-gradient-to-br from-emerald-50 via-white to-emerald-50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-emerald-950/30 p-5 overflow-hidden animate-fade-up">
						<div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-emerald-400/10 blur-3xl" />
						<div className="relative flex items-start gap-4">
							<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30 shrink-0">
								<Sparkles className="h-5 w-5" />
							</div>
							<div className="flex-1 min-w-0">
								<div className="flex items-center gap-2 mb-1">
									<h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
										IA criada com sucesso!
									</h2>
									<Badge
										variant="outline"
										className="text-[10px] gap-1 border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400"
									>
										<Check className="h-2.5 w-2.5" />
										Workflow ativo
									</Badge>
								</div>
								<p className="text-xs text-muted-foreground leading-relaxed">
									Agora personalize as{' '}
									<strong className="text-foreground">
										regras do seu negócio
									</strong>{' '}
									abaixo: descreva sua empresa, formas de pagamento, política de
									entrega, horário de atendimento e tom de voz. Quanto mais
									campos preenchidos, mais preciso o atendimento automático.
								</p>
							</div>
						</div>
					</div>
				)}

				{/* ── AI Preview (simulated chat) ── */}
				<div className="rounded-2xl border border-border/60 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900/50 dark:to-slate-950/50 overflow-hidden">
					<div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-600 text-white">
						<div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center">
							<Bot className="h-3.5 w-3.5" />
						</div>
						<span className="text-xs font-medium">
							Preview — Como a IA responde
						</span>
						<div className="ml-auto flex items-center gap-1 text-[10px] text-white/60">
							<div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
							Online
						</div>
					</div>
					<div className="p-4 space-y-3">
						{/* User message */}
						<div className="flex justify-end">
							<div className="bg-emerald-600 text-white rounded-2xl rounded-br-md px-4 py-2 max-w-[70%] text-sm">
								Olá, boa tarde!
							</div>
						</div>
						{/* AI response */}
						<div className="flex gap-2 items-end">
							<div className="shrink-0 h-7 w-7 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
								<Bot className="h-3.5 w-3.5 text-white" />
							</div>
							<div className="bg-muted/80 rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[80%]">
								<p className="text-sm leading-relaxed">
									{previewGreeting || (
										<span className="text-muted-foreground italic">
											Configure a identidade da empresa para ver o preview...
										</span>
									)}
								</p>
							</div>
						</div>
						{/* Typing indicator */}
						<div className="flex gap-2 items-center px-2">
							<div className="flex items-center gap-2 text-[10px] text-muted-foreground">
								<Send className="h-3 w-3" />
								<span>
									Edite os campos abaixo para personalizar as respostas
								</span>
							</div>
						</div>
					</div>
				</div>

				{/* ── No workflow warning ── */}
				{!hasWorkflow && (
					<div className="flex items-center gap-2.5 rounded-xl border border-amber-200/60 bg-amber-50/60 px-4 py-3 dark:border-amber-800/40 dark:bg-amber-950/20">
						<RefreshCw className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
						<p className="text-xs text-amber-800 dark:text-amber-200">
							Workflow não criado. As configurações serão aplicadas
							automaticamente quando o workflow for ativado.
						</p>
					</div>
				)}

				{/* ═══ ALL FIELDS ═══ */}
				<div className="space-y-6">
					{/* ── Identidade + Saudação ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader icon={MessageCircle} title="Identidade e Saudação" />

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field
								label="O que sua empresa faz?"
								hint={`Aparece como: "Assistente da ${companyName || 'Empresa'} (${config.companyDescription || '...'})"`}
							>
								<Input
									placeholder="Ex: Gravação a Laser, Confeitaria, Brindes..."
									value={config.companyDescription}
									onChange={(e) =>
										updateField('companyDescription', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field
								label="Categorias de produtos"
								hint="Separadas por vírgula. Aparecem na saudação."
							>
								<Input
									placeholder="Ex: Copos, Garrafas, Facas, Kits, Chaveiros"
									value={config.productCategories}
									onChange={(e) =>
										updateField('productCategories', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
						</div>
						<Field
							label="Saudação personalizada"
							hint="Deixe vazio para a IA montar automaticamente com nome da empresa + categorias."
							optional
						>
							<Textarea
								placeholder={`Ex: "Olá! Bem-vindo(a) à ${companyName || 'Empresa'} ✨ Trabalhamos com..."`}
								value={config.greetingMessage}
								onChange={(e) => updateField('greetingMessage', e.target.value)}
								rows={2}
								className="text-sm rounded-lg resize-none"
							/>
						</Field>
					</div>

					{/* ── Pagamento ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader icon={CreditCard} title="Pagamento" />
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field label="Forma de pagamento">
								<Input
									placeholder="Ex: PIX, PIX e Cartão, Boleto..."
									value={config.paymentMethod}
									onChange={(e) => updateField('paymentMethod', e.target.value)}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field label="Condições">
								<Input
									placeholder="Ex: 50% sinal + 50% na entrega"
									value={config.paymentTerms}
									onChange={(e) => updateField('paymentTerms', e.target.value)}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
						</div>
					</div>

					{/* ── Entrega + Localização ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader icon={Truck} title="Entrega e Localização" />
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field
								label="Cidade para retirada"
								hint="Clientes nessa cidade poderão retirar sem frete."
							>
								<Input
									placeholder="Ex: Ouro Fino/MG"
									value={config.localPickupCity}
									onChange={(e) =>
										updateField('localPickupCity', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field label="Política de frete">
								<Input
									placeholder="Ex: Frete por conta do cliente"
									value={config.deliveryPolicy}
									onChange={(e) =>
										updateField('deliveryPolicy', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field label="Localização da empresa">
								<Input
									placeholder="Ex: Ouro Fino, MG, Brasil"
									value={config.businessLocation}
									onChange={(e) =>
										updateField('businessLocation', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field label="Horário de atendimento">
								<Input
									placeholder="Ex: Seg a Sex, 8h às 18h"
									value={config.businessHours}
									onChange={(e) => updateField('businessHours', e.target.value)}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
						</div>
					</div>

					{/* ── Empresa / Institucional ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader icon={Globe} title="Informações da Empresa" />
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 px-4 py-3">
								<div>
									<p className="text-xs font-medium">Emite nota fiscal?</p>
									<p className="text-[10px] text-muted-foreground">
										A IA informará ao cliente
									</p>
								</div>
								<Switch
									checked={config.issuesInvoice}
									onCheckedChange={(v) => updateField('issuesInvoice', v)}
								/>
							</div>
							<div className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 px-4 py-3">
								<div>
									<p className="text-xs font-medium">Personalização inclusa?</p>
									<p className="text-[10px] text-muted-foreground">
										Gravação/arte já no preço
									</p>
								</div>
								<Switch
									checked={config.engravingIncluded}
									onCheckedChange={(v) => updateField('engravingIncluded', v)}
								/>
							</div>
						</div>
						<Field label="Link do marketplace" optional>
							<Input
								placeholder="https://www.mercadolivre.com.br/sua-loja"
								value={config.marketplaceUrl}
								onChange={(e) => updateField('marketplaceUrl', e.target.value)}
								className="h-9 text-sm rounded-lg"
							/>
						</Field>
					</div>

					{/* ── Políticas + Formatos ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader icon={Package} title="Políticas e Formatos" />
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field label="Política de troca/devolução">
								<Textarea
									placeholder="Ex: Solicitar foto e descrição do problema"
									value={config.exchangePolicy}
									onChange={(e) =>
										updateField('exchangePolicy', e.target.value)
									}
									rows={2}
									className="text-sm rounded-lg resize-none"
								/>
							</Field>
							<Field
								label="Formatos de arquivo aceitos"
								hint="Formatos de logo/arte que o cliente pode enviar."
							>
								<Textarea
									placeholder="Ex: PNG, JPG, AI, SVG ou PDF"
									value={config.acceptedFormats}
									onChange={(e) =>
										updateField('acceptedFormats', e.target.value)
									}
									rows={2}
									className="text-sm rounded-lg resize-none"
								/>
							</Field>
						</div>
					</div>

					{/* ── Atendimento Humano + Tom de Voz ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-5">
						<SectionHeader
							icon={Users}
							title="Atendimento Humano e Tom de Voz"
						/>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field
								label="Prioridade de atendentes"
								hint='Use ">" para prioridade. Ex: Maria > João > primeiro disponível'
							>
								<Input
									placeholder="Ex: Maria > João > primeiro disponível"
									value={config.humanTransferPriority}
									onChange={(e) =>
										updateField('humanTransferPriority', e.target.value)
									}
									className="h-9 text-sm rounded-lg"
								/>
							</Field>
							<Field
								label="Tom de voz da IA"
								hint="Descreva a personalidade. Máx. 2 frases + 1 pergunta por msg."
							>
								<Textarea
									placeholder="Ex: Humano, empático, profissional, entusiasmado com vendas"
									value={config.toneOfVoice}
									onChange={(e) => updateField('toneOfVoice', e.target.value)}
									rows={2}
									className="text-sm rounded-lg resize-none"
								/>
							</Field>
						</div>
					</div>

					{/* ── Banco de Prévias ── */}
					<div className="rounded-2xl border border-border/50 bg-card p-5 space-y-4">
						<SectionHeader icon={Sparkles} title="Banco de Prévias">
							<div className="flex items-center gap-2">
								{!bancoLoaded && (
									<Button
										variant="ghost"
										size="sm"
										onClick={loadBancoPrevias}
										className="h-7 text-xs rounded-lg"
									>
										<RefreshCw className="mr-1 h-3 w-3" />
										Carregar
									</Button>
								)}
								<Button
									size="sm"
									variant="outline"
									className="h-7 text-xs rounded-lg"
									onClick={() => {
										if (!bancoLoaded) loadBancoPrevias();
										setShowBancoForm(!showBancoForm);
									}}
								>
									{showBancoForm ? (
										'Fechar'
									) : (
										<>
											<Plus className="mr-1 h-3 w-3" />
											Adicionar
										</>
									)}
								</Button>
							</div>
						</SectionHeader>

						{/* Add form */}
						{showBancoForm && (
							<div className="space-y-3 rounded-xl border border-dashed border-border/60 bg-muted/20 p-4">
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<Field label="Nome do produto">
										<Input
											placeholder="Ex: Copo Térmico 473ml"
											value={novoProdutoNome}
											onChange={(e) => setNovoProdutoNome(e.target.value)}
											className="h-9 text-sm rounded-lg"
										/>
									</Field>
									<Field label="Categoria">
										<Select
											value={novoProdutoCategoria}
											onValueChange={setNovoProdutoCategoria}
										>
											<SelectTrigger className="h-9 text-sm rounded-lg">
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="copos">Copos e Canecas</SelectItem>
												<SelectItem value="garrafas">
													Garrafas e Squeezes
												</SelectItem>
												<SelectItem value="facas">
													Facas e Utensílios
												</SelectItem>
												<SelectItem value="kits">Kits e Conjuntos</SelectItem>
												<SelectItem value="chaveiros">
													Chaveiros e Acessórios
												</SelectItem>
												<SelectItem value="escritorio">Escritório</SelectItem>
												<SelectItem value="outros">Outros</SelectItem>
											</SelectContent>
										</Select>
									</Field>
								</div>
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<Field label="Tipo">
										<Select
											value={novoProdutoTipo}
											onValueChange={(v) =>
												setNovoProdutoTipo(v as 'base' | 'normal')
											}
										>
											<SelectTrigger className="h-9 text-sm rounded-lg">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="normal">Normal</SelectItem>
												<SelectItem value="base">Imagem Base</SelectItem>
											</SelectContent>
										</Select>
									</Field>
									<Field label="Imagem">
										<Input
											type="file"
											accept="image/*"
											className="h-9 text-sm rounded-lg"
											onChange={(e) => {
												const file = e.target.files?.[0];
												if (file) {
													setNovoProdutoImagem(file);
													const reader = new FileReader();
													reader.onloadend = () =>
														setNovoProdutoImagemPreview(
															reader.result as string,
														);
													reader.readAsDataURL(file);
												}
											}}
										/>
									</Field>
								</div>
								<div className="flex items-center gap-3">
									{novoProdutoImagemPreview && (
										<div className="w-14 h-14 rounded-lg overflow-hidden border">
											<img
												src={novoProdutoImagemPreview}
												alt="Preview"
												className="w-full h-full object-cover"
											/>
										</div>
									)}
									<Button
										onClick={handleAddToBanco}
										disabled={
											!novoProdutoNome ||
											!novoProdutoImagem ||
											!novoProdutoCategoria ||
											isUploadingBanco
										}
										size="sm"
										className="rounded-lg"
									>
										{isUploadingBanco ? (
											<Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
										) : (
											<Upload className="mr-1.5 h-3.5 w-3.5" />
										)}
										{isUploadingBanco ? 'Enviando...' : 'Adicionar'}
									</Button>
								</div>
							</div>
						)}

						{/* Gallery */}
						{bancoPrevias.length > 0 ? (
							<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
								{bancoPrevias.map((p) => (
									<div
										key={p.id}
										className="group relative rounded-lg overflow-hidden border aspect-square"
									>
										<img
											src={p.imagem}
											alt={p.nome_produto}
											className="w-full h-full object-cover"
										/>
										<div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 p-2">
											<p className="text-white text-[10px] font-medium text-center leading-tight truncate w-full">
												{p.nome_produto}
											</p>
											<Badge
												variant="secondary"
												className="text-[9px] h-4 rounded-full"
											>
												{p.categoria}
											</Badge>
											<Button
												variant="destructive"
												size="sm"
												className="h-6 text-[10px] rounded-md mt-0.5"
												onClick={() => handleDeleteBanco(p.id)}
											>
												<Trash2 className="h-2.5 w-2.5 mr-0.5" />
												Remover
											</Button>
										</div>
									</div>
								))}
							</div>
						) : (
							!showBancoForm && (
								<div className="text-center py-8 rounded-xl border border-dashed">
									<Image className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
									<p className="text-xs text-muted-foreground">
										Nenhum produto no banco de prévias
									</p>
								</div>
							)
						)}
					</div>
				</div>
			</div>

			{/* ── Sticky Save Bar ── */}
			<div className="sticky bottom-0 left-0 right-0 z-20 flex justify-center py-4 bg-gradient-to-t from-white via-white/90 to-transparent dark:from-gray-950 dark:via-gray-950/90">
				<Button
					onClick={saveConfig}
					disabled={isSaving}
					size="lg"
					className={`rounded-full shadow-2xl font-semibold px-8 h-11 transition-all duration-300 ${
						saveSuccess
							? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30'
							: 'bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 shadow-emerald-500/30'
					}`}
				>
					{isSaving ? (
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
					) : saveSuccess ? (
						<Check className="mr-2 h-4 w-4" />
					) : (
						<Save className="mr-2 h-4 w-4" />
					)}
					{isSaving
						? 'Salvando...'
						: saveSuccess
							? 'Salvo com sucesso!'
							: 'Salvar Configurações'}
				</Button>
			</div>
		</div>
	);
}
