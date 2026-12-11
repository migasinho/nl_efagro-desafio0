'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
	AlertTriangle,
	ArrowLeft,
	Boxes,
	Calendar,
	CheckCircle2,
	Cog,
	DollarSign,
	Factory,
	HandCoins,
	Hash,
	Loader2,
	Lock,
	Package,
	PackagePlus,
	Pencil,
	Plus,
	Printer,
	RotateCcw,
	Scale,
	Scissors,
	Search,
	Sprout,
	Target,
	Trash2,
	TrendingDown,
	Truck,
	Users,
	XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/agro/agro-skeletons';
import { useAuth } from '@/components/auth-context';
import { PagamentoDialog } from '@/components/fornecedor-detalhe';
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
	DialogDescription,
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
import { Separator } from '@/components/ui/separator';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/utils';

interface ProdutoAgro {
	id: string;
	nome: string;
	categoria?: string | null;
	unidadeCompra: string;
	unidadeVenda: string;
	fatorConversao: string | number;
}
/** tipo (coluna da produção) = categoria do produto (fallback: nome) */
const tipoKeyDe = (nome?: string | null, categoria?: string | null) =>
	categoria?.trim() || nome?.trim() || '—';
/** rótulo do produto nos selects — inclui a categoria (ex.: "BANDEJA M53") e,
 * quando tem categoria, o fator de conversão também (ex.: "(0,40 kg)") — duas
 * variantes da mesma categoria (ex.: B2 de 400g e B2 de 500g) só se
 * diferenciam por esse número, então precisa aparecer */
const produtoLabel = (p: {
	nome: string;
	categoria?: string | null;
	fatorConversao?: string | number;
}) => {
	const categoria = p.categoria?.trim();
	if (!categoria) return p.nome;
	const fator =
		p.fatorConversao != null && Number(p.fatorConversao) > 0
			? ` (${fmt(p.fatorConversao, 2)} kg)`
			: '';
	return `${p.nome} — ${categoria}${fator}`;
};

/** tipos de bandeja/caixa mais usados — sugestão rápida (autocomplete) nas
 * linhas de beneficiamento; ao escolher um, preenche o peso (kg) também */
const TIPOS_BANDEJA_PRESET: { tipo: string; pesoKg: number }[] = [
	{ tipo: 'Bandeja Amarela', pesoKg: 0.5 },
	{ tipo: 'Bandeja Branca 400', pesoKg: 0.4 },
	{ tipo: 'Bandeja Branca 500', pesoKg: 0.5 },
	{ tipo: 'Vácuo', pesoKg: 0.5 },
	{ tipo: 'Caixa 10kg', pesoKg: 10 },
	{ tipo: 'Caixa 18kg', pesoKg: 18 },
	{ tipo: 'Caixa 20kg', pesoKg: 20 },
];

interface Fornecedor {
	id: string;
	nome: string;
}

type LoteStatus =
	| 'RECEBIDO'
	| 'EM_BENEFICIAMENTO'
	| 'BENEFICIADO'
	| 'ENCERRADO';

interface BeneficiamentoItem {
	id: string;
	tipo: string | null;
	pesoBandejaG: string | number | null;
	quantidadeBandejas: string | number;
	kgLiquido: string | number;
	caixasConsumidas: string | number | null;
	loteId: string | null;
	produtoId: string | null;
}

interface Beneficiamento {
	id: string;
	data: string;
	caixasProcessadas: string | number;
	kgLiquidoGerado: string | number;
	kgMerma: string | number;
	funcionarioNome?: string | null;
	observacoes?: string | null;
	itens?: BeneficiamentoItem[];
}

interface Lote {
	id: string;
	produtoId: string;
	fornecedorId?: string | null;
	codigo: string | null;
	status: LoteStatus;
	dataRecebimento: string;
	qtdCaixasRecebidas: string | number;
	precoCaixa?: string | number | null;
	caixasBeneficiadas: string | number;
	fatorConversao: string | number;
	kgBrutoEstimado: string | number;
	kgBeneficiadoTotal: string | number;
	kgMermaTotal: string | number;
	caixasABeneficiar: number;
	valorTotal?: number;
	valorPago?: number;
	statusPagamento?: 'PAGO' | 'PARCIAL' | 'PENDENTE';
	observacoes?: string | null;
	produto?: { nome: string; unidadeVenda: string; unidadeCompra?: string };
	fornecedor?: { nome: string } | null;
	beneficiamentos?: Beneficiamento[];
}

const PAG_META = {
	PAGO: { label: 'Roça paga', cls: 'bg-emerald-100 text-emerald-700' },
	PARCIAL: { label: 'Pago parcial', cls: 'bg-amber-100 text-amber-700' },
	PENDENTE: { label: 'Roça a pagar', cls: 'bg-rose-100 text-rose-700' },
} as const;

function PagamentoBadge({ lote }: { lote: Lote }) {
	if (!lote.fornecedorId || !lote.valorTotal) return null;
	const m = PAG_META[lote.statusPagamento ?? 'PENDENTE'];
	return <Badge className={`border-none ${m.cls}`}>{m.label}</Badge>;
}

function PagarRocaButton({
	lote,
	size = 'sm',
}: {
	lote: Lote;
	size?: 'sm' | 'default';
}) {
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const total = lote.valorTotal ?? 0;
	const restante = Math.max(0, total - (lote.valorPago ?? 0));
	const motivo = !lote.fornecedorId
		? 'Lote sem fornecedor'
		: !total
			? 'Lote sem preço por caixa'
			: restante <= 0.005
				? 'Roça já paga'
				: '';
	return (
		<>
			<Button
				size={size}
				variant="outline"
				className="gap-1 text-emerald-700"
				disabled={!!motivo}
				title={motivo || `Saldo da roça: ${formatCurrency(restante)}`}
				onClick={() => setOpen(true)}
			>
				<HandCoins className="h-3.5 w-3.5" /> Pagar roça
			</Button>
			{lote.fornecedorId && (
				<PagamentoDialog
					open={open}
					onOpenChange={setOpen}
					fornecedorId={lote.fornecedorId}
					loteId={lote.id}
					titulo="Pagar roça"
					saldoAPagar={restante}
					onSaved={() => {
						queryClient.refetchQueries({ queryKey: ['agro', 'lotes'] });
						queryClient.refetchQueries({ queryKey: ['agro', 'fornecedores'] });
					}}
				/>
			)}
		</>
	);
}

// espelha ADMIN_CARGOS de src/lib/api-auth.ts (server-only, não pode ser
// importado direto num client component)
const ADMIN_CARGOS = new Set([
	'admin',
	'dono',
	'administrador',
	'gerencia',
	'gerente',
]);

const STATUS_META: Record<
	LoteStatus,
	{
		label: string;
		cls: string;
		dot: string;
		border: string;
		icon: typeof Package;
	}
> = {
	RECEBIDO: {
		label: 'Recebido',
		cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
		dot: 'bg-zinc-400',
		border: 'border-l-zinc-400',
		icon: Package,
	},
	EM_BENEFICIAMENTO: {
		label: 'Em beneficiamento',
		cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
		dot: 'bg-sky-500',
		border: 'border-l-sky-500',
		icon: Cog,
	},
	BENEFICIADO: {
		label: 'Beneficiado',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
		dot: 'bg-emerald-500',
		border: 'border-l-emerald-500',
		icon: CheckCircle2,
	},
	ENCERRADO: {
		label: 'Encerrado',
		cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
		dot: 'bg-slate-500',
		border: 'border-l-slate-500',
		icon: Lock,
	},
};

const fmtDate = (s?: string) =>
	s ? new Date(s).toLocaleDateString('pt-BR') : '—';
const fmtDateTime = (s?: string) =>
	s
		? new Date(s).toLocaleString('pt-BR', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit',
			})
		: '—';

const fmt = (v: string | number, dec = 0) =>
	Number(v).toLocaleString('pt-BR', {
		minimumFractionDigits: dec,
		maximumFractionDigits: dec,
	});

const loteTitulo = (l: Lote) => l.codigo || l.produto?.nome || 'Lote';

export function AgroLotes() {
	const queryClient = useQueryClient();
	const { user } = useAuth();
	const isAdmin = ADMIN_CARGOS.has((user?.cargo ?? '').toLowerCase());

	const lotesQuery = useQuery<Lote[]>({
		queryKey: ['agro', 'lotes'],
		queryFn: async () => {
			const res = await fetch('/api/lotes');
			return res.ok ? ((await res.json()) as Lote[]) : [];
		},
	});
	const produtosQuery = useQuery<ProdutoAgro[]>({
		queryKey: ['agro', 'produtos-ativos'],
		queryFn: async () => {
			const res = await fetch('/api/produtos?ativo=true');
			return res.ok ? ((await res.json()) as ProdutoAgro[]) : [];
		},
	});
	const fornecedoresQuery = useQuery<Fornecedor[]>({
		queryKey: ['agro', 'fornecedores'],
		queryFn: async () => {
			const res = await fetch('/api/fornecedores');
			return res.ok ? ((await res.json()) as Fornecedor[]) : [];
		},
	});
	const producaoQuery = useQuery<{ funcionariosConhecidos?: string[] }>({
		queryKey: ['agro', 'producao', 'funcionarios'],
		queryFn: async () => {
			const res = await fetch('/api/producao');
			return res.ok
				? ((await res.json()) as { funcionariosConhecidos?: string[] })
				: {};
		},
	});

	const lotes = lotesQuery.data ?? [];
	const produtos = produtosQuery.data ?? [];
	const fornecedores = fornecedoresQuery.data ?? [];
	const funcionarios = producaoQuery.data?.funcionariosConhecidos ?? [];
	const loading = lotesQuery.isLoading;

	const [novoOpen, setNovoOpen] = useState(false);
	const [editarLote, setEditarLote] = useState<Lote | null>(null);
	const [benefLote, setBenefLote] = useState<Lote | null>(null);
	const [benefFuncionario, setBenefFuncionario] = useState<string>('');
	const [prodTick, setProdTick] = useState(0);
	// aba controlada: sobrevive ao re-render do loading (senão volta pra "lotes")
	const [aba, setAba] = useState<'lotes' | 'producao'>('lotes');
	const [selecionada, setSelecionada] = useState<Lote | null>(null);

	const [busca, setBusca] = useState('');
	const [filtroStatus, setFiltroStatus] = useState<'TODOS' | LoteStatus>(
		'TODOS',
	);

	// Refresh após mutações: refaz as queries (em cache) e devolve a lista de
	// lotes atualizada — usado por abrirDetalhe/refresh e onSaved dos dialogs.
	const carregar = useCallback(async (): Promise<Lote[]> => {
		await Promise.all([
			queryClient.refetchQueries({ queryKey: ['agro', 'lotes'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'produtos-ativos'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'fornecedores'] }),
		]);
		return (
			(queryClient.getQueryData(['agro', 'lotes']) as Lote[] | undefined) ?? []
		);
	}, [queryClient]);

	// busca o detalhe completo (inclui beneficiamentos[]) e abre a tela de detalhe
	const abrirDetalhe = useCallback(async (lote: Lote) => {
		setSelecionada({ ...lote }); // abre já com o que a lista tem
		try {
			const res = await fetch(`/api/lotes/${lote.id}`);
			if (res.ok) {
				const full: Lote = await res.json();
				setSelecionada(full);
			}
		} catch {
			// mantém o que a lista forneceu
		}
	}, []);

	// re-carrega a lista e atualiza o detalhe aberto com os dados completos
	const refreshKeepingDetail = useCallback(async () => {
		const list = await carregar();
		setSelecionada((prev) => {
			if (!prev) return null;
			const fromList = list.find((x) => x.id === prev.id);
			if (!fromList) return null;
			// re-busca o detalhe completo em background
			fetch(`/api/lotes/${prev.id}`)
				.then((r) => (r.ok ? r.json() : null))
				.then((full: Lote | null) => {
					if (full) setSelecionada((cur) => (cur?.id === full.id ? full : cur));
				})
				.catch(() => {});
			return { ...prev, ...fromList };
		});
	}, [carregar]);

	const encerrar = useCallback(
		async (lote: Lote) => {
			if (
				!window.confirm(
					'Encerrar este lote? A sobra de caixas a beneficiar será registrada como perda.',
				)
			)
				return;
			const res = await fetch(`/api/lotes/${lote.id}/encerrar`, {
				method: 'POST',
			});
			if (res.ok) {
				toast.success('Lote encerrado');
				refreshKeepingDetail();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao encerrar lote');
			}
		},
		[refreshKeepingDetail],
	);

	const reabrir = useCallback(
		async (lote: Lote) => {
			if (
				!window.confirm(
					'Reabrir este lote? Estorna a perda registrada no encerramento e libera beneficiamento de novo.',
				)
			)
				return;
			const res = await fetch(`/api/lotes/${lote.id}/reabrir`, {
				method: 'POST',
			});
			if (res.ok) {
				toast.success('Lote reaberto');
				refreshKeepingDetail();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao reabrir lote');
			}
		},
		[refreshKeepingDetail],
	);

	const excluirLote = useCallback(
		async (lote: Lote) => {
			if (
				!window.confirm(
					`Excluir o lote "${loteTitulo(lote)}" definitivamente? Isso remove as sessões de beneficiamento e os movimentos de estoque dele. Não pode ser desfeito.`,
				)
			)
				return;
			const res = await fetch(`/api/lotes/${lote.id}`, { method: 'DELETE' });
			if (res.ok) {
				toast.success('Lote excluído');
				setSelecionada(null);
				carregar();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao excluir lote');
			}
		},
		[carregar],
	);

	// Lançar produção a partir de uma célula (funcionário × tipo) do quadro:
	// acha um lote aberto de qualquer produto desse tipo e abre o beneficiamento.
	const beneficiarComFuncionario = useCallback(
		(tipoKey: string, funcionario: string) => {
			const produtoIds = new Set(
				produtos
					.filter((p) => tipoKeyDe(p.nome, p.categoria) === tipoKey)
					.map((p) => p.id),
			);
			const abertos = lotes
				.filter(
					(l) =>
						produtoIds.has(l.produtoId) &&
						l.status !== 'ENCERRADO' &&
						Number(l.caixasABeneficiar) > 0,
				)
				.sort(
					(a, b) =>
						new Date(a.dataRecebimento).getTime() -
						new Date(b.dataRecebimento).getTime(),
				);
			if (abertos.length === 0) {
				toast.error(`Nenhum lote aberto de "${tipoKey}" para beneficiar.`);
				return;
			}
			setBenefFuncionario(funcionario);
			setBenefLote(abertos[0]);
		},
		[lotes, produtos],
	);

	// após registrar beneficiamento: recarrega lotes/funcionários e atualiza o quadro
	const onBenefSaved = useCallback(() => {
		carregar();
		setProdTick((t) => t + 1);
	}, [carregar]);

	const onBenefSavedDetalhe = useCallback(() => {
		refreshKeepingDetail();
		setProdTick((t) => t + 1);
	}, [refreshKeepingDetail]);

	const kpis = useMemo(() => {
		const abertos = lotes.filter(
			(l) => l.status === 'RECEBIDO' || l.status === 'EM_BENEFICIAMENTO',
		);
		const caixasABeneficiar = lotes
			.filter((l) => l.status !== 'ENCERRADO')
			.reduce((a, l) => a + Math.max(0, Number(l.caixasABeneficiar) || 0), 0);
		const kgBeneficiado = lotes.reduce(
			(a, l) => a + Number(l.kgBeneficiadoTotal),
			0,
		);
		return {
			total: lotes.length,
			abertos: abertos.length,
			caixasABeneficiar,
			kgBeneficiado,
		};
	}, [lotes]);

	const filtrados = useMemo(() => {
		const q = busca.trim().toLowerCase();
		return lotes.filter((l) => {
			if (filtroStatus !== 'TODOS' && l.status !== filtroStatus) return false;
			if (q) {
				const alvo = `${l.codigo ?? ''} ${l.produto?.nome ?? ''} ${
					l.fornecedor?.nome ?? ''
				}`.toLowerCase();
				if (!alvo.includes(q)) return false;
			}
			return true;
		});
	}, [lotes, busca, filtroStatus]);

	if (loading) {
		return <TableSkeleton rows={6} cols={5} />;
	}

	if (selecionada) {
		return (
			<>
				<DetalheLote
					lote={selecionada}
					produtos={produtos}
					onVoltar={() => setSelecionada(null)}
					onBeneficiar={() => setBenefLote(selecionada)}
					onEncerrar={encerrar}
					onReabrir={reabrir}
					onEditar={() => setEditarLote(selecionada)}
					onSessaoAlterada={onBenefSavedDetalhe}
					onExcluir={isAdmin ? excluirLote : undefined}
				/>
				<BeneficiamentoDialog
					lote={benefLote}
					lotesAbertos={lotes}
					funcionarios={funcionarios}
					funcionarioInicial={benefFuncionario}
					produtos={produtos}
					onOpenChange={(o) => {
						if (!o) {
							setBenefLote(null);
							setBenefFuncionario('');
						}
					}}
					onSaved={onBenefSavedDetalhe}
				/>
				<EditarLoteDialog
					lote={editarLote}
					fornecedores={fornecedores}
					onOpenChange={(o) => {
						if (!o) setEditarLote(null);
					}}
					onSaved={onBenefSavedDetalhe}
				/>
			</>
		);
	}

	return (
		<div className="flex flex-1 flex-col gap-5">
			<Tabs
				value={aba}
				onValueChange={(v) => setAba(v as 'lotes' | 'producao')}
				className="flex flex-1 flex-col gap-5"
			>
				<TabsList className="w-fit" data-tutorial="lotes-tabs">
					<TabsTrigger value="lotes" className="gap-1.5">
						<Boxes className="h-4 w-4" /> Lotes
					</TabsTrigger>
					<TabsTrigger value="producao" className="gap-1.5">
						<Factory className="h-4 w-4" /> Produção do Dia
					</TabsTrigger>
				</TabsList>

				<TabsContent value="lotes" className="mt-0 flex flex-1 flex-col gap-5">
					{/* Cabeçalho */}
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 className="text-xl font-bold tracking-tight">
								Lotes & Beneficiamento
							</h2>
							<p className="text-xs text-muted-foreground">
								Recebimento em caixas, beneficiamento parcial em quilos e merma.
							</p>
						</div>
						<Button
							onClick={() => setNovoOpen(true)}
							className="gap-2 bg-emerald-600 hover:bg-emerald-700"
							data-tutorial="lotes-novo"
						>
							<PackagePlus className="h-4 w-4" />
							Novo lote
						</Button>
					</div>

					{/* KPIs */}
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<KpiCard
							icon={Boxes}
							color="emerald"
							label="Total de lotes"
							value={String(kpis.total)}
							hint="lançados"
						/>
						<KpiCard
							icon={Package}
							color="zinc"
							label="Em aberto"
							value={String(kpis.abertos)}
							hint="recebidos / em benef."
						/>
						<KpiCard
							icon={Cog}
							color="sky"
							label="Caixas a beneficiar"
							value={fmt(kpis.caixasABeneficiar)}
							hint="lotes não encerrados"
						/>
						<KpiCard
							icon={Sprout}
							color="lime"
							label="Kg beneficiado"
							value={fmt(kpis.kgBeneficiado, 1)}
							hint="líquido acumulado"
						/>
					</div>

					{/* Filtros */}
					<div className="flex flex-wrap items-center gap-2">
						<div className="relative min-w-[200px] flex-1">
							<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								placeholder="Buscar por produto, código ou fornecedor..."
								value={busca}
								onChange={(e) => setBusca(e.target.value)}
								className="pl-9"
							/>
						</div>
						<Select
							value={filtroStatus}
							onValueChange={(v) => setFiltroStatus(v as 'TODOS' | LoteStatus)}
						>
							<SelectTrigger className="w-[200px]">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="TODOS">Todos os status</SelectItem>
								<SelectItem value="RECEBIDO">Recebido</SelectItem>
								<SelectItem value="EM_BENEFICIAMENTO">
									Em beneficiamento
								</SelectItem>
								<SelectItem value="BENEFICIADO">Beneficiado</SelectItem>
								<SelectItem value="ENCERRADO">Encerrado</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Lista de cards */}
					{filtrados.length === 0 ? (
						<Card>
							<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
								<Boxes className="h-10 w-10 text-muted-foreground/40" />
								<p className="text-sm text-muted-foreground">
									{lotes.length === 0
										? 'Nenhum lote lançado ainda.'
										: 'Nenhum lote encontrado com esses filtros.'}
								</p>
								{lotes.length === 0 && (
									<Button
										variant="outline"
										size="sm"
										className="mt-1 gap-1"
										onClick={() => setNovoOpen(true)}
									>
										<PackagePlus className="h-3.5 w-3.5" /> Lançar primeiro lote
									</Button>
								)}
							</CardContent>
						</Card>
					) : (
						<div className="flex flex-col gap-2.5" data-tutorial="lotes-lista">
							{filtrados.map((l) => (
								<LoteListCard
									key={l.id}
									lote={l}
									onAbrir={() => abrirDetalhe(l)}
									onBeneficiar={() => setBenefLote(l)}
									onEncerrar={encerrar}
								/>
							))}
						</div>
					)}
				</TabsContent>

				<TabsContent value="producao" className="mt-0 flex flex-1 flex-col">
					<ProducaoDoDia
						onLancar={beneficiarComFuncionario}
						refreshSignal={prodTick}
						produtos={produtos}
					/>
				</TabsContent>
			</Tabs>

			<NovoLoteDialog
				open={novoOpen}
				onOpenChange={setNovoOpen}
				produtos={produtos}
				fornecedores={fornecedores}
				onSaved={carregar}
			/>
			<BeneficiamentoDialog
				lote={benefLote}
				lotesAbertos={lotes}
				funcionarios={funcionarios}
				funcionarioInicial={benefFuncionario}
				produtos={produtos}
				onOpenChange={(o) => {
					if (!o) {
						setBenefLote(null);
						setBenefFuncionario('');
					}
				}}
				onSaved={onBenefSaved}
			/>
		</div>
	);
}

/* ---------------- Card de lote na lista ---------------- */
function LoteListCard({
	lote,
	onAbrir,
	onBeneficiar,
	onEncerrar,
}: {
	lote: Lote;
	onAbrir: () => void;
	onBeneficiar: () => void;
	onEncerrar: (l: Lote) => void;
}) {
	const meta = STATUS_META[lote.status];
	const StatusIcon = meta.icon;
	const podeBeneficiar =
		lote.status !== 'ENCERRADO' && Number(lote.caixasABeneficiar) > 0;
	const podeEncerrar = lote.status !== 'ENCERRADO';

	return (
		<Card
			className={`cursor-pointer border-l-4 ${meta.border} p-4 shadow-sm transition-all hover:shadow-md`}
			onClick={onAbrir}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1.5">
					<div className="flex flex-wrap items-center gap-2">
						<h3 className="truncate text-base font-semibold transition-colors hover:text-emerald-600">
							{loteTitulo(lote)}
						</h3>
						<Badge className={`gap-1 border-none ${meta.cls}`}>
							<StatusIcon className="h-3 w-3" />
							{meta.label}
						</Badge>
						<PagamentoBadge lote={lote} />
					</div>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
						{lote.codigo && lote.produto?.nome && (
							<span className="flex items-center gap-1">
								<Package className="h-3.5 w-3.5" /> {lote.produto.nome}
							</span>
						)}
						<span className="flex items-center gap-1">
							<Calendar className="h-3.5 w-3.5" />{' '}
							{fmtDate(lote.dataRecebimento)}
						</span>
						<span className="flex items-center gap-1">
							<Truck className="h-3.5 w-3.5" /> {lote.fornecedor?.nome ?? '—'}
						</span>
						<span className="flex items-center gap-1">
							<Boxes className="h-3.5 w-3.5" /> {fmt(lote.qtdCaixasRecebidas)}{' '}
							cx
						</span>
						<span className="flex items-center gap-1">
							<Scale className="h-3.5 w-3.5" /> {fmt(lote.kgBrutoEstimado, 1)}{' '}
							kg bruto
						</span>
					</div>
				</div>
				<div className="flex shrink-0 flex-col items-end gap-2">
					<div className="text-right">
						<p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
							{fmt(lote.kgBeneficiadoTotal, 1)} kg
						</p>
						<p className="text-[10px] text-muted-foreground">
							beneficiado · {fmt(lote.caixasABeneficiar)} cx a benef.
						</p>
					</div>
					<div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
						<PagarRocaButton lote={lote} />
						{lote.status !== 'ENCERRADO' && (
							<Button
								size="sm"
								variant="outline"
								className="gap-1"
								disabled={!podeBeneficiar}
								onClick={onBeneficiar}
								data-tutorial="lotes-beneficiar"
							>
								<Scissors className="h-3.5 w-3.5" /> Beneficiar
							</Button>
						)}
						{podeEncerrar && (
							<Button
								size="sm"
								variant="ghost"
								className="gap-1 text-muted-foreground hover:text-rose-600"
								onClick={() => onEncerrar(lote)}
							>
								<XCircle className="h-3.5 w-3.5" /> Encerrar
							</Button>
						)}
					</div>
				</div>
			</div>
		</Card>
	);
}

/* ---------------- KPI Card ---------------- */
const COLOR_MAP: Record<string, string> = {
	emerald:
		'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
	sky: 'bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
	lime: 'bg-lime-100 text-lime-600 dark:bg-lime-900/40 dark:text-lime-300',
	zinc: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
};

function KpiCard({
	icon: Icon,
	color,
	label,
	value,
	hint,
}: {
	icon: typeof Boxes;
	color: string;
	label: string;
	value: string;
	hint?: string;
}) {
	return (
		<Card>
			<CardContent className="flex items-center gap-3 p-4">
				<div className={`rounded-xl p-2.5 ${COLOR_MAP[color]}`}>
					<Icon className="h-5 w-5" />
				</div>
				<div className="min-w-0">
					<p className="truncate text-xs text-muted-foreground">{label}</p>
					<p className="text-xl font-bold leading-tight">{value}</p>
					{hint && (
						<p className="truncate text-[11px] text-muted-foreground">{hint}</p>
					)}
				</div>
			</CardContent>
		</Card>
	);
}

/* ---------------- Detalhe do lote ---------------- */
function DetalheLote({
	lote,
	produtos,
	onVoltar,
	onBeneficiar,
	onEncerrar,
	onReabrir,
	onEditar,
	onSessaoAlterada,
	onExcluir,
}: {
	lote: Lote;
	produtos: ProdutoAgro[];
	onVoltar: () => void;
	onBeneficiar: () => void;
	onEncerrar: (l: Lote) => void;
	onReabrir: (l: Lote) => void;
	onEditar: () => void;
	onSessaoAlterada: () => void;
	onExcluir?: (l: Lote) => void;
}) {
	const meta = STATUS_META[lote.status];
	const unVenda = lote.produto?.unidadeVenda ?? 'kg';
	const unCompra = lote.produto?.unidadeCompra ?? 'cx';
	const beneficiamentos = lote.beneficiamentos ?? [];
	const podeBeneficiar =
		lote.status !== 'ENCERRADO' && Number(lote.caixasABeneficiar) > 0;
	const podeEncerrar = lote.status !== 'ENCERRADO';

	const [editandoSessao, setEditandoSessao] = useState<Beneficiamento | null>(
		null,
	);

	const excluirSessao = useCallback(
		async (b: Beneficiamento) => {
			if (
				!window.confirm(
					`Excluir esta sessão de beneficiamento (${fmt(
						b.caixasProcessadas,
					)} cx · ${fmt(b.kgLiquidoGerado, 1)} kg)? As caixas voltam para "a beneficiar" e o kg sai do estoque disponível.`,
				)
			)
				return;
			const res = await fetch(`/api/beneficiamentos/${b.id}`, {
				method: 'DELETE',
			});
			if (res.ok) {
				toast.success('Sessão excluída');
				onSessaoAlterada();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao excluir sessão');
			}
		},
		[onSessaoAlterada],
	);

	return (
		<div className="flex flex-1 flex-col gap-5">
			{/* Cabeçalho */}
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
								{loteTitulo(lote)}
							</h2>
							<Badge className={`gap-1.5 border-none ${meta.cls}`}>
								<span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
								{meta.label}
							</Badge>
							<PagamentoBadge lote={lote} />
						</div>
						<p className="flex items-center gap-1 text-xs text-muted-foreground">
							<Hash className="h-3 w-3" /> {lote.id.slice(0, 8).toUpperCase()} ·{' '}
							{fmtDate(lote.dataRecebimento)}
						</p>
					</div>
				</div>
				<div className="flex gap-2">
					<PagarRocaButton lote={lote} size="default" />
					<Button variant="outline" className="gap-2" onClick={onEditar}>
						<Pencil className="h-4 w-4" /> Editar
					</Button>
					{lote.status !== 'ENCERRADO' && (
						<Button
							className="gap-2 bg-emerald-600 hover:bg-emerald-700"
							disabled={!podeBeneficiar}
							onClick={onBeneficiar}
						>
							<Scissors className="h-4 w-4" /> Beneficiar
						</Button>
					)}
					{podeEncerrar && (
						<Button
							variant="outline"
							className="gap-2 text-rose-600 hover:text-rose-700"
							onClick={() => onEncerrar(lote)}
						>
							<XCircle className="h-4 w-4" /> Encerrar
						</Button>
					)}
					{lote.status === 'ENCERRADO' && (
						<Button
							variant="outline"
							className="gap-2"
							onClick={() => onReabrir(lote)}
						>
							<RotateCcw className="h-4 w-4" /> Reabrir
						</Button>
					)}
					{onExcluir && (
						<Button
							size="icon"
							variant="outline"
							className="shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950"
							title="Excluir lote (admin)"
							onClick={() => onExcluir(lote)}
						>
							<Trash2 className="h-4 w-4" />
						</Button>
					)}
				</div>
			</div>

			{/* Infos */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				<InfoCard
					icon={Package}
					label="Produto"
					value={lote.produto?.nome ?? '—'}
				/>
				<InfoCard
					icon={Truck}
					label="Fornecedor"
					value={lote.fornecedor?.nome ?? '—'}
				/>
				<InfoCard
					icon={Calendar}
					label="Data de recebimento"
					value={fmtDateTime(lote.dataRecebimento)}
				/>
				<InfoCard
					icon={Boxes}
					label="Caixas recebidas"
					value={`${fmt(lote.qtdCaixasRecebidas)} ${unCompra}`}
				/>
				{lote.precoCaixa != null && Number(lote.precoCaixa) > 0 && (
					<InfoCard
						icon={DollarSign}
						label="Valor da compra"
						value={formatCurrency(
							Number(lote.precoCaixa) * Number(lote.qtdCaixasRecebidas),
						)}
					/>
				)}
				<InfoCard
					icon={Scale}
					label="Fator de conversão"
					value={`${fmt(lote.fatorConversao, 2)} kg/cx`}
				/>
				<InfoCard
					icon={Scale}
					label="Kg bruto estimado"
					value={`${fmt(lote.kgBrutoEstimado, 1)} kg`}
				/>
				<InfoCard
					icon={Sprout}
					label="Kg beneficiado"
					value={`${fmt(lote.kgBeneficiadoTotal, 1)} ${unVenda}`}
				/>
				<InfoCard
					icon={TrendingDown}
					label="Merma acumulada"
					value={`${fmt(lote.kgMermaTotal, 1)} kg`}
				/>
				<InfoCard
					icon={Cog}
					label="Caixas beneficiadas"
					value={`${fmt(lote.caixasBeneficiadas)} ${unCompra}`}
				/>
				<InfoCard
					icon={Factory}
					label="Caixas a beneficiar"
					value={`${fmt(lote.caixasABeneficiar)} ${unCompra}`}
				/>
			</div>

			{/* Sessões de beneficiamento */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<Scissors className="h-4 w-4 text-muted-foreground" />
						Sessões de beneficiamento
					</CardTitle>
					<CardDescription className="text-xs">
						{beneficiamentos.length} sessão(ões) ·{' '}
						{fmt(lote.caixasBeneficiadas)} {unCompra} processadas
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{beneficiamentos.length === 0 ? (
						<p className="px-4 py-10 text-center text-sm text-muted-foreground">
							Nenhuma sessão de beneficiamento registrada ainda.
						</p>
					) : (
						<>
							<Table>
								<TableHeader>
									<TableRow className="hover:bg-transparent">
										<TableHead>Data</TableHead>
										<TableHead>Bandejas (saída)</TableHead>
										<TableHead className="text-right">
											Caixas processadas
										</TableHead>
										<TableHead className="text-right">Kg líquido</TableHead>
										<TableHead className="text-right">Merma (kg)</TableHead>
										{lote.status !== 'ENCERRADO' && (
											<TableHead className="text-right">Ações</TableHead>
										)}
									</TableRow>
								</TableHeader>
								<TableBody>
									{beneficiamentos.map((b) => (
										<TableRow key={b.id}>
											<TableCell className="font-medium">
												{fmtDateTime(b.data)}
												{b.funcionarioNome ? (
													<div className="text-xs text-muted-foreground">
														{b.funcionarioNome}
													</div>
												) : null}
											</TableCell>
											<TableCell className="text-sm">
												{b.itens && b.itens.length > 0 ? (
													<div className="flex flex-col gap-0.5">
														{b.itens.map((it) => (
															<span key={it.id}>
																{fmt(it.quantidadeBandejas)} {it.tipo ?? '—'}
																{it.pesoBandejaG
																	? ` ${fmt(it.pesoBandejaG)}g`
																	: ''}
															</span>
														))}
													</div>
												) : (
													<span className="text-muted-foreground">—</span>
												)}
											</TableCell>
											<TableCell className="text-right">
												{fmt(b.caixasProcessadas)} {unCompra}
											</TableCell>
											<TableCell className="text-right font-medium">
												{fmt(b.kgLiquidoGerado, 1)} {unVenda}
											</TableCell>
											<TableCell className="text-right text-rose-600 dark:text-rose-400">
												{fmt(b.kgMerma, 1)}
											</TableCell>
											{lote.status !== 'ENCERRADO' && (
												<TableCell className="text-right">
													<div className="flex justify-end gap-1">
														<Button
															size="icon"
															variant="ghost"
															className="h-7 w-7 text-muted-foreground hover:text-foreground"
															onClick={() => setEditandoSessao(b)}
														>
															<Pencil className="h-3.5 w-3.5" />
														</Button>
														<Button
															size="icon"
															variant="ghost"
															className="h-7 w-7 text-muted-foreground hover:text-rose-600"
															onClick={() => excluirSessao(b)}
														>
															<Trash2 className="h-3.5 w-3.5" />
														</Button>
													</div>
												</TableCell>
											)}
										</TableRow>
									))}
								</TableBody>
							</Table>
							<Separator />
							<div className="flex items-center justify-between px-4 py-3">
								<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
									<Sprout className="h-4 w-4" />
									Total beneficiado
								</span>
								<span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
									{fmt(lote.kgBeneficiadoTotal, 1)} {unVenda}
								</span>
							</div>
						</>
					)}
				</CardContent>
			</Card>

			{/* Observações */}
			{lote.observacoes && (
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Observações</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="whitespace-pre-wrap text-sm text-muted-foreground">
							{lote.observacoes}
						</p>
					</CardContent>
				</Card>
			)}

			<EditarSessaoDialog
				sessao={editandoSessao}
				lote={lote}
				produtos={produtos}
				onOpenChange={(o) => {
					if (!o) setEditandoSessao(null);
				}}
				onSaved={() => {
					setEditandoSessao(null);
					onSessaoAlterada();
				}}
			/>
		</div>
	);
}

function InfoCard({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof Package;
	label: string;
	value: string;
}) {
	return (
		<Card>
			<CardContent className="flex items-start gap-3 p-4">
				<div className="rounded-lg bg-muted p-2 text-muted-foreground">
					<Icon className="h-4 w-4" />
				</div>
				<div className="min-w-0">
					<p className="text-xs text-muted-foreground">{label}</p>
					<p className="truncate text-sm font-medium">{value}</p>
				</div>
			</CardContent>
		</Card>
	);
}

/* ---------------- Novo lote (dialog) ---------------- */
function NovoLoteDialog({
	open,
	onOpenChange,
	produtos,
	fornecedores,
	onSaved,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	produtos: ProdutoAgro[];
	fornecedores: Fornecedor[];
	onSaved: () => void;
}) {
	const [produtoId, setProdutoId] = useState('');
	const [fornecedorId, setFornecedorId] = useState('');
	const [caixas, setCaixas] = useState('');
	const [preco, setPreco] = useState('');
	const [fator, setFator] = useState('');
	const [codigo, setCodigo] = useState('');
	const [dataRecebimento, setDataRecebimento] = useState(() =>
		new Date().toISOString().slice(0, 10),
	);
	const [saving, setSaving] = useState(false);

	const produto = produtos.find((p) => p.id === produtoId);
	const fatorEfetivo =
		fator !== '' ? Number(fator) : Number(produto?.fatorConversao ?? 0);
	const kgEstimado = (Number(caixas) || 0) * fatorEfetivo;
	const valorCompra = (Number(caixas) || 0) * (Number(preco) || 0);

	const reset = () => {
		setProdutoId('');
		setFornecedorId('');
		setCaixas('');
		setPreco('');
		setFator('');
		setCodigo('');
		setDataRecebimento(new Date().toISOString().slice(0, 10));
	};

	const salvar = async () => {
		if (!produtoId || !caixas) {
			toast.error('Selecione o produto e informe as caixas');
			return;
		}
		if (!dataRecebimento) {
			toast.error('Informe a data de recebimento');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch('/api/lotes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					produtoId,
					fornecedorId: fornecedorId || null,
					codigo: codigo || null,
					qtdCaixasRecebidas: Number(caixas),
					...(preco !== '' ? { precoCaixa: Number(preco) } : {}),
					dataRecebimento: new Date(
						`${dataRecebimento}T12:00:00`,
					).toISOString(),
					...(fator !== '' ? { fatorConversao: Number(fator) } : {}),
				}),
			});
			if (res.ok) {
				toast.success('Lote lançado');
				reset();
				onOpenChange(false);
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao lançar lote');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<PackagePlus className="h-5 w-5 text-emerald-600" />
						Novo lote (recebimento)
					</DialogTitle>
					<DialogDescription>
						Entrada em caixas. O bruto estimado é caixas × fator de conversão.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Produto</Label>
						<Select value={produtoId} onValueChange={setProdutoId}>
							<SelectTrigger>
								<SelectValue placeholder="Selecione o produto" />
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
						<Label>Fornecedor (opcional)</Label>
						<Select value={fornecedorId} onValueChange={setFornecedorId}>
							<SelectTrigger>
								<SelectValue placeholder="Selecione o fornecedor" />
							</SelectTrigger>
							<SelectContent>
								{fornecedores.map((f) => (
									<SelectItem key={f.id} value={f.id}>
										{f.nome}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Caixas recebidas</Label>
							<Input
								type="number"
								min={0}
								value={caixas}
								onChange={(e) => setCaixas(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>
								Fator (kg/caixa)
								{produto ? ` — padrão ${fmt(produto.fatorConversao, 2)}` : ''}
							</Label>
							<Input
								type="number"
								min={0}
								placeholder={produto ? String(produto.fatorConversao) : '0'}
								value={fator}
								onChange={(e) => setFator(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Preço por caixa (R$) — opcional</Label>
							<Input
								type="number"
								min={0}
								step="0.01"
								placeholder="ex.: 80,00"
								value={preco}
								onChange={(e) => setPreco(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>Data de recebimento</Label>
							<Input
								type="date"
								value={dataRecebimento}
								onChange={(e) => setDataRecebimento(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Código / etiqueta (opcional)</Label>
						<Input value={codigo} onChange={(e) => setCodigo(e.target.value)} />
					</div>
					<p className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
						<span>
							Bruto estimado:{' '}
							<span className="font-semibold text-foreground">
								{fmt(kgEstimado, 1)} kg
							</span>
						</span>
						{valorCompra > 0 && (
							<span>
								Valor da compra:{' '}
								<span className="font-semibold text-foreground">
									{formatCurrency(valorCompra)}
								</span>
							</span>
						)}
					</p>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Lançar lote'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/* ---------------- Editar lote (dialog) ---------------- */
function EditarLoteDialog({
	lote,
	fornecedores,
	onOpenChange,
	onSaved,
}: {
	lote: Lote | null;
	fornecedores: Fornecedor[];
	onOpenChange: (o: boolean) => void;
	onSaved: () => void;
}) {
	const [fornecedorId, setFornecedorId] = useState('');
	const [codigo, setCodigo] = useState('');
	const [data, setData] = useState('');
	const [caixas, setCaixas] = useState('');
	const [preco, setPreco] = useState('');
	const [fator, setFator] = useState('');
	const [observacoes, setObservacoes] = useState('');
	const [saving, setSaving] = useState(false);

	// sincroniza os campos sempre que um lote diferente é aberto para edição
	useEffect(() => {
		if (!lote) return;
		setFornecedorId(lote.fornecedorId ?? '');
		setCodigo(lote.codigo ?? '');
		setData(new Date(lote.dataRecebimento).toISOString().slice(0, 10));
		setCaixas(String(lote.qtdCaixasRecebidas));
		setPreco(lote.precoCaixa != null ? String(lote.precoCaixa) : '');
		setFator(String(lote.fatorConversao));
		setObservacoes(lote.observacoes ?? '');
	}, [lote]);

	const kgEstimado = (Number(caixas) || 0) * (Number(fator) || 0);
	const valorCompra = (Number(caixas) || 0) * (Number(preco) || 0);
	const mudouCaixas =
		!!lote && (Number(caixas) || 0) !== Number(lote.qtdCaixasRecebidas);

	const salvar = async () => {
		if (!lote) return;
		const qtd = Number(caixas);
		const fatorNum = Number(fator);
		if (!qtd || qtd <= 0) {
			toast.error('Informe a quantidade de caixas');
			return;
		}
		if (!data) {
			toast.error('Informe a data de recebimento');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch(`/api/lotes/${lote.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					fornecedorId: fornecedorId || null,
					codigo: codigo || null,
					dataRecebimento: new Date(`${data}T12:00:00`).toISOString(),
					qtdCaixasRecebidas: qtd,
					precoCaixa: preco !== '' ? Number(preco) : null,
					fatorConversao: fatorNum,
					observacoes: observacoes || null,
				}),
			});
			if (res.ok) {
				toast.success('Lote atualizado');
				onOpenChange(false);
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao atualizar lote');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={!!lote} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Pencil className="h-5 w-5 text-emerald-600" />
						Editar lote
					</DialogTitle>
					<DialogDescription>
						{lote?.produto?.nome} — o produto do lote não pode ser trocado.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Fornecedor (opcional)</Label>
						<Select value={fornecedorId} onValueChange={setFornecedorId}>
							<SelectTrigger>
								<SelectValue placeholder="Selecione o fornecedor" />
							</SelectTrigger>
							<SelectContent>
								{fornecedores.map((f) => (
									<SelectItem key={f.id} value={f.id}>
										{f.nome}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Data de recebimento</Label>
							<Input
								type="date"
								value={data}
								onChange={(e) => setData(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>Código / etiqueta (opcional)</Label>
							<Input
								value={codigo}
								onChange={(e) => setCodigo(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Caixas recebidas</Label>
							<Input
								type="number"
								min={0}
								value={caixas}
								onChange={(e) => setCaixas(e.target.value)}
							/>
							{lote && Number(lote.caixasBeneficiadas) > 0 && (
								<p className="text-[11px] text-muted-foreground">
									Não pode ser menor que {fmt(lote.caixasBeneficiadas)} (já
									beneficiadas)
								</p>
							)}
						</div>
						<div className="grid gap-1.5">
							<Label>Fator (kg/caixa)</Label>
							<Input
								type="number"
								min={0}
								value={fator}
								onChange={(e) => setFator(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Preço por caixa (R$) — opcional</Label>
						<Input
							type="number"
							min={0}
							step="0.01"
							placeholder="ex.: 80,00"
							value={preco}
							onChange={(e) => setPreco(e.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label>Observações (opcional)</Label>
						<Textarea
							value={observacoes}
							onChange={(e) => setObservacoes(e.target.value)}
							rows={3}
						/>
					</div>
					<p className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
						<span>
							Bruto estimado:{' '}
							<span className="font-semibold text-foreground">
								{fmt(kgEstimado, 1)} kg
							</span>
							{mudouCaixas && <> · ajusta o estoque bruto do produto</>}
						</span>
						{valorCompra > 0 && (
							<span>
								Valor da compra:{' '}
								<span className="font-semibold text-foreground">
									{formatCurrency(valorCompra)}
								</span>
							</span>
						)}
					</p>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/* ---------------- Editar sessão de beneficiamento (dialog) ---------------- */
function EditarSessaoDialog({
	sessao,
	lote,
	produtos = [],
	onOpenChange,
	onSaved,
}: {
	sessao: Beneficiamento | null;
	lote: Lote;
	produtos?: ProdutoAgro[];
	onOpenChange: (o: boolean) => void;
	onSaved: () => void;
}) {
	const [caixas, setCaixas] = useState('');
	const [kgLiquido, setKgLiquido] = useState('');
	const [merma, setMerma] = useState('');
	const [funcionario, setFuncionario] = useState('');
	const [linhas, setLinhas] = useState<LinhaBandeja[]>([]);
	const [saving, setSaving] = useState(false);

	const novaLinha = useCallback(
		(): LinhaBandeja => ({
			key:
				typeof crypto !== 'undefined' && crypto.randomUUID
					? crypto.randomUUID()
					: `${Date.now()}-${Math.random()}`,
			tipo: '',
			peso: '0.5',
			qtd: '',
			// sem produto padrão de propósito: o produto do lote é a matéria-prima
			// crua, não o produto beneficiado — escolher errado aqui gruda o
			// estoque beneficiado no produto errado (já aconteceu de verdade)
			produtoId: '',
		}),
		[],
	);

	// reset ao (re)abrir com uma sessão diferente — prefila as linhas com os
	// itens já lançados (mesma UI da criação), ou uma linha em branco se a
	// sessão for legacy (sem itens). "peso" na UI é em kg — o banco guarda em
	// gramas (pesoBandejaG), por isso a conversão ao ler.
	useEffect(() => {
		if (!sessao) return;
		setCaixas(String(sessao.caixasProcessadas));
		setKgLiquido(String(sessao.kgLiquidoGerado));
		setMerma(String(sessao.kgMerma));
		setFuncionario(sessao.funcionarioNome ?? '');
		const itensSessao = sessao.itens ?? [];
		setLinhas(
			itensSessao.length > 0
				? itensSessao.map((it) => ({
						key:
							typeof crypto !== 'undefined' && crypto.randomUUID
								? crypto.randomUUID()
								: `${Date.now()}-${Math.random()}`,
						tipo: it.tipo ?? '',
						peso:
							it.pesoBandejaG != null
								? String(Number(it.pesoBandejaG) / 1000)
								: '',
						qtd: String(it.quantidadeBandejas),
						produtoId: it.produtoId ?? lote.produtoId,
					}))
				: [{ ...novaLinha() }],
		);
	}, [sessao, lote.produtoId, novaLinha]);

	const updateLinha = (key: string, patch: Partial<LinhaBandeja>) =>
		setLinhas((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
	const addLinha = () => setLinhas((ls) => [...ls, novaLinha()]);
	const rmLinha = (key: string) =>
		setLinhas((ls) => (ls.length === 1 ? ls : ls.filter((l) => l.key !== key)));

	// "peso" já está em kg na UI — o kg da linha é só qtd × peso
	const kgLinha = (l: LinhaBandeja) =>
		l.qtd && l.peso ? Number(l.qtd) * Number(l.peso) : 0;
	const totalBandejasKg = linhas.reduce((s, l) => s + kgLinha(l), 0);
	const totalBandejasQtd = linhas.reduce(
		(s, l) => s + (l.qtd ? Number(l.qtd) : 0),
		0,
	);
	const temBandejas = linhas.some((l) => Number(l.qtd) > 0);
	// a saída de bandeja não pode virar o próprio produto cru do lote
	const produtosSaida = produtos.filter((p) => p.id !== lote.produtoId);

	const unCompra = lote.produto?.unidadeCompra ?? 'cx';
	const saldoMaximo =
		sessao != null
			? Number(lote.caixasABeneficiar) + Number(sessao.caixasProcessadas)
			: 0;

	const pesadoNum = kgLiquido !== '' ? Number(kgLiquido) : 0;
	const diffKg = Math.abs(pesadoNum - totalBandejasKg);

	// conservação de massa: o kg de saída não pode passar do bruto estimado
	// pras caixas informadas — se passar, quase sempre é peso digitado errado
	const kgSaidaEfetiva = temBandejas ? totalBandejasKg : pesadoNum;
	const kgBrutoConsumido = (Number(caixas) || 0) * Number(lote.fatorConversao);
	const rendimentoInvalido =
		kgBrutoConsumido > 0 && kgSaidaEfetiva > kgBrutoConsumido * 1.05;

	const salvar = async () => {
		if (!sessao) return;
		if (!caixas || Number(caixas) <= 0) {
			toast.error('Informe as caixas processadas');
			return;
		}
		if (linhas.some((l) => Number(l.qtd) > 0 && !l.produtoId)) {
			toast.error(
				'Escolha o produto de saída em toda linha com bandejas (não deixe em branco)',
			);
			return;
		}

		const itens = linhas
			.filter((l) => Number(l.qtd) > 0)
			.map((l) => ({
				tipo: l.tipo.trim() || undefined,
				// peso na UI é kg — o banco guarda em gramas (pesoBandejaG)
				pesoBandejaG: l.peso ? Number(l.peso) * 1000 : undefined,
				quantidadeBandejas: Number(l.qtd),
				produtoId: l.produtoId || undefined,
				kgLiquido: kgLinha(l),
			}));

		if (itens.length === 0 && kgLiquido === '') {
			toast.error('Informe o kg líquido ou ao menos uma linha de bandeja');
			return;
		}

		if (rendimentoInvalido) {
			const ok = window.confirm(
				`A conversão não bate: ${fmt(kgSaidaEfetiva, 1)} kg de saída é mais do que o bruto estimado para essas caixas (${fmt(kgBrutoConsumido, 1)} kg). Confira o peso das linhas antes de continuar.\n\nTem certeza que quer salvar assim mesmo?`,
			);
			if (!ok) return;
		}

		setSaving(true);
		try {
			const body: Record<string, unknown> = {
				caixasProcessadas: Number(caixas),
				funcionarioNome: funcionario.trim() || null,
				// sempre envia (mesmo vazio) — permite limpar todas as linhas
				itens,
			};
			if (kgLiquido !== '') body.kgLiquidoGerado = Number(kgLiquido);
			if (merma !== '') body.kgMerma = Number(merma);
			if (rendimentoInvalido) body.confirmarRendimentoAtipico = true;

			const res = await fetch(`/api/beneficiamentos/${sessao.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body),
			});
			if (res.ok) {
				toast.success('Sessão atualizada');
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao atualizar sessão');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={!!sessao} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 p-0">
				<DialogHeader className="border-b p-6 pb-4">
					<DialogTitle className="flex items-center gap-2">
						<Pencil className="h-5 w-5 text-emerald-600" />
						Editar sessão de beneficiamento
					</DialogTitle>
					<DialogDescription>
						Corrige caixas, linhas de bandeja e merma lançados por engano —
						ajusta o estoque automaticamente pela diferença.
					</DialogDescription>
				</DialogHeader>

				<div className="grid flex-1 gap-4 overflow-y-auto p-6">
					<section className="grid gap-3 rounded-lg border p-3">
						<div className="flex items-center gap-2 text-sm font-medium">
							<Factory className="h-4 w-4 text-sky-600" />
							Produção (entrada)
						</div>
						<div className="grid gap-1.5">
							<Label>Funcionário</Label>
							<Input
								value={funcionario}
								onChange={(e) => setFuncionario(e.target.value)}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="grid gap-1.5">
								<Label>Caixas processadas</Label>
								<Input
									type="number"
									min={0}
									value={caixas}
									onChange={(e) => setCaixas(e.target.value)}
								/>
								<p className="text-[11px] text-muted-foreground">
									Máx. {fmt(saldoMaximo)} {unCompra}
								</p>
							</div>
							<div className="grid gap-1.5">
								<Label>
									Kg líquido (pesado)
									{temBandejas ? ' — conferência' : ''}
								</Label>
								<Input
									type="number"
									min={0}
									value={kgLiquido}
									onChange={(e) => setKgLiquido(e.target.value)}
								/>
							</div>
						</div>
						<div className="grid gap-1.5">
							<Label>Merma (kg) — opcional</Label>
							<Input
								type="number"
								min={0}
								placeholder="Em branco = calculada pelo rendimento"
								value={merma}
								onChange={(e) => setMerma(e.target.value)}
							/>
						</div>
					</section>

					{/* Beneficiamento (saída em bandejas) */}
					<section className="grid gap-2 rounded-lg border p-3">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2 text-sm font-medium">
								<Scissors className="h-4 w-4 text-emerald-600" />
								Beneficiamento (saída em bandejas)
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={addLinha}
							>
								<Plus className="h-3.5 w-3.5" /> Linha
							</Button>
						</div>
						<p className="text-xs text-muted-foreground">
							Registre o que saiu: tipo, peso da bandeja e quantidade. Cada
							linha gera estoque beneficiado no produto escolhido.
						</p>

						<div className="grid gap-2">
							{linhas.map((l) => {
								const kg = kgLinha(l);
								return (
									<div
										key={l.key}
										className="grid grid-cols-12 items-end gap-2"
									>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Tipo</Label>
											<Input
												list="tipos-bandeja-linhas"
												placeholder="Amarela, B2…"
												value={l.tipo}
												onChange={(e) => {
													const preset = TIPOS_BANDEJA_PRESET.find(
														(t) =>
															t.tipo.toLowerCase() ===
															e.target.value.trim().toLowerCase(),
													);
													updateLinha(l.key, {
														tipo: e.target.value,
														...(preset ? { peso: String(preset.pesoKg) } : {}),
													});
												}}
											/>
										</div>
										<div className="col-span-2 grid gap-1">
											<Label className="text-xs">Peso (kg)</Label>
											<Input
												type="number"
												min={0}
												step="0.001"
												placeholder="0.5"
												value={l.peso}
												onChange={(e) =>
													updateLinha(l.key, {
														peso: e.target.value,
													})
												}
											/>
										</div>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Bandejas</Label>
											<Input
												type="number"
												min={0}
												placeholder="0"
												value={l.qtd}
												onChange={(e) =>
													updateLinha(l.key, {
														qtd: e.target.value,
													})
												}
											/>
										</div>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Produto</Label>
											<Select
												value={l.produtoId}
												onValueChange={(v) =>
													updateLinha(l.key, { produtoId: v })
												}
											>
												<SelectTrigger
													className={
														Number(l.qtd) > 0 && !l.produtoId
															? 'border-rose-400'
															: undefined
													}
												>
													<SelectValue placeholder="Escolha…" />
												</SelectTrigger>
												<SelectContent>
													{produtosSaida.map((p) => (
														<SelectItem key={p.id} value={p.id}>
															{produtoLabel(p)}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
										<div className="col-span-1">
											<Button
												type="button"
												variant="ghost"
												size="icon"
												onClick={() => rmLinha(l.key)}
												disabled={linhas.length === 1}
												title="Remover linha"
											>
												<XCircle className="h-4 w-4 text-muted-foreground" />
											</Button>
										</div>
										{kg > 0 && (
											<p className="col-span-12 -mt-1 text-xs text-muted-foreground">
												= {fmt(kg, 1)} kg
											</p>
										)}
									</div>
								);
							})}
						</div>
						<datalist id="tipos-bandeja-linhas">
							{TIPOS_BANDEJA_PRESET.map((t) => (
								<option key={t.tipo} value={t.tipo} />
							))}
						</datalist>

						{(totalBandejasKg > 0 || totalBandejasQtd > 0) && (
							<div className="flex flex-wrap items-center justify-between gap-2 rounded bg-muted/40 px-3 py-2 text-sm">
								<span className="text-muted-foreground">
									Bandejas: {fmt(totalBandejasQtd)} · {fmt(totalBandejasKg, 1)}{' '}
									kg
								</span>
								{kgLiquido !== '' && diffKg > 0.05 && (
									<span className="text-amber-600 dark:text-amber-500">
										Pesado: {fmt(pesadoNum, 1)} kg (dif. {fmt(diffKg, 1)} kg)
									</span>
								)}
							</div>
						)}

						{rendimentoInvalido && (
							<div className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-400">
								<AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
								<span>
									A conversão não bate: {fmt(kgSaidaEfetiva, 1)} kg de saída é
									mais do que o bruto estimado para {fmt(caixas)} caixas (
									{fmt(kgBrutoConsumido, 1)} kg, fator{' '}
									{fmt(lote.fatorConversao, 2)} kg/cx). Confira o peso das
									linhas — provavelmente algum peso foi digitado em kg em vez de
									gramas.
								</span>
							</div>
						)}
					</section>
				</div>

				<DialogFooter className="border-t p-6 pt-4">
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/* ---------------- Beneficiamento (dialog) ---------------- */
interface LinhaBandeja {
	key: string;
	tipo: string;
	peso: string; // gramas por bandeja (ex.: 400, 500)
	qtd: string; // quantidade de bandejas
	produtoId: string;
}

function BeneficiamentoDialog({
	lote,
	lotesAbertos = [],
	funcionarios = [],
	funcionarioInicial = '',
	produtos = [],
	onOpenChange,
	onSaved,
}: {
	lote: Lote | null;
	/** todos os lotes (pra consumir FIFO across lotes do mesmo produto) */
	lotesAbertos?: Lote[];
	funcionarios?: string[];
	funcionarioInicial?: string;
	produtos?: ProdutoAgro[];
	onOpenChange: (o: boolean) => void;
	onSaved: () => void;
}) {
	const [caixas, setCaixas] = useState('');
	const [kgLiquido, setKgLiquido] = useState('');
	const [merma, setMerma] = useState('');
	const [funcionario, setFuncionario] = useState('');
	const [linhas, setLinhas] = useState<LinhaBandeja[]>([]);
	const [saving, setSaving] = useState(false);

	const novaLinha = useCallback(
		(): LinhaBandeja => ({
			key:
				typeof crypto !== 'undefined' && crypto.randomUUID
					? crypto.randomUUID()
					: `${Date.now()}-${Math.random()}`,
			tipo: '',
			peso: '0.5',
			qtd: '',
			// sem produto padrão de propósito: o produto do lote é a matéria-prima
			// crua, não o produto beneficiado — escolher errado aqui gruda o
			// estoque beneficiado no produto errado (já aconteceu de verdade)
			produtoId: '',
		}),
		[],
	);

	// reset ao (re)abrir com um lote — inclui o funcionário pré-selecionado e uma
	// linha de bandeja já preenchida com o produto do lote (caso mais comum)
	useEffect(() => {
		if (lote) {
			setCaixas('');
			setKgLiquido('');
			setMerma('');
			setFuncionario(funcionarioInicial);
			setLinhas([{ ...novaLinha() }]);
		}
	}, [lote, funcionarioInicial, novaLinha]);

	const updateLinha = (key: string, patch: Partial<LinhaBandeja>) =>
		setLinhas((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
	const addLinha = () => setLinhas((ls) => [...ls, novaLinha()]);
	const rmLinha = (key: string) =>
		setLinhas((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : ls));

	// "peso" já está em kg na UI — o kg da linha é só qtd × peso
	const kgLinha = (l: LinhaBandeja) =>
		l.qtd && l.peso ? Number(l.qtd) * Number(l.peso) : 0;
	const totalBandejasKg = linhas.reduce((s, l) => s + kgLinha(l), 0);
	const totalBandejasQtd = linhas.reduce(
		(s, l) => s + (l.qtd ? Number(l.qtd) : 0),
		0,
	);
	const temBandejas = linhas.some((l) => Number(l.qtd) > 0);
	// a saída de bandeja não pode virar o próprio produto cru do lote
	const produtosSaida = produtos.filter((p) => p.id !== lote?.produtoId);

	const mermaCalc = useMemo(() => (merma !== '' ? Number(merma) : 0), [merma]);

	// FIFO por produto: as caixas de vários lotes/fornecedores se misturam, então
	// consome os lotes abertos do MESMO produto do mais antigo pro mais novo.
	const lotesDoProduto = useMemo(() => {
		if (!lote) return [];
		return lotesAbertos
			.filter(
				(l) =>
					l.produtoId === lote.produtoId &&
					l.status !== 'ENCERRADO' &&
					Number(l.caixasABeneficiar) > 0,
			)
			.sort(
				(a, b) =>
					new Date(a.dataRecebimento).getTime() -
					new Date(b.dataRecebimento).getTime(),
			);
	}, [lotesAbertos, lote]);
	const saldoTotalProduto = lotesDoProduto.reduce(
		(a, l) => a + Number(l.caixasABeneficiar),
		0,
	);
	// espalha as caixas digitadas FIFO pra mostrar de onde vêm
	const consumoFifo = useMemo(() => {
		const total = Number(caixas) || 0;
		const out: { lote: Lote; caixas: number }[] = [];
		let restante = total;
		for (let i = 0; i < lotesDoProduto.length && restante > 0; i++) {
			const l = lotesDoProduto[i];
			const disp = Number(l.caixasABeneficiar);
			const ehUltimo = i === lotesDoProduto.length - 1;
			const c = ehUltimo ? restante : Math.min(restante, disp);
			if (c > 0) {
				out.push({ lote: l, caixas: c });
				restante -= c;
			}
		}
		return out;
	}, [caixas, lotesDoProduto]);

	// conservação de massa: o kg de saída não pode passar do bruto estimado das
	// caixas processadas (fator de cada lote consumido no FIFO) — se passar,
	// quase sempre é peso digitado errado (ex.: kg em vez de gramas numa linha)
	const kgSaidaEfetiva = temBandejas
		? totalBandejasKg
		: kgLiquido !== ''
			? Number(kgLiquido)
			: 0;
	const kgBrutoConsumido = consumoFifo.reduce(
		(a, c) => a + c.caixas * Number(c.lote.fatorConversao),
		0,
	);
	const rendimentoInvalido =
		kgBrutoConsumido > 0 && kgSaidaEfetiva > kgBrutoConsumido * 1.05;

	const salvar = async () => {
		if (!lote) return;

		if (linhas.some((l) => Number(l.qtd) > 0 && !l.produtoId)) {
			toast.error(
				'Escolha o produto de saída em toda linha com bandejas (não deixe em branco)',
			);
			return;
		}

		if (rendimentoInvalido) {
			const ok = window.confirm(
				`A conversão não bate: ${fmt(kgSaidaEfetiva, 1)} kg de saída é mais do que o bruto estimado para essas caixas (${fmt(kgBrutoConsumido, 1)} kg). Confira o peso das linhas antes de continuar.\n\nTem certeza que quer registrar assim mesmo?`,
			);
			if (!ok) return;
		}

		const itens = linhas
			.filter((l) => Number(l.qtd) > 0)
			.map((l) => ({
				tipo: l.tipo.trim() || undefined,
				// peso na UI é kg — o banco guarda em gramas (pesoBandejaG)
				pesoBandejaG: l.peso ? Number(l.peso) * 1000 : undefined,
				quantidadeBandejas: Number(l.qtd),
				produtoId: l.produtoId || undefined,
				kgLiquido: kgLinha(l),
			}));

		if (itens.length === 0) {
			// caminho legacy: exige caixas + kg líquido (pesado)
			if (!caixas || !kgLiquido) {
				toast.error('Informe as caixas processadas e o kg líquido');
				return;
			}
		} else {
			// com bandejas, a entrada (caixas) é obrigatória; o kg pesado vira conferência
			if (!caixas) {
				toast.error('Informe as caixas processadas (entrada)');
				return;
			}
		}

		setSaving(true);
		try {
			// beneficiamento FIFO por produto (novo endpoint) — consome os lotes
			// abertos do produto do mais antigo pro mais novo, atravessando
			// fornecedores sozinho
			const body: Record<string, unknown> = {
				produtoId: lote.produtoId,
				caixasProcessadas: Number(caixas),
			};
			if (kgLiquido !== '') body.kgLiquidoGerado = Number(kgLiquido);
			if (merma !== '') body.kgMerma = Number(merma);
			if (funcionario.trim()) body.funcionarioNome = funcionario.trim();
			if (itens.length > 0) body.itens = itens;
			if (rendimentoInvalido) body.confirmarRendimentoAtipico = true;

			const enviar = () =>
				fetch('/api/beneficiamentos', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(body),
				});

			let res = await enviar();
			// excedente: mais caixas do que o total aberto do produto — confirma
			if (res.status === 409) {
				const e = await res
					.clone()
					.json()
					.catch(() => ({}));
				if (e.caixasABeneficiar !== undefined) {
					const ok = window.confirm(
						`As caixas processadas passam do total a beneficiar deste produto (${fmt(
							e.caixasABeneficiar,
						)} caixas). Registrar assim mesmo?`,
					);
					if (!ok) {
						setSaving(false);
						return;
					}
					body.permitirExcedente = true;
					res = await enviar();
				}
			}

			if (res.ok) {
				toast.success('Beneficiamento registrado');
				onOpenChange(false);
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao registrar beneficiamento');
			}
		} finally {
			setSaving(false);
		}
	};

	const pesadoNum = kgLiquido !== '' ? Number(kgLiquido) : 0;
	const diffKg = Math.abs(pesadoNum - totalBandejasKg);

	return (
		<Dialog open={!!lote} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 p-0">
				<DialogHeader className="border-b p-6 pb-4">
					<DialogTitle className="flex items-center gap-2">
						<Scissors className="h-5 w-5 text-emerald-600" />
						Registrar beneficiamento
					</DialogTitle>
					<DialogDescription>
						{lote?.produto?.nome} — saldo a beneficiar: {fmt(saldoTotalProduto)}{' '}
						caixas
						{lotesDoProduto.length > 1
							? ` (${lotesDoProduto.length} lotes)`
							: ''}
					</DialogDescription>
				</DialogHeader>

				<div className="grid flex-1 gap-4 overflow-y-auto p-6">
					{/* Produção (entrada) */}
					<section className="grid gap-3 rounded-lg border p-3">
						<div className="flex items-center gap-2 text-sm font-medium">
							<Factory className="h-4 w-4 text-sky-600" />
							Produção (entrada)
						</div>
						<div className="grid gap-1.5">
							<Label>Funcionário</Label>
							<Input
								list="funcionarios-benef"
								placeholder="Quem produziu (ex.: Carlos)"
								value={funcionario}
								onChange={(e) => setFuncionario(e.target.value)}
							/>
							<datalist id="funcionarios-benef">
								{funcionarios.map((f) => (
									<option key={f} value={f} />
								))}
							</datalist>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="grid gap-1.5">
								<Label>Caixas processadas</Label>
								<Input
									type="number"
									min={0}
									placeholder="ex.: 60"
									value={caixas}
									onChange={(e) => setCaixas(e.target.value)}
								/>
							</div>
							<div className="grid gap-1.5">
								<Label>
									Kg líquido (pesado)
									{temBandejas ? ' — conferência' : ''}
								</Label>
								<Input
									type="number"
									min={0}
									value={kgLiquido}
									onChange={(e) => setKgLiquido(e.target.value)}
								/>
							</div>
						</div>
						<div className="grid gap-1.5">
							<Label>Merma (kg) — opcional</Label>
							<Input
								type="number"
								min={0}
								placeholder="Em branco = calculada pelo rendimento"
								value={merma}
								onChange={(e) => setMerma(e.target.value)}
							/>
							{merma !== '' && (
								<p className="text-xs text-muted-foreground">
									Merma informada: {fmt(mermaCalc, 1)} kg
								</p>
							)}
						</div>

						{/* de onde vêm as caixas (FIFO across lotes/fornecedores) */}
						{consumoFifo.length > 1 && (
							<div className="rounded-lg bg-sky-50 px-3 py-2 text-xs dark:bg-sky-950/30">
								<p className="mb-1 font-medium text-sky-700 dark:text-sky-300">
									Vai consumir dessas compras (mais antigas primeiro):
								</p>
								<ul className="grid gap-0.5 text-muted-foreground">
									{consumoFifo.map((c) => (
										<li key={c.lote.id} className="flex justify-between">
											<span>
												{c.lote.fornecedor?.nome ?? 'Sem fornecedor'} ·{' '}
												{fmtDate(c.lote.dataRecebimento)}
											</span>
											<span className="font-medium text-foreground">
												{fmt(c.caixas)} cx
											</span>
										</li>
									))}
								</ul>
							</div>
						)}
					</section>

					{/* Beneficiamento (saída em bandejas) */}
					<section className="grid gap-2 rounded-lg border p-3">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2 text-sm font-medium">
								<Scissors className="h-4 w-4 text-emerald-600" />
								Beneficiamento (saída em bandejas)
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={addLinha}
							>
								<Plus className="h-3.5 w-3.5" /> Linha
							</Button>
						</div>
						<p className="text-xs text-muted-foreground">
							Registre o que saiu: tipo, peso da bandeja e quantidade. Cada
							linha gera estoque beneficiado no produto escolhido.
						</p>

						<div className="grid gap-2">
							{linhas.map((l) => {
								const kg = kgLinha(l);
								return (
									<div
										key={l.key}
										className="grid grid-cols-12 items-end gap-2"
									>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Tipo</Label>
											<Input
												list="tipos-bandeja-linhas"
												placeholder="Amarela, B2…"
												value={l.tipo}
												onChange={(e) => {
													const preset = TIPOS_BANDEJA_PRESET.find(
														(t) =>
															t.tipo.toLowerCase() ===
															e.target.value.trim().toLowerCase(),
													);
													updateLinha(l.key, {
														tipo: e.target.value,
														...(preset ? { peso: String(preset.pesoKg) } : {}),
													});
												}}
											/>
										</div>
										<div className="col-span-2 grid gap-1">
											<Label className="text-xs">Peso (kg)</Label>
											<Input
												type="number"
												min={0}
												step="0.001"
												placeholder="0.5"
												value={l.peso}
												onChange={(e) =>
													updateLinha(l.key, {
														peso: e.target.value,
													})
												}
											/>
										</div>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Bandejas</Label>
											<Input
												type="number"
												min={0}
												placeholder="0"
												value={l.qtd}
												onChange={(e) =>
													updateLinha(l.key, {
														qtd: e.target.value,
													})
												}
											/>
										</div>
										<div className="col-span-3 grid gap-1">
											<Label className="text-xs">Produto</Label>
											<Select
												value={l.produtoId}
												onValueChange={(v) =>
													updateLinha(l.key, { produtoId: v })
												}
											>
												<SelectTrigger
													className={
														Number(l.qtd) > 0 && !l.produtoId
															? 'border-rose-400'
															: undefined
													}
												>
													<SelectValue placeholder="Escolha…" />
												</SelectTrigger>
												<SelectContent>
													{produtosSaida.map((p) => (
														<SelectItem key={p.id} value={p.id}>
															{produtoLabel(p)}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
										<div className="col-span-1">
											<Button
												type="button"
												variant="ghost"
												size="icon"
												onClick={() => rmLinha(l.key)}
												disabled={linhas.length === 1}
												title="Remover linha"
											>
												<XCircle className="h-4 w-4 text-muted-foreground" />
											</Button>
										</div>
										{kg > 0 && (
											<p className="col-span-12 -mt-1 text-xs text-muted-foreground">
												= {fmt(kg, 1)} kg
											</p>
										)}
									</div>
								);
							})}
						</div>
						<datalist id="tipos-bandeja-linhas">
							{TIPOS_BANDEJA_PRESET.map((t) => (
								<option key={t.tipo} value={t.tipo} />
							))}
						</datalist>

						{(totalBandejasKg > 0 || totalBandejasQtd > 0) && (
							<div className="flex flex-wrap items-center justify-between gap-2 rounded bg-muted/40 px-3 py-2 text-sm">
								<span className="text-muted-foreground">
									Bandejas: {fmt(totalBandejasQtd)} · {fmt(totalBandejasKg, 1)}{' '}
									kg
								</span>
								{kgLiquido !== '' && diffKg > 0.05 && (
									<span className="text-amber-600 dark:text-amber-500">
										Pesado: {fmt(pesadoNum, 1)} kg (dif. {fmt(diffKg, 1)} kg)
									</span>
								)}
							</div>
						)}

						{rendimentoInvalido && (
							<div className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-400">
								<AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
								<span>
									A conversão não bate: {fmt(kgSaidaEfetiva, 1)} kg de saída é
									mais do que o bruto estimado para {fmt(caixas)} caixas (
									{fmt(kgBrutoConsumido, 1)} kg). Confira o peso das linhas —
									provavelmente algum peso foi digitado em kg em vez de gramas.
								</span>
							</div>
						)}
					</section>
				</div>

				<DialogFooter className="border-t p-6 pt-4">
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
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

/* ---------------- Controle de Produção do Dia (quadro) ---------------- */
interface Tipo {
	key: string;
	nome: string;
}
interface Celula {
	funcionario: string;
	tipoKey: string;
	kg: number;
	caixas: number;
}
interface BandejaResumo {
	tipo: string;
	pesoBandejaG: number | null;
	quantidade: number;
	kg: number;
}
interface ProducaoResp {
	data: string;
	funcionarios: string[];
	funcionariosConhecidos: string[];
	tipos: Tipo[];
	celulas: Celula[];
	totalDiaKg: number;
	totalDiaCaixas: number;
	bandejas?: BandejaResumo[];
	totalBandejas?: number;
}
/** venda mínima (para cruzar pedidos × produção) */
interface VendaLite {
	status: string;
	dataSaida: string;
	itens: { produtoId?: string; qtdKg: string | number }[];
}

const toISODateStr = (d: Date) => {
	const off = d.getTimezoneOffset();
	return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};
/** Formata data-only "YYYY-MM-DD" em pt-BR sem deslocar por fuso */
const fmtDia = (isoDate: string) => {
	const [y, m, d] = (isoDate || '').split('-');
	return d && m && y ? `${d}/${m}/${y}` : isoDate || '—';
};

function ProducaoDoDia({
	onLancar,
	refreshSignal,
	produtos,
}: {
	onLancar: (tipoKey: string, funcionario: string) => void;
	refreshSignal: number;
	produtos: ProdutoAgro[];
}) {
	const [dia, setDia] = useState(() => toISODateStr(new Date()));
	const [novoFunc, setNovoFunc] = useState('');
	const [meta, setMeta] = useState('');

	const queryClient = useQueryClient();

	const producaoQuery = useQuery<ProducaoResp | null>({
		queryKey: ['agro', 'producao', dia],
		queryFn: async () => {
			const res = await fetch(`/api/producao?data=${dia}`);
			return res.ok ? ((await res.json()) as ProducaoResp) : null;
		},
	});
	// vendas compartilhadas com a aba de vendas (mesma query key).
	const vendasQuery = useQuery<VendaLite[]>({
		queryKey: ['agro', 'vendas'],
		queryFn: async () => {
			const res = await fetch('/api/vendas');
			return res.ok ? ((await res.json()) as VendaLite[]) : [];
		},
	});

	const resp = producaoQuery.data ?? null;
	const vendasDia = useMemo(
		() =>
			(vendasQuery.data ?? []).filter(
				(v) =>
					v.status !== 'CANCELADA' &&
					toISODateStr(new Date(v.dataSaida)) === dia,
			),
		[vendasQuery.data, dia],
	);
	const loading = producaoQuery.isLoading;

	// Refresh após lançar produção (refreshSignal) — refetch silencioso.
	const carregar = useCallback(() => {
		queryClient.refetchQueries({ queryKey: ['agro', 'producao'] });
		queryClient.refetchQueries({ queryKey: ['agro', 'vendas'] });
	}, [queryClient]);

	useEffect(() => {
		carregar();
	}, [carregar, refreshSignal]);

	// meta do dia (persistida no banco por data)
	useEffect(() => {
		let vivo = true;
		fetch(`/api/meta-dia?data=${dia}`)
			.then((r) => (r.ok ? r.json() : null))
			.then((d) => {
				if (vivo) setMeta(d?.metaProducaoKg ? String(d.metaProducaoKg) : '');
			})
			.catch(() => {});
		return () => {
			vivo = false;
		};
	}, [dia]);

	const setMetaLocal = (v: string) => setMeta(v);
	const salvarMeta = () => {
		fetch('/api/meta-dia', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ data: dia, metaProducaoKg: Number(meta) || 0 }),
		}).catch(() => {});
	};

	const tipos = resp?.tipos ?? [];
	const celulaMap = useMemo(() => {
		const m = new Map<string, Celula>();
		for (const c of resp?.celulas ?? []) {
			m.set(`${c.funcionario}|||${c.tipoKey}`, c);
		}
		return m;
	}, [resp]);

	const funcionarios = resp?.funcionarios ?? [];

	const totalPorTipo = useMemo(() => {
		const m = new Map<string, number>();
		for (const c of resp?.celulas ?? []) {
			m.set(c.tipoKey, (m.get(c.tipoKey) ?? 0) + c.kg);
		}
		return m;
	}, [resp]);

	const totalPorFunc = useMemo(() => {
		const m = new Map<string, number>();
		for (const c of resp?.celulas ?? []) {
			m.set(c.funcionario, (m.get(c.funcionario) ?? 0) + c.kg);
		}
		return m;
	}, [resp]);

	// #6 — kg necessário por tipo (vem dos pedidos do dia, via qtdKg)
	const necessarioPorTipo = useMemo(() => {
		const tipoDeProduto = new Map(
			produtos.map((p) => [p.id, tipoKeyDe(p.nome, p.categoria)]),
		);
		const m = new Map<string, number>();
		for (const v of vendasDia) {
			for (const it of v.itens) {
				const tk = it.produtoId
					? (tipoDeProduto.get(it.produtoId) ?? '—')
					: '—';
				m.set(tk, (m.get(tk) ?? 0) + Number(it.qtdKg));
			}
		}
		return m;
	}, [vendasDia, produtos]);
	const temPedidos = necessarioPorTipo.size > 0;

	const totalDia = resp?.totalDiaKg ?? 0;
	const metaNum = Number(meta) || 0;
	const progresso = metaNum > 0 ? Math.min(100, (totalDia / metaNum) * 100) : 0;

	const addFuncionario = async () => {
		const nome = novoFunc.trim();
		if (!nome) return;
		setNovoFunc('');
		await fetch('/api/funcionarios', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ nome }),
		}).catch(() => {});
		carregar();
	};

	const removerFuncionario = async (nome: string) => {
		// só remove do quadro se não tiver produção lançada hoje
		if ((totalPorFunc.get(nome) ?? 0) > 0) {
			toast.error('Funcionário com produção no dia não pode ser removido.');
			return;
		}
		const res = await fetch('/api/funcionarios');
		const lista: { id: string; nome: string }[] = res.ok
			? await res.json()
			: [];
		const alvo = lista.find((f) => f.nome === nome);
		if (!alvo) {
			toast.error('Funcionário não está no quadro cadastrado.');
			return;
		}
		await fetch(`/api/funcionarios/${alvo.id}`, { method: 'DELETE' }).catch(
			() => {},
		);
		carregar();
	};

	const imprimir = () =>
		imprimirGrade({
			dia,
			funcionarios,
			tipos,
			celulaMap,
			totalPorTipo,
			totalDia,
			meta: metaNum,
			necessarioPorTipo,
		});

	if (loading) {
		return <TableSkeleton rows={6} cols={5} />;
	}

	return (
		<div className="flex flex-1 flex-col gap-4">
			{/* Cabeçalho */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-bold tracking-tight">
						Controle de Produção do Dia
					</h2>
					<p className="text-xs text-muted-foreground">
						Quanto cada funcionário produziu por tipo. Clique numa célula para
						lançar.
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<div className="relative">
						<Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							type="date"
							value={dia}
							onChange={(e) =>
								setDia(e.target.value || toISODateStr(new Date()))
							}
							className="w-[170px] pl-9"
						/>
					</div>
					<Button
						variant="outline"
						className="gap-2"
						onClick={imprimir}
						data-tutorial="producao-imprimir"
					>
						<Printer className="h-4 w-4" /> Imprimir
					</Button>
				</div>
			</div>

			{/* Meta do dia */}
			<Card data-tutorial="producao-meta">
				<CardContent className="flex flex-wrap items-center gap-4 p-4">
					<div className="flex items-center gap-2">
						<div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
							<Target className="h-5 w-5" />
						</div>
						<div className="grid gap-1">
							<Label className="text-xs text-muted-foreground">
								Meta do dia (kg)
							</Label>
							<Input
								type="number"
								min={0}
								placeholder="0"
								value={meta}
								onChange={(e) => setMetaLocal(e.target.value)}
								onBlur={salvarMeta}
								className="h-8 w-[130px]"
							/>
						</div>
					</div>
					<div className="min-w-[200px] flex-1">
						<div className="mb-1 flex items-center justify-between text-xs">
							<span className="text-muted-foreground">Produção total</span>
							<span className="font-semibold">
								{fmt(totalDia, 1)} kg
								{metaNum > 0 && ` / ${fmt(metaNum, 1)} kg`}
							</span>
						</div>
						<div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								className={`h-full rounded-full transition-all ${
									progresso >= 100 ? 'bg-emerald-500' : 'bg-sky-500'
								}`}
								style={{ width: `${progresso}%` }}
							/>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Adicionar funcionário */}
			<div
				className="flex flex-wrap items-center gap-2"
				data-tutorial="producao-add-funcionario"
			>
				<div className="relative">
					<Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						placeholder="Adicionar funcionário ao quadro"
						value={novoFunc}
						onChange={(e) => setNovoFunc(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && addFuncionario()}
						className="w-[280px] pl-9"
					/>
				</div>
				<Button
					variant="outline"
					size="sm"
					className="gap-1"
					onClick={addFuncionario}
				>
					<Plus className="h-3.5 w-3.5" /> Adicionar
				</Button>
			</div>

			{/* Quadro funcionários × tipos */}
			{tipos.length === 0 ? (
				<Card>
					<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
						<Factory className="h-10 w-10 text-muted-foreground/40" />
						<p className="text-sm text-muted-foreground">
							Cadastre produtos para montar o quadro de produção.
						</p>
					</CardContent>
				</Card>
			) : funcionarios.length === 0 ? (
				<Card>
					<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
						<Users className="h-10 w-10 text-muted-foreground/40" />
						<p className="text-sm text-muted-foreground">
							Adicione um funcionário acima e clique numa célula para lançar a
							produção.
						</p>
					</CardContent>
				</Card>
			) : (
				<Card className="overflow-x-auto p-0" data-tutorial="producao-quadro">
					<Table>
						<TableHeader>
							<TableRow className="hover:bg-transparent">
								<TableHead className="sticky left-0 bg-card">
									Funcionário
								</TableHead>
								{tipos.map((t) => (
									<TableHead key={t.key} className="text-right">
										{t.nome}
									</TableHead>
								))}
								<TableHead className="text-right font-bold">Total</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{funcionarios.map((f) => (
								<TableRow key={f} className="group">
									<TableCell className="sticky left-0 bg-card font-medium">
										<span className="flex items-center justify-between gap-2">
											{f}
											<button
												type="button"
												onClick={() => removerFuncionario(f)}
												title="Remover do quadro"
												className="opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-rose-600"
											>
												<XCircle className="h-3.5 w-3.5" />
											</button>
										</span>
									</TableCell>
									{tipos.map((t) => {
										const cel = celulaMap.get(`${f}|||${t.key}`);
										const kg = cel?.kg ?? 0;
										return (
											<TableCell key={t.key} className="p-0 text-right">
												<button
													type="button"
													onClick={() => onLancar(t.key, f)}
													title={`Lançar produção de ${t.nome} — ${f}`}
													className={`h-full w-full px-4 py-2.5 text-right transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/30 ${
														kg > 0
															? 'font-semibold text-emerald-700 dark:text-emerald-300'
															: 'text-muted-foreground/50'
													}`}
												>
													{kg > 0 ? fmt(kg, 1) : '+'}
												</button>
											</TableCell>
										);
									})}
									<TableCell className="text-right font-bold">
										{fmt(totalPorFunc.get(f) ?? 0, 1)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
						<tfoot>
							<TableRow className="border-t-2 hover:bg-transparent">
								<TableCell className="sticky left-0 bg-card font-bold">
									Produção total
								</TableCell>
								{tipos.map((t) => {
									const prod = totalPorTipo.get(t.key) ?? 0;
									const need = necessarioPorTipo.get(t.key) ?? 0;
									const cobre = need > 0 && prod >= need;
									return (
										<TableCell
											key={t.key}
											className={`text-right font-semibold ${
												cobre ? 'text-emerald-600 dark:text-emerald-400' : ''
											}`}
										>
											{fmt(prod, 1)}
										</TableCell>
									);
								})}
								<TableCell className="text-right font-bold text-emerald-600 dark:text-emerald-400">
									{fmt(totalDia, 1)}
								</TableCell>
							</TableRow>
							{temPedidos && (
								<TableRow className="hover:bg-transparent">
									<TableCell className="sticky left-0 bg-card text-xs text-muted-foreground">
										Necessário (pedidos)
									</TableCell>
									{tipos.map((t) => {
										const need = necessarioPorTipo.get(t.key) ?? 0;
										const prod = totalPorTipo.get(t.key) ?? 0;
										const falta = Math.max(0, need - prod);
										return (
											<TableCell
												key={t.key}
												className="text-right text-xs text-muted-foreground"
											>
												{need > 0 ? (
													<span
														className={
															falta > 0
																? 'text-amber-600 dark:text-amber-400'
																: ''
														}
													>
														{fmt(need, 1)}
														{falta > 0 && ` (faltam ${fmt(falta, 1)})`}
													</span>
												) : (
													'—'
												)}
											</TableCell>
										);
									})}
									<TableCell className="text-right text-xs font-semibold text-muted-foreground">
										{fmt(
											[...necessarioPorTipo.values()].reduce(
												(a, b) => a + b,
												0,
											),
											1,
										)}
									</TableCell>
								</TableRow>
							)}
						</tfoot>
					</Table>
				</Card>
			)}

			{/* Saída do dia em bandejas (o que a cliente conta no barracão) */}
			{(resp?.bandejas?.length ?? 0) > 0 && (
				<Card className="p-0">
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<Scissors className="h-4 w-4 text-emerald-600" />
							Saída em bandejas
						</CardTitle>
						<CardDescription className="text-xs">
							{fmt(resp?.totalBandejas ?? 0)} bandejas registradas hoje
						</CardDescription>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Tipo</TableHead>
									<TableHead className="text-right">Peso</TableHead>
									<TableHead className="text-right">Bandejas</TableHead>
									<TableHead className="text-right">Kg</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{(resp?.bandejas ?? []).map((b) => (
									<TableRow key={`${b.tipo}-${b.pesoBandejaG ?? ''}`}>
										<TableCell className="font-medium">{b.tipo}</TableCell>
										<TableCell className="text-right">
											{b.pesoBandejaG ? `${fmt(b.pesoBandejaG)} g` : '—'}
										</TableCell>
										<TableCell className="text-right">
											{fmt(b.quantidade)}
										</TableCell>
										<TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
											{fmt(b.kg, 1)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}

			<p className="text-[11px] text-muted-foreground">
				Valores em kg líquido produzido (vêm dos beneficiamentos do dia). O
				quadro de funcionários fica salvo; a linha "Necessário" mostra o kg dos
				pedidos do dia por tipo. Clicar numa célula registra a produção.
			</p>
		</div>
	);
}

/* ---------------- Impressão do quadro de produção ---------------- */
function imprimirGrade({
	dia,
	funcionarios,
	tipos,
	celulaMap,
	totalPorTipo,
	totalDia,
	meta,
	necessarioPorTipo,
}: {
	dia: string;
	funcionarios: string[];
	tipos: Tipo[];
	celulaMap: Map<string, Celula>;
	totalPorTipo: Map<string, number>;
	totalDia: number;
	meta: number;
	necessarioPorTipo: Map<string, number>;
}) {
	const esc = (s: string) =>
		s.replace(/[&<>]/g, (c) =>
			c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;',
		);
	const totalFunc = (f: string) =>
		tipos.reduce((a, t) => a + (celulaMap.get(`${f}|||${t.key}`)?.kg ?? 0), 0);

	const cabecalho = `<tr><th>Funcionário</th>${tipos
		.map((t) => `<th>${esc(t.nome)}</th>`)
		.join('')}<th>Total</th></tr>`;
	const linhas = funcionarios
		.map((f) => {
			const cels = tipos
				.map((t) => {
					const kg = celulaMap.get(`${f}|||${t.key}`)?.kg ?? 0;
					return `<td>${kg > 0 ? fmt(kg, 1) : ''}</td>`;
				})
				.join('');
			return `<tr><td class="nome">${esc(f)}</td>${cels}<td class="tot">${fmt(
				totalFunc(f),
				1,
			)}</td></tr>`;
		})
		.join('');
	const rodape = `<tr class="foot"><td class="nome">Produção total</td>${tipos
		.map((t) => `<td>${fmt(totalPorTipo.get(t.key) ?? 0, 1)}</td>`)
		.join('')}<td class="tot">${fmt(totalDia, 1)}</td></tr>`;
	const temNec = [...necessarioPorTipo.values()].some((v) => v > 0);
	const linhaNec = temNec
		? `<tr class="nec"><td class="nome">Necessário (pedidos)</td>${tipos
				.map((t) => {
					const n = necessarioPorTipo.get(t.key) ?? 0;
					return `<td>${n > 0 ? fmt(n, 1) : ''}</td>`;
				})
				.join('')}<td class="tot">${fmt(
				[...necessarioPorTipo.values()].reduce((a, b) => a + b, 0),
				1,
			)}</td></tr>`
		: '';

	const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
	<title>Produção do dia ${esc(fmtDia(dia))}</title>
	<style>
		body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 24px; }
		h1 { text-align: center; font-size: 18px; margin: 0 0 4px; }
		.meta { text-align: center; font-size: 14px; margin-bottom: 14px; }
		table { width: 100%; border-collapse: collapse; }
		th, td { border: 1px solid #999; padding: 6px 8px; text-align: right; font-size: 13px; }
		th:first-child, td.nome { text-align: left; }
		thead th { background: #eef7ee; }
		tr.foot td, td.tot { font-weight: bold; background: #f6f6f6; }
		tr.nec td { font-size: 12px; color: #555; background: #fafafa; }
		@media print { body { margin: 12mm; } }
	</style></head><body>
		<h1>CONTROLE DE PRODUÇÃO — ${esc(fmtDia(dia))}</h1>
		<div class="meta">Meta do dia: ${meta > 0 ? `${fmt(meta, 1)} kg` : '—'} · Produção total: ${fmt(
			totalDia,
			1,
		)} kg</div>
		<table><thead>${cabecalho}</thead><tbody>${linhas}${rodape}${linhaNec}</tbody></table>
	</body></html>`;

	const win = window.open('', '_blank', 'width=1000,height=800');
	if (!win) {
		toast.error('Permita pop-ups para imprimir o quadro');
		return;
	}
	win.document.write(html);
	win.document.close();
	win.focus();
	setTimeout(() => win.print(), 300);
}
