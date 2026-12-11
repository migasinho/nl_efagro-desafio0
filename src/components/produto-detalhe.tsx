'use client';

import {
	ArrowLeft,
	Boxes,
	FileText,
	History,
	Loader2,
	Package,
	Pencil,
	Trash2,
	TrendingDown,
	TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { InfoCard } from '@/components/ui/info-card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
type LoteStatus =
	| 'RECEBIDO'
	| 'EM_BENEFICIAMENTO'
	| 'BENEFICIADO'
	| 'ENCERRADO';
type VendaStatus =
	| 'RASCUNHO'
	| 'DESPACHADA'
	| 'FATURADA_PARCIAL'
	| 'FATURADA'
	| 'CANCELADA';
type CamadaEstoque = 'BRUTO' | 'BENEFICIADO';
type TipoMovimento =
	| 'ENTRADA_COMPRA'
	| 'BENEF_ENTRADA_LIQ'
	| 'BENEF_SAIDA_BRUTO'
	| 'SAIDA_VENDA'
	| 'DEVOLUCAO'
	| 'PERDA'
	| 'AJUSTE';

interface Lote {
	id: string;
	codigo: string | null;
	status: LoteStatus;
	dataRecebimento: string;
	qtdCaixasRecebidas: string | number;
	kgBrutoEstimado: string | number;
	kgBeneficiadoTotal: string | number;
	fornecedor?: { nome: string } | null;
}

interface VendaRef {
	id: string;
	dataSaida: string;
	status: VendaStatus;
	cliente?: { nome: string } | null;
}

interface FaturaRef {
	id: string;
	numeroNfe: string | null;
	status: string;
	dataEmissao: string | null;
}

interface Movimentacao {
	id: string;
	data: string;
	tipo: TipoMovimento;
	camada: CamadaEstoque;
	quantidade: string | number;
	unidade: string;
	lote?: { codigo: string | null } | null;
	observacao?: string | null;
}

interface EstoqueItem {
	caixasABeneficiar: number;
	kgDisponivel: number;
	estoqueMinimo: number;
	abaixoMinimo: boolean;
}

interface Produto {
	id: string;
	nome: string;
	categoria: string | null;
	unidadeCompra: string;
	unidadeVenda: string;
	fatorConversao: string | number;
	estoqueMinimo: string | number;
	ativo: boolean;
	createdAt: string;
	lotes?: Lote[];
	movimentacoes?: Movimentacao[];
	vendaItens?: Array<{ venda: VendaRef }>;
	faturaItens?: Array<{ fatura: FaturaRef }>;
	_count?: { vendaItens: number; faturaItens: number; lotes: number };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const fmt = (v: string | number | null | undefined, dec = 0) => {
	if (v == null) return '—';
	return Number(v).toLocaleString('pt-BR', {
		minimumFractionDigits: dec,
		maximumFractionDigits: dec,
	});
};

const fmtDate = (s?: string | null) =>
	s ? new Date(s).toLocaleDateString('pt-BR') : '—';
const fmtDateTime = (s?: string | null) =>
	s
		? new Date(s).toLocaleString('pt-BR', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit',
			})
		: '—';

const LOTE_STATUS_META: Record<LoteStatus, string> = {
	RECEBIDO: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	EM_BENEFICIAMENTO:
		'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	BENEFICIADO:
		'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	ENCERRADO:
		'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const LOTE_STATUS_LABEL: Record<LoteStatus, string> = {
	RECEBIDO: 'Recebido',
	EM_BENEFICIAMENTO: 'Em beneficiamento',
	BENEFICIADO: 'Beneficiado',
	ENCERRADO: 'Encerrado',
};

const VENDA_STATUS_META: Record<VendaStatus, { label: string; cls: string }> = {
	RASCUNHO: {
		label: 'Rascunho',
		cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	},
	DESPACHADA: {
		label: 'Despachada',
		cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
	},
	FATURADA_PARCIAL: {
		label: 'Fat. parcial',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	},
	FATURADA: {
		label: 'Faturada',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	},
	CANCELADA: {
		label: 'Cancelada',
		cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
	},
};

const TIPO_MOV_LABEL: Record<TipoMovimento, string> = {
	ENTRADA_COMPRA: 'Entrada (compra)',
	BENEF_ENTRADA_LIQ: 'Benef. → líquido',
	BENEF_SAIDA_BRUTO: 'Benef. ← bruto',
	SAIDA_VENDA: 'Saída (venda)',
	DEVOLUCAO: 'Devolução',
	PERDA: 'Perda',
	AJUSTE: 'Ajuste',
};

const FATURA_STATUS_LABEL: Record<string, string> = {
	RASCUNHO: 'Rascunho',
	EMITIDA: 'Emitida',
	PAGA: 'Paga',
	CANCELADA: 'Cancelada',
};

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export function ProdutoDetalhe({
	produtoId,
	onVoltar,
	onAlterado,
}: {
	produtoId: string;
	onVoltar: () => void;
	onAlterado?: () => void;
}) {
	const [produto, setProduto] = useState<Produto | null>(null);
	const [estoque, setEstoque] = useState<EstoqueItem | null>(null);
	const [loading, setLoading] = useState(true);
	const [editOpen, setEditOpen] = useState(false);

	const carregar = useCallback(async () => {
		setLoading(true);
		try {
			const [pRes, eRes] = await Promise.all([
				fetch(`/api/produtos/${produtoId}?with=full`),
				fetch('/api/estoque/atual'),
			]);
			if (pRes.ok) setProduto(await pRes.json());
			else toast.error('Erro ao carregar produto');
			if (eRes.ok) {
				const data = await eRes.json();
				const item = (data.itens ?? []).find(
					(i: { produtoId: string }) => i.produtoId === produtoId,
				);
				if (item) {
					setEstoque({
						caixasABeneficiar: item.caixasABeneficiar,
						kgDisponivel: item.kgDisponivel,
						estoqueMinimo: item.estoqueMinimo,
						abaixoMinimo: item.abaixoMinimo,
					});
				}
			}
		} finally {
			setLoading(false);
		}
	}, [produtoId]);

	useEffect(() => {
		carregar();
	}, [carregar]);

	const excluir = async () => {
		if (!produto) return;
		if (
			!window.confirm(
				`Inativar o produto "${produto.nome}"? Ele não aparecerá mais nas listagens, mas o histórico de vendas e estoque será preservado.`,
			)
		)
			return;
		const res = await fetch(`/api/produtos/${produto.id}`, {
			method: 'DELETE',
		});
		if (res.ok) {
			toast.success('Produto inativado');
			onAlterado?.();
			onVoltar();
		} else {
			toast.error('Erro ao inativar produto');
		}
	};

	if (loading || !produto) {
		return (
			<div className="flex flex-1 items-center justify-center p-8">
				<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const lotes = produto.lotes ?? [];
	const movs = produto.movimentacoes ?? [];
	const vendaRefs = (produto.vendaItens ?? [])
		.map((vi) => vi.venda)
		.filter(Boolean) as VendaRef[];
	const faturaRefs = (produto.faturaItens ?? [])
		.map((fi) => fi.fatura)
		.filter(Boolean) as FaturaRef[];

	return (
		<div className="flex flex-1 flex-col gap-5">
			{/* Header */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						size="icon"
						className="h-9 w-9 shrink-0"
						onClick={onVoltar}
					>
						<ArrowLeft className="h-4 w-4" />
					</Button>
					<div>
						<div className="flex items-center gap-2">
							<h2 className="text-xl font-bold tracking-tight">
								{produto.nome}
							</h2>
							<Badge
								className={`border-none ${
									produto.ativo
										? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
										: 'bg-zinc-200 text-zinc-600'
								}`}
							>
								{produto.ativo ? 'Ativo' : 'Inativo'}
							</Badge>
						</div>
						<p className="text-xs text-muted-foreground">
							{produto.categoria ? `${produto.categoria} · ` : ''}
							{produto.unidadeCompra} → {produto.unidadeVenda} · fator{' '}
							{fmt(produto.fatorConversao, 1)} kg/{produto.unidadeCompra}
						</p>
					</div>
				</div>
				<div className="flex gap-2">
					<Button
						variant="outline"
						className="gap-2"
						onClick={() => setEditOpen(true)}
					>
						<Pencil className="h-4 w-4" /> Editar
					</Button>
					<Button
						variant="outline"
						className="gap-2 text-rose-600 hover:text-rose-700"
						onClick={excluir}
					>
						<Trash2 className="h-4 w-4" /> Excluir
					</Button>
				</div>
			</div>

			{/* InfoCards de estoque */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<InfoCard
					icon={Boxes}
					label="kg disponível (beneficiado)"
					value={estoque ? `${fmt(estoque.kgDisponivel, 1)} kg` : 'Calculando…'}
					tone={
						estoque?.abaixoMinimo
							? 'danger'
							: estoque && estoque.kgDisponivel > 0
								? 'success'
								: 'muted'
					}
				/>
				<InfoCard
					icon={Package}
					label="Caixas a beneficiar"
					value={estoque ? fmt(estoque.caixasABeneficiar, 0) : '—'}
				/>
				<InfoCard
					icon={TrendingDown}
					label="Estoque mínimo"
					value={`${fmt(estoque?.estoqueMinimo ?? produto.estoqueMinimo, 1)} kg`}
				/>
				<InfoCard
					icon={FileText}
					label="Movimentações / vendas / lotes"
					value={`${movs.length} / ${produto._count?.vendaItens ?? vendaRefs.length} / ${produto._count?.lotes ?? lotes.length}`}
				/>
			</div>

			{/* Lotes vinculados */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<Package className="h-4 w-4 text-muted-foreground" />
						Lotes vinculados
					</CardTitle>
					<CardDescription className="text-xs">
						{lotes.length} lote(s) recebido(s) deste produto.
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{lotes.length === 0 ? (
						<p className="px-4 py-6 text-center text-sm text-muted-foreground">
							Nenhum lote vinculado.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Código</TableHead>
									<TableHead>Fornecedor</TableHead>
									<TableHead>Data</TableHead>
									<TableHead className="text-right">Caixas</TableHead>
									<TableHead className="text-right">kg bruto</TableHead>
									<TableHead className="text-right">kg benef.</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{lotes.map((l) => (
									<TableRow key={l.id}>
										<TableCell className="font-mono text-xs">
											{l.codigo || '—'}
										</TableCell>
										<TableCell>{l.fornecedor?.nome ?? '—'}</TableCell>
										<TableCell className="text-muted-foreground">
											{fmtDate(l.dataRecebimento)}
										</TableCell>
										<TableCell className="text-right">
											{fmt(l.qtdCaixasRecebidas, 0)}
										</TableCell>
										<TableCell className="text-right">
											{fmt(l.kgBrutoEstimado, 1)}
										</TableCell>
										<TableCell className="text-right text-emerald-600">
											{fmt(l.kgBeneficiadoTotal, 1)}
										</TableCell>
										<TableCell>
											<Badge
												className={`border-none ${LOTE_STATUS_META[l.status]}`}
											>
												{LOTE_STATUS_LABEL[l.status]}
											</Badge>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			{/* Movimentações recentes */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<History className="h-4 w-4 text-muted-foreground" />
						Movimentações recentes
					</CardTitle>
					<CardDescription className="text-xs">
						{movs.length} registro(s) do ledger (extrato auditável).
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{movs.length === 0 ? (
						<p className="px-4 py-6 text-center text-sm text-muted-foreground">
							Sem movimentações.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Data</TableHead>
									<TableHead>Tipo</TableHead>
									<TableHead>Camada</TableHead>
									<TableHead className="text-right">Qtd</TableHead>
									<TableHead>Lote</TableHead>
									<TableHead>Observação</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{movs.map((m) => (
									<TableRow key={m.id}>
										<TableCell className="text-muted-foreground">
											{fmtDateTime(m.data)}
										</TableCell>
										<TableCell>
											<Badge variant="outline" className="gap-1">
												{m.tipo === 'ENTRADA_COMPRA' ||
												m.tipo === 'BENEF_ENTRADA_LIQ' ||
												m.tipo === 'DEVOLUCAO' ? (
													<TrendingUp className="h-3 w-3 text-emerald-600" />
												) : (
													<TrendingDown className="h-3 w-3 text-rose-600" />
												)}
												{TIPO_MOV_LABEL[m.tipo] ?? m.tipo}
											</Badge>
										</TableCell>
										<TableCell>{m.camada}</TableCell>
										<TableCell className="text-right font-medium">
											{fmt(m.quantidade, 2)} {m.unidade}
										</TableCell>
										<TableCell className="font-mono text-xs">
											{m.lote?.codigo || '—'}
										</TableCell>
										<TableCell className="max-w-[240px] truncate text-xs text-muted-foreground">
											{m.observacao || '—'}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			{/* Vendas + Faturas recentes (grid 2 colunas em desktop) */}
			<div className="grid gap-3 lg:grid-cols-2">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<TrendingUp className="h-4 w-4 text-muted-foreground" />
							Vendas recentes
						</CardTitle>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						{vendaRefs.length === 0 ? (
							<p className="px-4 py-6 text-center text-sm text-muted-foreground">
								Sem vendas.
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow className="hover:bg-transparent">
										<TableHead>Data</TableHead>
										<TableHead>Cliente</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{vendaRefs.slice(0, 10).map((v) => {
										const meta = VENDA_STATUS_META[v.status] ?? {
											label: v.status,
											cls: '',
										};
										return (
											<TableRow key={v.id}>
												<TableCell className="text-muted-foreground">
													{fmtDate(v.dataSaida)}
												</TableCell>
												<TableCell>{v.cliente?.nome ?? '—'}</TableCell>
												<TableCell>
													<Badge className={`border-none ${meta.cls}`}>
														{meta.label}
													</Badge>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<FileText className="h-4 w-4 text-muted-foreground" />
							Faturas recentes
						</CardTitle>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						{faturaRefs.length === 0 ? (
							<p className="px-4 py-6 text-center text-sm text-muted-foreground">
								Sem faturas.
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow className="hover:bg-transparent">
										<TableHead>Data</TableHead>
										<TableHead>NFe</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{faturaRefs.slice(0, 10).map((f) => (
										<TableRow key={f.id}>
											<TableCell className="text-muted-foreground">
												{fmtDate(f.dataEmissao)}
											</TableCell>
											<TableCell className="font-mono text-xs">
												{f.numeroNfe || '—'}
											</TableCell>
											<TableCell>
												{FATURA_STATUS_LABEL[f.status] ?? f.status}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>

			<ProdutoEditDialog
				open={editOpen}
				onOpenChange={setEditOpen}
				produto={produto}
				onSaved={(updated) => {
					setProduto(updated);
					onAlterado?.();
				}}
			/>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Dialog de edição
// ---------------------------------------------------------------------------
function ProdutoEditDialog({
	open,
	onOpenChange,
	produto,
	onSaved,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	produto: Produto;
	onSaved: (p: Produto) => void;
}) {
	const [nome, setNome] = useState(produto.nome);
	const [categoria, setCategoria] = useState(produto.categoria ?? '');
	const [fator, setFator] = useState(String(produto.fatorConversao));
	const [minimo, setMinimo] = useState(String(produto.estoqueMinimo));
	const [ativo, setAtivo] = useState(produto.ativo);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (open) {
			setNome(produto.nome);
			setCategoria(produto.categoria ?? '');
			setFator(String(produto.fatorConversao));
			setMinimo(String(produto.estoqueMinimo));
			setAtivo(produto.ativo);
		}
	}, [open, produto]);

	const salvar = async () => {
		if (!nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch(`/api/produtos/${produto.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome,
					categoria: categoria || null,
					fatorConversao: Number(fator) || 0,
					estoqueMinimo: Number(minimo) || 0,
					ativo,
				}),
			});
			if (res.ok) {
				const updated = await res.json();
				toast.success('Produto atualizado');
				onOpenChange(false);
				onSaved(updated);
			} else {
				toast.error('Erro ao atualizar produto');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Editar produto</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Nome</Label>
						<Input value={nome} onChange={(e) => setNome(e.target.value)} />
					</div>
					<div className="grid gap-1.5">
						<Label>Categoria (opcional)</Label>
						<Input
							value={categoria}
							onChange={(e) => setCategoria(e.target.value)}
						/>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Fator (kg/caixa)</Label>
							<Input
								type="number"
								value={fator}
								onChange={(e) => setFator(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>Estoque mínimo (kg)</Label>
							<Input
								type="number"
								value={minimo}
								onChange={(e) => setMinimo(e.target.value)}
							/>
						</div>
					</div>
					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={ativo}
							onChange={(e) => setAtivo(e.target.checked)}
							className="h-4 w-4"
						/>
						Ativo
					</label>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving}>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
