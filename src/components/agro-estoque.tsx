'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
	ArrowRightLeft,
	ChevronRight,
	ExternalLink,
	Loader2,
	Minus,
	Package,
	Plus,
	SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ListSkeleton, TableSkeleton } from '@/components/agro/agro-skeletons';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// ===========================================================================
// Tipos
// ===========================================================================
type Camada = 'BRUTO' | 'BENEFICIADO';
type Operacao = 'entrada' | 'ajuste' | 'saida';

interface LoteSaldo {
	loteId: string;
	codigo: string | null;
	status: string;
	saldos: { BRUTO: number; BENEFICIADO: number };
}
interface ProdutoSaldo {
	id: string;
	nome: string;
	categoria: string | null;
	fatorConversao: number;
	unidadeCompra: string;
	unidadeVenda: string;
	estoqueMinimo: number;
	lotes: LoteSaldo[];
	avulso: { BRUTO: number; BENEFICIADO: number };
	totalBruto: number;
	totalDisponivel: number;
	abaixoMinimo: boolean;
}
/** rótulo do produto nos selects/linhas — inclui a categoria (ex.: "BANDEJA
 * M53") e, quando tem categoria, o fator de conversão também (ex.: "(0,40
 * kg)") — duas variantes da mesma categoria (ex.: B2 de 400g e B2 de 500g) só
 * se diferenciam por esse número, então precisa aparecer */
const produtoLabel = (p: {
	nome: string;
	categoria?: string | null;
	fatorConversao?: number;
}) => {
	const categoria = p.categoria?.trim();
	if (!categoria) return p.nome;
	const fator =
		p.fatorConversao != null && p.fatorConversao > 0
			? ` (${p.fatorConversao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg)`
			: '';
	return `${p.nome} — ${categoria}${fator}`;
};

interface Movimento {
	id: string;
	data: string;
	produtoId: string;
	loteId: string | null;
	camada: Camada;
	tipo: string;
	quantidade: string | number;
	unidade: string;
	origemTipo: string | null;
	origemId: string | null;
	observacao: string | null;
	produto: { nome: string };
	lote: { codigo: string | null } | null;
}

const TIPO_LABEL: Record<string, string> = {
	ENTRADA_COMPRA: 'Entrada (compra)',
	ENTRADA_MANUAL: 'Entrada manual',
	BENEF_SAIDA_BRUTO: 'Baixa bruto (benef.)',
	BENEF_ENTRADA_LIQ: 'Entrada líquida (benef.)',
	SAIDA_VENDA: 'Saída (venda)',
	SAIDA_MANUAL: 'Saída manual',
	PERDA: 'Perda',
	AJUSTE: 'Ajuste',
	DEVOLUCAO: 'Devolução',
};

const STATUS_LABEL: Record<string, string> = {
	RECEBIDO: 'Recebido',
	EM_BENEFICIAMENTO: 'Em beneficiamento',
	BENEFICIADO: 'Beneficiado',
	ENCERRADO: 'Encerrado',
};

const STATUS_BADGE: Record<string, string> = {
	RECEBIDO: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
	EM_BENEFICIAMENTO:
		'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
	BENEFICIADO:
		'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	ENCERRADO: 'bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300',
};

const SENTINEL_AVULSO = '__avulso__';
const SENTINEL_NOVO = '__novo__';
const SENTINEL_TODOS = '__todos__';

const fmt = (n: number) =>
	n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

// ===========================================================================
// Componente raiz
// ===========================================================================
export function AgroEstoque() {
	return (
		<div className="flex flex-1 flex-col gap-4">
			<div>
				<h2 className="text-lg font-bold tracking-tight">Estoque</h2>
				<p className="text-xs text-muted-foreground">
					Saldos por lote e avulso, entradas, ajustes, saídas e transferências.
				</p>
			</div>
			<Tabs defaultValue="saldos">
				<TabsList>
					<TabsTrigger value="saldos">Saldos</TabsTrigger>
					<TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
				</TabsList>
				<TabsContent value="saldos">
					<SaldosTab />
				</TabsContent>
				<TabsContent value="movimentacoes">
					<MovimentacoesTab />
				</TabsContent>
			</Tabs>
		</div>
	);
}

// ===========================================================================
// Tab Saldos
// ===========================================================================
function SaldosTab() {
	const queryClient = useQueryClient();
	const { data, isLoading: loading } = useQuery<ProdutoSaldo[]>({
		queryKey: ['agro', 'estoque-saldos'],
		queryFn: async () => {
			const res = await fetch('/api/estoque/saldos');
			if (!res.ok) return [];
			const data = await res.json();
			return (data.produtos ?? []) as ProdutoSaldo[];
		},
	});
	const produtos = data ?? [];

	const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
	const [dialogo, setDialogo] = useState<{
		tipo: Operacao | 'transferencia' | null;
		preset?: { produtoId: string; loteId?: string | null; camada?: Camada };
	}>({ tipo: null });

	// Refresh após salvar uma movimentação (passado como onSaved aos dialogs).
	const load = useCallback(() => {
		queryClient.refetchQueries({ queryKey: ['agro', 'estoque-saldos'] });
	}, [queryClient]);

	const toggle = (id: string) =>
		setExpandidos((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});

	const abrir = (
		tipo: Operacao | 'transferencia',
		preset?: { produtoId: string; loteId?: string | null; camada?: Camada },
	) => setDialogo({ tipo, preset });

	const fechar = () => setDialogo({ tipo: null });

	return (
		<Card className="mt-3">
			<CardContent className="pt-4">
				<div className="mb-3 flex flex-wrap gap-2">
					<Button size="sm" className="gap-1" onClick={() => abrir('entrada')}>
						<Plus className="h-3.5 w-3.5" />
						Nova entrada
					</Button>
					<Button
						size="sm"
						variant="outline"
						className="gap-1"
						onClick={() => abrir('ajuste')}
					>
						<SlidersHorizontal className="h-3.5 w-3.5" />
						Ajuste
					</Button>
					<Button
						size="sm"
						variant="outline"
						className="gap-1"
						onClick={() => abrir('saida')}
					>
						<Minus className="h-3.5 w-3.5" />
						Saída manual
					</Button>
					<Button
						size="sm"
						variant="outline"
						className="gap-1"
						onClick={() => abrir('transferencia')}
					>
						<ArrowRightLeft className="h-3.5 w-3.5" />
						Transferência
					</Button>
				</div>

				{loading ? (
					<TableSkeleton rows={6} cols={4} />
				) : produtos.length === 0 ? (
					<p className="py-8 text-center text-sm text-muted-foreground">
						Nenhum produto ativo cadastrado.
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-8" />
								<TableHead>Produto</TableHead>
								<TableHead className="text-right">
									Caixas a beneficiar
								</TableHead>
								<TableHead className="text-right">Kg disponível</TableHead>
								<TableHead className="text-right">Estoque mín.</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{produtos.map((p) => {
								const aberto = expandidos.has(p.id);
								const temDetalhe =
									p.lotes.length > 0 ||
									p.avulso.BRUTO !== 0 ||
									p.avulso.BENEFICIADO !== 0;
								return (
									<ProdutoLinhas
										key={p.id}
										produto={p}
										aberto={aberto}
										temDetalhe={temDetalhe}
										onToggle={() => toggle(p.id)}
										onAbrir={abrir}
									/>
								);
							})}
						</TableBody>
					</Table>
				)}
			</CardContent>

			{dialogo.tipo === 'entrada' && (
				<EntradaDialog
					produtos={produtos}
					preset={dialogo.preset}
					onClose={fechar}
					onSaved={load}
				/>
			)}
			{dialogo.tipo === 'ajuste' && (
				<AjusteDialog
					produtos={produtos}
					preset={dialogo.preset}
					onClose={fechar}
					onSaved={load}
				/>
			)}
			{dialogo.tipo === 'saida' && (
				<SaidaDialog
					produtos={produtos}
					preset={dialogo.preset}
					onClose={fechar}
					onSaved={load}
				/>
			)}
			{dialogo.tipo === 'transferencia' && (
				<TransferenciaDialog
					produtos={produtos}
					preset={dialogo.preset}
					onClose={fechar}
					onSaved={load}
				/>
			)}
		</Card>
	);
}

function ProdutoLinhas({
	produto,
	aberto,
	temDetalhe,
	onToggle,
	onAbrir,
}: {
	produto: ProdutoSaldo;
	aberto: boolean;
	temDetalhe: boolean;
	onToggle: () => void;
	onAbrir: (
		tipo: Operacao | 'transferencia',
		preset: { produtoId: string; loteId?: string | null; camada?: Camada },
	) => void;
}) {
	const unidadeBruto = produto.unidadeCompra;
	const unidadeBenef = produto.unidadeVenda;
	return (
		<>
			<TableRow className="hover:bg-muted/40">
				<TableCell>
					{temDetalhe ? (
						<button
							type="button"
							onClick={onToggle}
							className="flex h-6 w-6 items-center justify-center rounded transition-transform hover:bg-muted"
							aria-label={aberto ? 'Recolher' : 'Expandir'}
						>
							<ChevronRight
								className={`h-4 w-4 text-muted-foreground transition-transform ${aberto ? 'rotate-90' : ''}`}
							/>
						</button>
					) : null}
				</TableCell>
				<TableCell className="font-medium">{produtoLabel(produto)}</TableCell>
				<TableCell className="text-right tabular-nums">
					{fmt(produto.totalBruto)}{' '}
					<span className="text-muted-foreground">{unidadeBruto}</span>
				</TableCell>
				<TableCell className="text-right tabular-nums">
					{fmt(produto.totalDisponivel)}{' '}
					<span className="text-muted-foreground">{unidadeBenef}</span>
				</TableCell>
				<TableCell className="text-right tabular-nums text-muted-foreground">
					{fmt(produto.estoqueMinimo)}
				</TableCell>
				<TableCell>
					{produto.abaixoMinimo ? (
						<Badge className="border-none bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
							Abaixo do mínimo
						</Badge>
					) : (
						<Badge className="border-none bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
							Ok
						</Badge>
					)}
				</TableCell>
			</TableRow>
			{aberto && temDetalhe && (
				<TableRow className="bg-muted/20 hover:bg-muted/20">
					<TableCell />
					<TableCell colSpan={5} className="py-3">
						<div className="overflow-hidden rounded-lg border border-border/60">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Lote</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">
											Bruto ({unidadeBruto})
										</TableHead>
										<TableHead className="text-right">
											Beneficiado ({unidadeBenef})
										</TableHead>
										<TableHead className="text-right">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{produto.lotes.map((l) => (
										<TableRow key={l.loteId}>
											<TableCell className="font-medium">
												{l.codigo ?? l.loteId.slice(0, 8)}
											</TableCell>
											<TableCell>
												<Badge
													className={`border-none ${STATUS_BADGE[l.status] ?? STATUS_BADGE.RECEBIDO}`}
												>
													{STATUS_LABEL[l.status] ?? l.status}
												</Badge>
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{fmt(l.saldos.BRUTO)}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{fmt(l.saldos.BENEFICIADO)}
											</TableCell>
											<TableCell className="text-right">
												<div className="flex justify-end gap-1">
													<Button
														size="sm"
														variant="ghost"
														className="h-7 px-2 text-xs"
														disabled={l.status === 'ENCERRADO'}
														onClick={() =>
															onAbrir('entrada', {
																produtoId: produto.id,
																loteId: l.loteId,
																camada: 'BENEFICIADO',
															})
														}
													>
														+ Entrada
													</Button>
													<Button
														size="sm"
														variant="ghost"
														className="h-7 px-2 text-xs"
														onClick={() =>
															onAbrir('ajuste', {
																produtoId: produto.id,
																loteId: l.loteId,
																camada: 'BENEFICIADO',
															})
														}
													>
														Ajuste
													</Button>
													<Button
														size="sm"
														variant="ghost"
														className="h-7 px-2 text-xs"
														disabled={l.status === 'ENCERRADO'}
														onClick={() =>
															onAbrir('saida', {
																produtoId: produto.id,
																loteId: l.loteId,
																camada: 'BENEFICIADO',
															})
														}
													>
														Saída
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
									{(produto.avulso.BRUTO !== 0 ||
										produto.avulso.BENEFICIADO !== 0) && (
										<TableRow className="italic">
											<TableCell className="text-muted-foreground">
												Sem lote (avulso)
											</TableCell>
											<TableCell>—</TableCell>
											<TableCell className="text-right tabular-nums">
												{fmt(produto.avulso.BRUTO)}
											</TableCell>
											<TableCell className="text-right tabular-nums">
												{fmt(produto.avulso.BENEFICIADO)}
											</TableCell>
											<TableCell className="text-right">
												<Button
													size="sm"
													variant="ghost"
													className="h-7 px-2 text-xs"
													onClick={() =>
														onAbrir('ajuste', {
															produtoId: produto.id,
															loteId: null,
															camada: 'BENEFICIADO',
														})
													}
												>
													Ajuste
												</Button>
											</TableCell>
										</TableRow>
									)}
								</TableBody>
							</Table>
						</div>
					</TableCell>
				</TableRow>
			)}
		</>
	);
}

// ===========================================================================
// Helpers compartilhados pelos diálogos
// ===========================================================================
function useLotesDe(produtoId: string | undefined, produtos: ProdutoSaldo[]) {
	return useMemo(() => {
		if (!produtoId) return [];
		return produtos.find((p) => p.id === produtoId)?.lotes ?? [];
	}, [produtoId, produtos]);
}

function unidadeDeCamada(p: ProdutoSaldo | undefined, camada: Camada) {
	if (!p) return '';
	return camada === 'BRUTO' ? p.unidadeCompra : p.unidadeVenda;
}

function saldoDe(
	produtos: ProdutoSaldo[],
	produtoId: string,
	loteId: string | null | undefined,
	camada: Camada,
): number {
	const p = produtos.find((x) => x.id === produtoId);
	if (!p) return 0;
	if (loteId) {
		return p.lotes.find((l) => l.loteId === loteId)?.saldos[camada] ?? 0;
	}
	return p.avulso[camada];
}

// ===========================================================================
// Diálogo: Nova Entrada
// ===========================================================================
function EntradaDialog({
	produtos,
	preset,
	onClose,
	onSaved,
}: {
	produtos: ProdutoSaldo[];
	preset?: { produtoId?: string; loteId?: string | null; camada?: Camada };
	onClose: () => void;
	onSaved: () => void;
}) {
	const [produtoId, setProdutoId] = useState(preset?.produtoId ?? '');
	const [loteSel, setLoteSel] = useState<string>(
		preset?.loteId ?? SENTINEL_AVULSO,
	);
	const [camada, setCamada] = useState<Camada>(preset?.camada ?? 'BRUTO');
	const [quantidade, setQuantidade] = useState('');
	const [motivo, setMotivo] = useState('Saldo inicial');
	const [observacao, setObservacao] = useState('');
	const [saving, setSaving] = useState(false);

	// Campos do novo lote (inline)
	const [novoCodigo, setNovoCodigo] = useState('');
	const [novoFator, setNovoFator] = useState('');
	const [novaData, setNovaData] = useState('');

	const produto = produtos.find((p) => p.id === produtoId);
	const lotes = useLotesDe(produtoId, produtos);
	const criandoNovo = loteSel === SENTINEL_NOVO;
	const unidade = unidadeDeCamada(produto, camada);

	// "Novo lote" só em BRUTO (lote = recebimento de matéria-prima).
	const permitirNovoLote = camada === 'BRUTO';
	useEffect(() => {
		if (!permitirNovoLote && loteSel === SENTINEL_NOVO) {
			setLoteSel(SENTINEL_AVULSO);
		}
	}, [permitirNovoLote, loteSel]);

	const salvar = async () => {
		if (!produtoId) return toast.error('Selecione um produto');
		const qtd = Number(quantidade);
		if (!quantidade || Number.isNaN(qtd) || qtd <= 0)
			return toast.error('Informe uma quantidade válida');
		if (!motivo) return toast.error('Informe o motivo');
		setSaving(true);
		try {
			// Novo lote em BRUTO → cria o lote via /api/lotes (já gera ENTRADA_COMPRA).
			if (criandoNovo) {
				const res = await fetch('/api/lotes', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						produtoId,
						codigo: novoCodigo || null,
						qtdCaixasRecebidas: qtd,
						fatorConversao: novoFator ? Number(novoFator) : undefined,
						dataRecebimento: novaData || undefined,
						observacoes: motivo,
					}),
				});
				if (res.ok) {
					toast.success('Lote criado com entrada de estoque');
					onSaved();
					onClose();
				} else {
					const e = await res.json().catch(() => ({}));
					toast.error(e.error || 'Erro ao criar lote');
				}
				return;
			}
			// Lote existente ou avulso → movimento manual.
			const res = await fetch('/api/estoque/movimentacoes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					produtoId,
					loteId: loteSel === SENTINEL_AVULSO ? null : loteSel,
					camada,
					operacao: 'entrada',
					quantidade: qtd,
					motivo,
					observacao: observacao || null,
				}),
			});
			if (res.ok) {
				toast.success('Entrada registrada');
				onSaved();
				onClose();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao registrar entrada');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Plus className="h-4 w-4" /> Nova entrada
					</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Produto</Label>
						<Select value={produtoId} onValueChange={setProdutoId}>
							<SelectTrigger>
								<SelectValue placeholder="Selecione" />
							</SelectTrigger>
							<SelectContent>
								{produtos.map((p) => (
									<SelectItem key={p.id} value={p.id}>
										{produtoLabel(p)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Camada</Label>
							<Select
								value={camada}
								onValueChange={(v) => setCamada(v as Camada)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="BRUTO">
										Bruto ({produto?.unidadeCompra ?? 'caixa'})
									</SelectItem>
									<SelectItem value="BENEFICIADO">
										Beneficiado ({produto?.unidadeVenda ?? 'kg'})
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Lote</Label>
							<Select value={loteSel} onValueChange={setLoteSel}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{permitirNovoLote && (
										<SelectItem value={SENTINEL_NOVO}>
											+ Criar novo lote…
										</SelectItem>
									)}
									<SelectItem value={SENTINEL_AVULSO}>
										Sem lote (avulso)
									</SelectItem>
									{lotes.map((l) => (
										<SelectItem
											key={l.loteId}
											value={l.loteId}
											disabled={l.status === 'ENCERRADO'}
										>
											{l.codigo ?? l.loteId.slice(0, 8)}{' '}
											{l.status === 'ENCERRADO' ? '(encerrado)' : ''}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					{criandoNovo && (
						<div className="rounded-lg border border-dashed p-3">
							<p className="mb-2 text-xs font-semibold text-muted-foreground">
								Novo lote (recebimento)
							</p>
							<div className="grid grid-cols-2 gap-3">
								<div className="grid gap-1.5">
									<Label>Código (opcional)</Label>
									<Input
										value={novoCodigo}
										onChange={(e) => setNovoCodigo(e.target.value)}
										placeholder="L-2026-001"
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>Fator kg/caixa (opcional)</Label>
									<Input
										type="number"
										value={novoFator}
										onChange={(e) => setNovoFator(e.target.value)}
										placeholder="Padrão do produto"
									/>
								</div>
								<div className="col-span-2 grid gap-1.5">
									<Label>Data de recebimento (opcional)</Label>
									<Input
										type="date"
										value={novaData}
										onChange={(e) => setNovaData(e.target.value)}
									/>
								</div>
							</div>
						</div>
					)}

					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Quantidade {unidade && `(${unidade})`}</Label>
							<Input
								type="number"
								value={quantidade}
								onChange={(e) => setQuantidade(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>Motivo</Label>
							<Input
								value={motivo}
								onChange={(e) => setMotivo(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Input
							value={observacao}
							onChange={(e) => setObservacao(e.target.value)}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving}>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Registrar'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ===========================================================================
// Diálogo: Ajuste
// ===========================================================================
function AjusteDialog({
	produtos,
	preset,
	onClose,
	onSaved,
}: {
	produtos: ProdutoSaldo[];
	preset?: { produtoId?: string; loteId?: string | null; camada?: Camada };
	onClose: () => void;
	onSaved: () => void;
}) {
	const [produtoId, setProdutoId] = useState(preset?.produtoId ?? '');
	const [loteSel, setLoteSel] = useState<string>(
		preset?.loteId ?? SENTINEL_AVULSO,
	);
	const [camada, setCamada] = useState<Camada>(preset?.camada ?? 'BENEFICIADO');
	const [direcao, setDirecao] = useState<'positivo' | 'negativo'>('positivo');
	const [quantidade, setQuantidade] = useState('');
	const [motivo, setMotivo] = useState('');
	const [observacao, setObservacao] = useState('');
	const [saving, setSaving] = useState(false);

	const produto = produtos.find((p) => p.id === produtoId);
	const lotes = useLotesDe(produtoId, produtos);
	const unidade = unidadeDeCamada(produto, camada);
	const saldoAtual = saldoDe(
		produtos,
		produtoId,
		loteSel === SENTINEL_AVULSO ? null : loteSel,
		camada,
	);

	const salvar = async () => {
		if (!produtoId) return toast.error('Selecione um produto');
		const qtd = Number(quantidade);
		if (!quantidade || Number.isNaN(qtd) || qtd <= 0)
			return toast.error('Informe uma quantidade válida');
		if (!motivo) return toast.error('Informe o motivo do ajuste');
		setSaving(true);
		try {
			const res = await fetch('/api/estoque/movimentacoes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					produtoId,
					loteId: loteSel === SENTINEL_AVULSO ? null : loteSel,
					camada,
					operacao: 'ajuste',
					quantidade: qtd,
					direcao,
					motivo,
					observacao: observacao || null,
				}),
			});
			if (res.ok) {
				toast.success('Ajuste registrado');
				onSaved();
				onClose();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao registrar ajuste');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<SlidersHorizontal className="h-4 w-4" /> Ajuste de saldo
					</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Produto</Label>
							<Select value={produtoId} onValueChange={setProdutoId}>
								<SelectTrigger>
									<SelectValue placeholder="Selecione" />
								</SelectTrigger>
								<SelectContent>
									{produtos.map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{produtoLabel(p)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Camada</Label>
							<Select
								value={camada}
								onValueChange={(v) => setCamada(v as Camada)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="BRUTO">
										Bruto ({produto?.unidadeCompra ?? 'caixa'})
									</SelectItem>
									<SelectItem value="BENEFICIADO">
										Beneficiado ({produto?.unidadeVenda ?? 'kg'})
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Lote</Label>
						<Select value={loteSel} onValueChange={setLoteSel}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={SENTINEL_AVULSO}>
									Sem lote (avulso)
								</SelectItem>
								{lotes.map((l) => (
									<SelectItem key={l.loteId} value={l.loteId}>
										{l.codigo ?? l.loteId.slice(0, 8)}{' '}
										{l.status === 'ENCERRADO' ? '(encerrado)' : ''}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
						Saldo atual:{' '}
						<strong>
							{fmt(saldoAtual)} {unidade}
						</strong>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Direção</Label>
							<Select
								value={direcao}
								onValueChange={(v) => setDirecao(v as 'positivo' | 'negativo')}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="positivo">+ Aumentar</SelectItem>
									<SelectItem value="negativo">− Reduzir</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Quantidade {unidade && `(${unidade})`}</Label>
							<Input
								type="number"
								value={quantidade}
								onChange={(e) => setQuantidade(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Motivo</Label>
						<Input
							value={motivo}
							onChange={(e) => setMotivo(e.target.value)}
							placeholder="Ex.: Correção de inventário"
						/>
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Input
							value={observacao}
							onChange={(e) => setObservacao(e.target.value)}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving}>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Ajustar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ===========================================================================
// Diálogo: Saída manual
// ===========================================================================
const MOTIVOS_SAIDA = [
	'Consumo interno',
	'Amostra',
	'Perda',
	'Doação',
	'Outro',
];

function SaidaDialog({
	produtos,
	preset,
	onClose,
	onSaved,
}: {
	produtos: ProdutoSaldo[];
	preset?: { produtoId?: string; loteId?: string | null; camada?: Camada };
	onClose: () => void;
	onSaved: () => void;
}) {
	const [produtoId, setProdutoId] = useState(preset?.produtoId ?? '');
	const [loteSel, setLoteSel] = useState<string>(
		preset?.loteId ?? SENTINEL_AVULSO,
	);
	const [camada, setCamada] = useState<Camada>(preset?.camada ?? 'BENEFICIADO');
	const [quantidade, setQuantidade] = useState('');
	const [motivo, setMotivo] = useState(MOTIVOS_SAIDA[0]);
	const [observacao, setObservacao] = useState('');
	const [saving, setSaving] = useState(false);

	const produto = produtos.find((p) => p.id === produtoId);
	const lotes = useLotesDe(produtoId, produtos);
	const unidade = unidadeDeCamada(produto, camada);
	const loteId = loteSel === SENTINEL_AVULSO ? null : loteSel;
	const saldoAtual = saldoDe(produtos, produtoId, loteId, camada);
	const qtd = Number(quantidade);
	const insuficiente = !Number.isNaN(qtd) && qtd > saldoAtual;

	const salvar = async () => {
		if (!produtoId) return toast.error('Selecione um produto');
		if (!quantidade || Number.isNaN(qtd) || qtd <= 0)
			return toast.error('Informe uma quantidade válida');
		if (insuficiente) return toast.error('Saldo insuficiente');
		setSaving(true);
		try {
			const res = await fetch('/api/estoque/movimentacoes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					produtoId,
					loteId,
					camada,
					operacao: 'saida',
					quantidade: qtd,
					motivo,
					observacao: observacao || null,
				}),
			});
			if (res.ok) {
				toast.success('Saída registrada');
				onSaved();
				onClose();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao registrar saída');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Minus className="h-4 w-4" /> Saída manual
					</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Produto</Label>
							<Select value={produtoId} onValueChange={setProdutoId}>
								<SelectTrigger>
									<SelectValue placeholder="Selecione" />
								</SelectTrigger>
								<SelectContent>
									{produtos.map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{produtoLabel(p)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Camada</Label>
							<Select
								value={camada}
								onValueChange={(v) => setCamada(v as Camada)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="BRUTO">
										Bruto ({produto?.unidadeCompra ?? 'caixa'})
									</SelectItem>
									<SelectItem value="BENEFICIADO">
										Beneficiado ({produto?.unidadeVenda ?? 'kg'})
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Lote</Label>
						<Select value={loteSel} onValueChange={setLoteSel}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={SENTINEL_AVULSO}>
									Sem lote (avulso)
								</SelectItem>
								{lotes.map((l) => (
									<SelectItem
										key={l.loteId}
										value={l.loteId}
										disabled={l.status === 'ENCERRADO'}
									>
										{l.codigo ?? l.loteId.slice(0, 8)}{' '}
										{l.status === 'ENCERRADO' ? '(encerrado)' : ''}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
						Saldo atual:{' '}
						<strong>
							{fmt(saldoAtual)} {unidade}
						</strong>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Quantidade {unidade && `(${unidade})`}</Label>
							<Input
								type="number"
								value={quantidade}
								onChange={(e) => setQuantidade(e.target.value)}
							/>
							{insuficiente && (
								<p className="text-xs text-red-600">
									Quantidade maior que o saldo disponível.
								</p>
							)}
						</div>
						<div className="grid gap-1.5">
							<Label>Motivo</Label>
							<Select value={motivo} onValueChange={setMotivo}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{MOTIVOS_SAIDA.map((m) => (
										<SelectItem key={m} value={m}>
											{m}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Input
							value={observacao}
							onChange={(e) => setObservacao(e.target.value)}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving || insuficiente}>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Registrar saída'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ===========================================================================
// Diálogo: Transferência entre lotes
// ===========================================================================
function TransferenciaDialog({
	produtos,
	preset,
	onClose,
	onSaved,
}: {
	produtos: ProdutoSaldo[];
	preset?: { produtoId?: string; loteId?: string | null; camada?: Camada };
	onClose: () => void;
	onSaved: () => void;
}) {
	const [produtoId, setProdutoId] = useState(preset?.produtoId ?? '');
	const [loteOrigem, setLoteOrigem] = useState(preset?.loteId ?? '');
	const [loteDestino, setLoteDestino] = useState('');
	const [camada, setCamada] = useState<Camada>(preset?.camada ?? 'BENEFICIADO');
	const [quantidade, setQuantidade] = useState('');
	const [observacao, setObservacao] = useState('');
	const [saving, setSaving] = useState(false);

	const produto = produtos.find((p) => p.id === produtoId);
	const lotes = useLotesDe(produtoId, produtos);
	// Lotes ativos (não encerrados) do produto.
	const lotesAtivos = lotes.filter((l) => l.status !== 'ENCERRADO');
	const unidade = unidadeDeCamada(produto, camada);
	const saldoOrigem = saldoDe(produtos, produtoId, loteOrigem, camada);
	const qtd = Number(quantidade);
	const insuficiente = loteOrigem
		? !Number.isNaN(qtd) && qtd > saldoOrigem
		: false;

	const salvar = async () => {
		if (!produtoId) return toast.error('Selecione um produto');
		if (!loteOrigem) return toast.error('Selecione o lote de origem');
		if (!loteDestino) return toast.error('Selecione o lote de destino');
		if (loteOrigem === loteDestino)
			return toast.error('Origem e destino devem ser diferentes');
		if (!quantidade || Number.isNaN(qtd) || qtd <= 0)
			return toast.error('Informe uma quantidade válida');
		if (insuficiente)
			return toast.error('Saldo insuficiente no lote de origem');
		setSaving(true);
		try {
			const res = await fetch('/api/estoque/transferencia', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					produtoId,
					loteOrigemId: loteOrigem,
					loteDestinoId: loteDestino,
					camada,
					quantidade: qtd,
					observacao: observacao || null,
				}),
			});
			if (res.ok) {
				toast.success('Transferência realizada');
				onSaved();
				onClose();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao transferir');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<ArrowRightLeft className="h-4 w-4" /> Transferência entre lotes
					</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Produto</Label>
							<Select
								value={produtoId}
								onValueChange={(v) => {
									setProdutoId(v);
									setLoteOrigem('');
									setLoteDestino('');
								}}
							>
								<SelectTrigger>
									<SelectValue placeholder="Selecione" />
								</SelectTrigger>
								<SelectContent>
									{produtos.map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{produtoLabel(p)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Camada</Label>
							<Select
								value={camada}
								onValueChange={(v) => setCamada(v as Camada)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="BRUTO">
										Bruto ({produto?.unidadeCompra ?? 'caixa'})
									</SelectItem>
									<SelectItem value="BENEFICIADO">
										Beneficiado ({produto?.unidadeVenda ?? 'kg'})
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Lote de origem</Label>
							<Select value={loteOrigem} onValueChange={setLoteOrigem}>
								<SelectTrigger>
									<SelectValue placeholder="Selecione" />
								</SelectTrigger>
								<SelectContent>
									{lotesAtivos.map((l) => (
										<SelectItem key={l.loteId} value={l.loteId}>
											{l.codigo ?? l.loteId.slice(0, 8)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label>Lote de destino</Label>
							<Select value={loteDestino} onValueChange={setLoteDestino}>
								<SelectTrigger>
									<SelectValue placeholder="Selecione" />
								</SelectTrigger>
								<SelectContent>
									{lotesAtivos
										.filter((l) => l.loteId !== loteOrigem)
										.map((l) => (
											<SelectItem key={l.loteId} value={l.loteId}>
												{l.codigo ?? l.loteId.slice(0, 8)}
											</SelectItem>
										))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
						Saldo da origem:{' '}
						<strong>
							{fmt(saldoOrigem)} {unidade}
						</strong>
					</div>
					<div className="grid gap-1.5">
						<Label>Quantidade {unidade && `(${unidade})`}</Label>
						<Input
							type="number"
							value={quantidade}
							onChange={(e) => setQuantidade(e.target.value)}
						/>
						{insuficiente && (
							<p className="text-xs text-red-600">
								Quantidade maior que o saldo da origem.
							</p>
						)}
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Input
							value={observacao}
							onChange={(e) => setObservacao(e.target.value)}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving || insuficiente}>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Transferir'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ===========================================================================
// Tab Movimentações (Extrato)
// ===========================================================================
function MovimentacoesTab() {
	const { setActiveComponent, setPedidoDetalheId } = useNavigation();
	const [filtroProduto, setFiltroProduto] = useState('');
	const [filtroLote, setFiltroLote] = useState('');

	// linha de "Saída (venda)" leva pro pedido correspondente, na aba Pedidos
	const abrirPedido = (m: Movimento) => {
		if (m.origemTipo !== 'venda' || !m.origemId) return;
		setPedidoDetalheId(m.origemId);
		setActiveComponent('vendas');
	};

	// Reaproveita o cache de saldos compartilhado com a aba Saldos.
	const { data: produtosData } = useQuery<ProdutoSaldo[]>({
		queryKey: ['agro', 'estoque-saldos'],
		queryFn: async () => {
			const res = await fetch('/api/estoque/saldos');
			if (!res.ok) return [];
			const data = await res.json();
			return (data.produtos ?? []) as ProdutoSaldo[];
		},
	});
	const produtos = produtosData ?? [];

	const movsQuery = useQuery<Movimento[]>({
		queryKey: ['agro', 'estoque-movimentacoes', filtroProduto, filtroLote],
		queryFn: async () => {
			const params = new URLSearchParams();
			if (filtroProduto) params.set('produtoId', filtroProduto);
			if (filtroLote) params.set('loteId', filtroLote);
			params.set('limit', '500');
			const res = await fetch(`/api/estoque/movimentacoes?${params}`);
			if (!res.ok) return [];
			const data = await res.json();
			return (data.movimentacoes ?? []) as Movimento[];
		},
	});
	const movs = movsQuery.data ?? [];
	const loading = movsQuery.isLoading;

	const lotesDoProduto = useLotesDe(filtroProduto || undefined, produtos);

	const trocarProduto = (v: string) => {
		setFiltroProduto(v === SENTINEL_TODOS ? '' : v);
		setFiltroLote('');
	};

	return (
		<Card className="mt-3">
			<CardContent className="pt-4">
				<div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
					<Select
						value={filtroProduto || SENTINEL_TODOS}
						onValueChange={trocarProduto}
					>
						<SelectTrigger>
							<SelectValue placeholder="Todos os produtos" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={SENTINEL_TODOS}>Todos os produtos</SelectItem>
							{produtos.map((p) => (
								<SelectItem key={p.id} value={p.id}>
									{produtoLabel(p)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={filtroLote || SENTINEL_TODOS}
						onValueChange={(v) => setFiltroLote(v === SENTINEL_TODOS ? '' : v)}
					>
						<SelectTrigger>
							<SelectValue placeholder="Todos os lotes" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={SENTINEL_TODOS}>Todos os lotes</SelectItem>
							{lotesDoProduto.map((l) => (
								<SelectItem key={l.loteId} value={l.loteId}>
									{l.codigo ?? l.loteId.slice(0, 8)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button
						variant="outline"
						onClick={() => movsQuery.refetch()}
						className="gap-1"
					>
						<Package className="h-3.5 w-3.5" />
						Atualizar
					</Button>
				</div>

				{loading ? (
					<TableSkeleton rows={8} cols={5} />
				) : movs.length === 0 ? (
					<p className="py-8 text-center text-sm text-muted-foreground">
						Nenhuma movimentação encontrada.
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Data</TableHead>
								<TableHead>Produto</TableHead>
								<TableHead>Lote</TableHead>
								<TableHead>Camada</TableHead>
								<TableHead>Tipo</TableHead>
								<TableHead className="text-right">Quantidade</TableHead>
								<TableHead>Observação</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{movs.map((m) => {
								const qtd = Number(m.quantidade);
								const positiva = qtd >= 0;
								const clicavel = m.origemTipo === 'venda' && !!m.origemId;
								return (
									<TableRow
										key={m.id}
										className={
											clicavel ? 'cursor-pointer hover:bg-muted/40' : undefined
										}
										onClick={clicavel ? () => abrirPedido(m) : undefined}
										title={clicavel ? 'Abrir o pedido desta venda' : undefined}
									>
										<TableCell className="whitespace-nowrap text-muted-foreground">
											{new Date(m.data).toLocaleString('pt-BR', {
												day: '2-digit',
												month: '2-digit',
												year: '2-digit',
												hour: '2-digit',
												minute: '2-digit',
											})}
										</TableCell>
										<TableCell className="font-medium">
											{m.produto?.nome ?? '—'}
										</TableCell>
										<TableCell className="text-muted-foreground">
											{m.lote?.codigo ??
												(m.loteId ? m.loteId.slice(0, 8) : 'Avulso')}
										</TableCell>
										<TableCell className="text-muted-foreground">
											{m.camada === 'BRUTO' ? 'Bruto' : 'Beneficiado'}
										</TableCell>
										<TableCell>
											<Badge className="border-none bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
												{TIPO_LABEL[m.tipo] ?? m.tipo}
											</Badge>
										</TableCell>
										<TableCell
											className={`text-right tabular-nums font-medium ${positiva ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
										>
											{positiva ? '+' : ''}
											{fmt(qtd)} {m.unidade}
										</TableCell>
										<TableCell className="max-w-xs truncate text-muted-foreground">
											<span className="flex items-center gap-1">
												{clicavel && (
													<ExternalLink className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
												)}
												{m.observacao ?? (clicavel ? 'Ver pedido' : '—')}
											</span>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				)}
			</CardContent>
		</Card>
	);
}
