'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
	ArrowLeft,
	BadgeCheck,
	Calendar,
	CalendarRange,
	CheckCircle2,
	CircleDollarSign,
	ClipboardList,
	FileCheck2,
	FileEdit,
	FileText,
	Hash,
	Loader2,
	Package,
	Plus,
	Receipt,
	RefreshCw,
	Search,
	Send,
	Truck,
	User,
	XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/agro/agro-skeletons';
import { NovaFaturaDialog } from '@/components/agro/nova-fatura-dialog';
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
import { formatCurrency } from '@/lib/utils';

/* ---------------- Types ---------------- */
interface Cliente {
	id: string;
	nome: string;
	faturaPorRomaneio?: boolean;
}
interface FaturaItem {
	id: string;
	produtoId: string;
	vendaItemId?: string | null;
	qtdKg: string | number;
	precoUnitario: string | number;
	total: string | number;
	/** Unidade do cliente ("BJ" | "CX" | "kg") — a NF-e sai nela. */
	unidade?: string | null;
	quantidade?: string | number | null;
	pesoBandejaG?: string | number | null;
	precoUnidade?: string | number | null;
	/** kg por unidade (local), p/ recalcular o peso ao editar a quantidade. */
	kgPorUnidade?: number;
	produto?: { nome: string; unidadeVenda: string };
}

/** Item vendido em bandeja/caixa: edita e mostra na unidade do cliente. */
const emUnidade = (i: FaturaItem) =>
	!!i.unidade && i.unidade !== 'kg' && i.quantidade != null;
const rotuloUnidade = (u?: string | null) => (u === 'BJ' ? 'BDJ' : (u ?? 'kg'));
const totalItem = (i: FaturaItem) =>
	emUnidade(i)
		? Number(i.quantidade) * Number(i.precoUnidade ?? 0)
		: Number(i.qtdKg) * Number(i.precoUnitario);
const kgPorUnidadeDe = (i: FaturaItem) => {
	if (Number(i.pesoBandejaG) > 0) return Number(i.pesoBandejaG) / 1000;
	const q = Number(i.quantidade);
	return q > 0 ? Number(i.qtdKg) / q : 0;
};
type FaturaStatus = 'RASCUNHO' | 'EMITIDA' | 'PAGA' | 'CANCELADA';
type VendaStatus =
	| 'RASCUNHO'
	| 'DESPACHADA'
	| 'FATURADA_PARCIAL'
	| 'FATURADA'
	| 'CANCELADA';
interface FaturaVenda {
	id: string;
	dataSaida: string;
	status: VendaStatus;
	valorEstimado: string | number;
}
interface ContaReceber {
	id: string;
	valor: string | number;
	valorPago?: string | number;
	vencimento: string;
	status: 'ABERTA' | 'PARCIAL' | 'PAGA' | 'VENCIDA';
	dataPagamento?: string | null;
}
interface Fatura {
	id: string;
	status: FaturaStatus;
	valorTotal: string | number;
	periodoInicio?: string | null;
	periodoFim?: string | null;
	dataEmissao: string | null;
	vencimento: string | null;
	numeroNfe: string | null;
	chaveNfe?: string | null;
	observacoes?: string | null;
	cliente?: { nome: string };
	itens?: FaturaItem[];
	vendas?: FaturaVenda[];
	contasReceber?: ContaReceber[];
	_count?: { itens: number; vendas: number };
}

/* ---------------- Status meta ---------------- */
const STATUS_META: Record<
	FaturaStatus,
	{
		label: string;
		cls: string;
		dot: string;
		border: string;
		icon: typeof FileText;
	}
> = {
	RASCUNHO: {
		label: 'Rascunho',
		cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
		dot: 'bg-zinc-400',
		border: 'border-l-zinc-400',
		icon: FileText,
	},
	EMITIDA: {
		label: 'Emitida',
		cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
		dot: 'bg-sky-500',
		border: 'border-l-sky-500',
		icon: FileCheck2,
	},
	PAGA: {
		label: 'Paga',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
		dot: 'bg-emerald-500',
		border: 'border-l-emerald-500',
		icon: BadgeCheck,
	},
	CANCELADA: {
		label: 'Cancelada',
		cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
		dot: 'bg-rose-500',
		border: 'border-l-rose-500',
		icon: XCircle,
	},
};

const VENDA_STATUS_META: Record<VendaStatus, { label: string; cls: string }> = {
	RASCUNHO: {
		label: 'Rascunho',
		cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	},
	DESPACHADA: {
		label: 'Despachada',
		cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	},
	FATURADA_PARCIAL: {
		label: 'Faturada parcial',
		cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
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

const CONTA_STATUS_META: Record<
	ContaReceber['status'],
	{ label: string; cls: string }
> = {
	ABERTA: {
		label: 'Aberta',
		cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	},
	PARCIAL: {
		label: 'Parcial',
		cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
	},
	PAGA: {
		label: 'Paga',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	},
	VENCIDA: {
		label: 'Vencida',
		cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
	},
};

// Datas de saída/período representam uma data civil do domínio financeiro.
// Renderizá-las em UTC impede que YYYY-MM-DD volte um dia em fusos UTC-.
const fmtDate = (s?: string | null) =>
	s
		? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(s))
		: '—';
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

/* ============================================================= */
export function AgroFaturas() {
	const queryClient = useQueryClient();

	const faturasQuery = useQuery<Fatura[]>({
		queryKey: ['agro', 'faturas'],
		queryFn: async () => {
			const res = await fetch('/api/faturas');
			return res.ok ? ((await res.json()) as Fatura[]) : [];
		},
	});
	const clientesQuery = useQuery<Cliente[]>({
		queryKey: ['agro', 'clientes'],
		queryFn: async () => {
			const res = await fetch('/api/clientes');
			return res.ok ? ((await res.json()) as Cliente[]) : [];
		},
	});

	const faturas = faturasQuery.data ?? [];
	const clientes = clientesQuery.data ?? [];
	const loading = faturasQuery.isLoading;

	const [novoOpen, setNovoOpen] = useState(false);
	const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
	const [busca, setBusca] = useState('');
	const [filtroStatus, setFiltroStatus] = useState<'TODOS' | FaturaStatus>(
		'TODOS',
	);

	useEffect(() => {
		if (window.sessionStorage.getItem('agro-faturas-abrir') !== 'true') return;
		window.sessionStorage.removeItem('agro-faturas-abrir');
		setNovoOpen(true);
	}, []);

	// Refresh após mutações: refaz as queries (em cache) e devolve a lista de
	// faturas atualizada — usado por onChanged/onSaved dos detalhes e dialogs.
	const carregar = useCallback(async (): Promise<Fatura[]> => {
		await Promise.all([
			queryClient.refetchQueries({ queryKey: ['agro', 'faturas'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'clientes'] }),
		]);
		return (
			(queryClient.getQueryData(['agro', 'faturas']) as Fatura[] | undefined) ??
			[]
		);
	}, [queryClient]);

	const kpis = useMemo(() => {
		const ativas = faturas.filter((f) => f.status !== 'CANCELADA');
		return {
			total: faturas.length,
			valorTotal: ativas.reduce((a, f) => a + Number(f.valorTotal), 0),
			rascunhos: faturas.filter((f) => f.status === 'RASCUNHO').length,
			emitidas: faturas.filter((f) => f.status === 'EMITIDA').length,
			valorFaturado: faturas
				.filter((f) => f.status === 'EMITIDA' || f.status === 'PAGA')
				.reduce((a, f) => a + Number(f.valorTotal), 0),
		};
	}, [faturas]);

	const filtradas = useMemo(() => {
		const q = busca.trim().toLowerCase();
		return faturas.filter((f) => {
			if (filtroStatus !== 'TODOS' && f.status !== filtroStatus) return false;
			if (q && !(f.cliente?.nome ?? '').toLowerCase().includes(q)) return false;
			return true;
		});
	}, [faturas, busca, filtroStatus]);

	if (loading) {
		return <TableSkeleton rows={6} cols={5} />;
	}

	if (selecionadaId) {
		return (
			<DetalheFatura
				faturaId={selecionadaId}
				onVoltar={() => setSelecionadaId(null)}
				onChanged={carregar}
			/>
		);
	}

	return (
		<div className="flex flex-1 flex-col gap-5">
			{/* Cabeçalho */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-bold tracking-tight">Faturamento</h2>
					<p className="text-xs text-muted-foreground">
						Consolida vendas despachadas por romaneio. Emitir NÃO baixa estoque.
					</p>
				</div>
				<Button
					onClick={() => setNovoOpen(true)}
					className="gap-2 bg-emerald-600 hover:bg-emerald-700"
					data-tutorial="faturas-nova"
				>
					<Plus className="h-4 w-4" />
					Nova fatura
				</Button>
			</div>

			{/* KPIs */}
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				<KpiCard
					icon={FileText}
					color="emerald"
					label="Total de faturas"
					value={String(kpis.total)}
					hint={formatCurrency(kpis.valorTotal)}
				/>
				<KpiCard
					icon={FileEdit}
					color="zinc"
					label="Rascunhos"
					value={String(kpis.rascunhos)}
					hint="a emitir"
				/>
				<KpiCard
					icon={FileCheck2}
					color="sky"
					label="Emitidas"
					value={String(kpis.emitidas)}
					hint="com nota"
				/>
				<KpiCard
					icon={CircleDollarSign}
					color="lime"
					label="Valor faturado"
					value={formatCurrency(kpis.valorFaturado)}
					hint="emitidas + pagas"
				/>
			</div>

			{/* Filtros */}
			<div className="flex flex-wrap items-center gap-2">
				<div className="relative flex-1 min-w-[200px]">
					<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						placeholder="Buscar por cliente..."
						value={busca}
						onChange={(e) => setBusca(e.target.value)}
						className="pl-9"
					/>
				</div>
				<Select
					value={filtroStatus}
					onValueChange={(v) => setFiltroStatus(v as 'TODOS' | FaturaStatus)}
				>
					<SelectTrigger className="w-[190px]">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="TODOS">Todos os status</SelectItem>
						<SelectItem value="RASCUNHO">Rascunho</SelectItem>
						<SelectItem value="EMITIDA">Emitida</SelectItem>
						<SelectItem value="PAGA">Paga</SelectItem>
						<SelectItem value="CANCELADA">Cancelada</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{/* Lista de cards */}
			{filtradas.length === 0 ? (
				<Card>
					<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
						<Receipt className="h-10 w-10 text-muted-foreground/40" />
						<p className="text-sm text-muted-foreground">
							{faturas.length === 0
								? 'Nenhuma fatura. Clique em “Nova fatura” para consolidar vendas despachadas.'
								: 'Nenhuma fatura encontrada com esses filtros.'}
						</p>
						{faturas.length === 0 && (
							<Button
								variant="outline"
								size="sm"
								className="mt-1 gap-1"
								onClick={() => setNovoOpen(true)}
							>
								<Plus className="h-3.5 w-3.5" /> Criar primeira fatura
							</Button>
						)}
					</CardContent>
				</Card>
			) : (
				<div className="flex flex-col gap-2.5" data-tutorial="faturas-lista">
					{filtradas.map((f) => (
						<FaturaListCard
							key={f.id}
							fatura={f}
							onAbrir={() => setSelecionadaId(f.id)}
						/>
					))}
				</div>
			)}

			<NovaFaturaDialog
				open={novoOpen}
				onOpenChange={setNovoOpen}
				clientes={clientes}
				onSaved={carregar}
			/>
		</div>
	);
}

/* ---------------- Card de fatura na lista ---------------- */
function FaturaListCard({
	fatura,
	onAbrir,
}: {
	fatura: Fatura;
	onAbrir: () => void;
}) {
	const meta = STATUS_META[fatura.status];
	const StatusIcon = meta.icon;
	const idCurto = fatura.id.slice(0, 8).toUpperCase();
	const nItens = fatura._count?.itens ?? fatura.itens?.length ?? 0;
	const nVendas = fatura._count?.vendas ?? fatura.vendas?.length ?? 0;

	return (
		<Card
			className={`cursor-pointer border-l-4 ${meta.border} p-4 shadow-sm transition-all hover:shadow-md`}
			onClick={onAbrir}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1.5">
					<div className="flex flex-wrap items-center gap-2">
						<h3 className="truncate text-base font-semibold transition-colors hover:text-emerald-600">
							{fatura.cliente?.nome ?? '—'}
						</h3>
						<Badge className={`gap-1 border-none ${meta.cls}`}>
							<StatusIcon className="h-3 w-3" />
							{meta.label}
						</Badge>
					</div>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
						<span className="flex items-center gap-1">
							<Calendar className="h-3.5 w-3.5" />{' '}
							{fatura.dataEmissao ? fmtDate(fatura.dataEmissao) : 'rascunho'}
						</span>
						{fatura.numeroNfe && (
							<span className="flex items-center gap-1">
								<FileCheck2 className="h-3.5 w-3.5" /> NF-e {fatura.numeroNfe}
							</span>
						)}
						<span className="flex items-center gap-1">
							<Package className="h-3.5 w-3.5" /> {nItens} item(s) · {nVendas}{' '}
							venda(s)
						</span>
						{fatura.vencimento && (
							<span className="flex items-center gap-1">
								<CircleDollarSign className="h-3.5 w-3.5" /> vence{' '}
								{fmtDate(fatura.vencimento)}
							</span>
						)}
						<span className="flex items-center gap-1">
							<Hash className="h-3 w-3" /> {idCurto}
						</span>
					</div>
				</div>
				<div className="flex shrink-0 flex-col items-end gap-2">
					<div className="text-right">
						<p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
							{formatCurrency(Number(fatura.valorTotal))}
						</p>
						<p className="text-[10px] text-muted-foreground">valor total</p>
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
	icon: typeof FileText;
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

/* ---------------- InfoCard ---------------- */
function InfoCard({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof User;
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

/* ---------------- Detalhe da fatura ---------------- */
function DetalheFatura({
	faturaId,
	onVoltar,
	onChanged,
}: {
	faturaId: string;
	onVoltar: () => void;
	onChanged: () => void;
}) {
	const [fatura, setFatura] = useState<Fatura | null>(null);
	const [itens, setItens] = useState<FaturaItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const res = await fetch(`/api/faturas/${faturaId}`);
			if (res.ok) {
				const data: Fatura = await res.json();
				setFatura(data);
				setItens(data.itens ?? []);
			} else {
				toast.error('Erro ao carregar fatura');
			}
		} finally {
			setLoading(false);
		}
	}, [faturaId]);

	useEffect(() => {
		load();
	}, [load]);

	const isRascunho = fatura?.status === 'RASCUNHO';

	const setItem = (id: string, patch: Partial<FaturaItem>) =>
		setItens((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

	// Em bandeja/caixa, mudar a quantidade recalcula o kg (peso da bandeja).
	const setQuantidade = (it: FaturaItem, valor: string) => {
		const kgUn = it.kgPorUnidade ?? kgPorUnidadeDe(it);
		const kg = Math.round(Number(valor) * kgUn * 1000) / 1000;
		setItem(it.id, { quantidade: valor, qtdKg: kg, kgPorUnidade: kgUn });
	};

	const salvarRomaneio = async () => {
		setBusy(true);
		try {
			const res = await fetch(`/api/faturas/${faturaId}/romaneio`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					itens: itens.map((i) => ({
						produtoId: i.produtoId,
						vendaItemId: i.vendaItemId ?? null,
						qtdKg: Number(i.qtdKg),
						precoUnitario: Number(i.precoUnitario),
						...(emUnidade(i)
							? {
									unidade: i.unidade,
									quantidade: Number(i.quantidade),
									pesoBandejaG:
										i.pesoBandejaG == null ? null : Number(i.pesoBandejaG),
									precoUnidade: Number(i.precoUnidade ?? 0),
								}
							: {}),
					})),
				}),
			});
			if (res.ok) {
				toast.success('Romaneio lançado');
				await load();
				onChanged();
				// Abre o PDF do romaneio em outra aba para impressão/envio ao cliente.
				window.open(`/api/faturas/${faturaId}/romaneio-pdf`, '_blank');
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao lançar romaneio');
			}
		} finally {
			setBusy(false);
		}
	};

	const acao = async (path: string, body: unknown, okMsg: string) => {
		setBusy(true);
		try {
			const res = await fetch(`/api/faturas/${faturaId}/${path}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body ?? {}),
			});
			const data = await res.json().catch(() => ({}));
			if (data.cadastroCompletado?.length) {
				toast.info(
					'Endereço do cliente completado pelo CNPJ na Receita e salvo no cadastro.',
				);
			}
			if (res.ok) {
				toast.success(okMsg);
				await load();
				onChanged();
			} else {
				toast.error(data.error || 'Erro na operação');
			}
		} finally {
			setBusy(false);
		}
	};

	if (loading || !fatura) {
		return (
			<div className="flex flex-1 flex-col gap-5">
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						size="icon"
						className="h-9 w-9 shrink-0"
						onClick={onVoltar}
					>
						<ArrowLeft className="h-4 w-4" />
					</Button>
					<h2 className="text-xl font-bold tracking-tight">Fatura</h2>
				</div>
				<div className="flex flex-1 items-center justify-center py-20">
					<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
				</div>
			</div>
		);
	}

	const meta = STATUS_META[fatura.status];
	const idCurto = fatura.id.slice(0, 8).toUpperCase();
	const itensTotal = itens.reduce((a, i) => a + totalItem(i), 0);
	const periodo =
		fatura.periodoInicio || fatura.periodoFim
			? `${fmtDate(fatura.periodoInicio)} — ${fmtDate(fatura.periodoFim)}`
			: '—';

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
								{fatura.cliente?.nome ?? 'Fatura'}
							</h2>
							<Badge className={`gap-1.5 border-none ${meta.cls}`}>
								<span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
								{meta.label}
							</Badge>
						</div>
						<p className="flex items-center gap-1 text-xs text-muted-foreground">
							<Hash className="h-3 w-3" /> {idCurto}
							{fatura.numeroNfe ? ` · NF-e ${fatura.numeroNfe}` : ''}
							{fatura.dataEmissao
								? ` · ${fmtDate(fatura.dataEmissao)}`
								: ' · rascunho'}
						</p>
					</div>
				</div>
				{isRascunho && (
					<div className="flex flex-wrap gap-2">
						<Button
							variant="outline"
							className="gap-2"
							disabled={busy}
							onClick={salvarRomaneio}
							data-tutorial="faturas-romaneio"
						>
							<FileText className="h-4 w-4" /> Salvar romaneio
						</Button>
						<Button
							variant="outline"
							className="gap-2"
							disabled={busy}
							onClick={() =>
								acao(
									'reconciliar',
									{ tratamento: 'devolucao' },
									'Reconciliado (diferenças devolvidas ao estoque)',
								)
							}
							data-tutorial="faturas-reconciliar"
						>
							<RefreshCw className="h-4 w-4" /> Reconciliar
						</Button>
						<Button
							className="gap-2 bg-sky-600 hover:bg-sky-700"
							disabled={busy}
							onClick={() => acao('emitir', {}, 'Fatura emitida')}
							data-tutorial="faturas-emitir"
						>
							<Send className="h-4 w-4" /> Emitir
						</Button>
						<Button
							variant="outline"
							className="gap-2 text-rose-600 hover:text-rose-700"
							disabled={busy}
							onClick={() => acao('cancelar', {}, 'Fatura cancelada')}
						>
							<XCircle className="h-4 w-4" /> Cancelar
						</Button>
					</div>
				)}
				{fatura.status === 'EMITIDA' && (
					<Button
						variant="outline"
						className="gap-2 text-rose-600 hover:text-rose-700"
						disabled={busy}
						onClick={() => acao('cancelar', {}, 'Fatura cancelada')}
					>
						<XCircle className="h-4 w-4" /> Cancelar
					</Button>
				)}
			</div>

			{/* Infos */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<InfoCard
					icon={User}
					label="Cliente"
					value={fatura.cliente?.nome ?? '—'}
				/>
				<InfoCard icon={meta.icon} label="Status" value={meta.label} />
				<InfoCard
					icon={Calendar}
					label="Data de emissão"
					value={fmtDateTime(fatura.dataEmissao)}
				/>
				<InfoCard
					icon={FileCheck2}
					label="Nº NF-e"
					value={fatura.numeroNfe || '—'}
				/>
				<InfoCard
					icon={CircleDollarSign}
					label="Vencimento"
					value={fmtDate(fatura.vencimento)}
				/>
				<InfoCard icon={CalendarRange} label="Período" value={periodo} />
				<InfoCard
					icon={CircleDollarSign}
					label="Valor total"
					value={formatCurrency(Number(fatura.valorTotal))}
				/>
			</div>

			{/* Romaneio / Itens */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<ClipboardList className="h-4 w-4 text-muted-foreground" />
						Romaneio / Itens
					</CardTitle>
					<CardDescription className="text-xs">
						{isRascunho
							? 'Edite quantidade e preço por item, depois salve o romaneio.'
							: `${itens.length} item(s) faturado(s).`}
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{itens.length === 0 ? (
						<p className="px-4 py-8 text-center text-sm text-muted-foreground">
							Nenhum item na fatura.
						</p>
					) : (
						<>
							<Table>
								<TableHeader>
									<TableRow className="hover:bg-transparent">
										<TableHead>Produto</TableHead>
										<TableHead className="text-right">Quantidade</TableHead>
										<TableHead className="text-right">Preço unit.</TableHead>
										<TableHead className="text-right">Total</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{itens.map((it) => (
										<TableRow key={it.id}>
											<TableCell className="font-medium">
												{it.produto?.nome ?? it.produtoId}
												{emUnidade(it) && Number(it.pesoBandejaG) > 0 && (
													<span className="ml-1.5 text-xs font-normal text-muted-foreground">
														{rotuloUnidade(it.unidade)}{' '}
														{Number(it.pesoBandejaG).toLocaleString('pt-BR')} g
													</span>
												)}
											</TableCell>
											<TableCell className="text-right">
												{emUnidade(it) ? (
													<div className="flex flex-col items-end gap-0.5">
														{isRascunho ? (
															<div className="flex items-center gap-1.5">
																<Input
																	type="number"
																	min={0}
																	className="h-8 w-24 text-right"
																	value={String(it.quantidade ?? '')}
																	onChange={(e) =>
																		setQuantidade(it, e.target.value)
																	}
																/>
																<span className="w-8 text-left text-xs text-muted-foreground">
																	{rotuloUnidade(it.unidade)}
																</span>
															</div>
														) : (
															`${Number(it.quantidade).toLocaleString('pt-BR')} ${rotuloUnidade(it.unidade)}`
														)}
														<span className="text-xs text-muted-foreground">
															{Number(it.qtdKg).toLocaleString('pt-BR', {
																maximumFractionDigits: 3,
															})}{' '}
															kg
														</span>
													</div>
												) : isRascunho ? (
													<Input
														type="number"
														min={0}
														className="ml-auto h-8 w-24 text-right"
														value={String(it.qtdKg)}
														onChange={(e) =>
															setItem(it.id, { qtdKg: e.target.value })
														}
													/>
												) : (
													`${Number(it.qtdKg).toLocaleString('pt-BR')} kg`
												)}
											</TableCell>
											<TableCell className="text-right">
												{emUnidade(it) ? (
													isRascunho ? (
														<div className="flex items-center justify-end gap-1.5">
															<Input
																type="number"
																min={0}
																step="0.01"
																className="h-8 w-24 text-right"
																value={String(it.precoUnidade ?? '')}
																onChange={(e) =>
																	setItem(it.id, {
																		precoUnidade: e.target.value,
																	})
																}
															/>
															<span className="w-8 text-left text-xs text-muted-foreground">
																/{rotuloUnidade(it.unidade)}
															</span>
														</div>
													) : (
														`${formatCurrency(Number(it.precoUnidade ?? 0))}/${rotuloUnidade(it.unidade)}`
													)
												) : isRascunho ? (
													<Input
														type="number"
														min={0}
														className="ml-auto h-8 w-24 text-right"
														value={String(it.precoUnitario)}
														onChange={(e) =>
															setItem(it.id, { precoUnitario: e.target.value })
														}
													/>
												) : (
													`${formatCurrency(Number(it.precoUnitario))}/kg`
												)}
											</TableCell>
											<TableCell className="text-right font-medium">
												{formatCurrency(totalItem(it))}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							<Separator />
							<div className="flex items-center justify-between px-4 py-3">
								<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
									<CircleDollarSign className="h-4 w-4" />
									Total do romaneio
								</span>
								<span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
									{formatCurrency(itensTotal)}
								</span>
							</div>
						</>
					)}
				</CardContent>
			</Card>

			{/* Vendas vinculadas */}
			{fatura.vendas && fatura.vendas.length > 0 && (
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<Truck className="h-4 w-4 text-muted-foreground" />
							Vendas vinculadas
						</CardTitle>
						<CardDescription className="text-xs">
							{fatura.vendas.length} venda(s) despachada(s) consolidada(s).
						</CardDescription>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Data de saída</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Valor estimado</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{fatura.vendas.map((v) => {
									const vm = VENDA_STATUS_META[v.status];
									return (
										<TableRow key={v.id}>
											<TableCell>{fmtDate(v.dataSaida)}</TableCell>
											<TableCell>
												<Badge className={`border-none ${vm.cls}`}>
													{vm.label}
												</Badge>
											</TableCell>
											<TableCell className="text-right font-medium">
												{formatCurrency(Number(v.valorEstimado))}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}

			{/* Contas a receber */}
			{fatura.contasReceber && fatura.contasReceber.length > 0 && (
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<Receipt className="h-4 w-4 text-muted-foreground" />
							Contas a receber
						</CardTitle>
						<CardDescription className="text-xs">
							Gerada(s) na emissão da fatura.
						</CardDescription>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Vencimento</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Valor</TableHead>
									<TableHead className="text-right">Pago</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{fatura.contasReceber.map((c) => {
									const cm = CONTA_STATUS_META[c.status];
									return (
										<TableRow key={c.id}>
											<TableCell>{fmtDate(c.vencimento)}</TableCell>
											<TableCell>
												<Badge className={`border-none ${cm.cls}`}>
													{cm.label}
												</Badge>
											</TableCell>
											<TableCell className="text-right font-medium">
												{formatCurrency(Number(c.valor))}
											</TableCell>
											<TableCell className="text-right">
												{formatCurrency(Number(c.valorPago ?? 0))}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}

			{fatura.status === 'EMITIDA' && (
				<p className="flex items-center gap-1.5 text-xs text-emerald-600">
					<CheckCircle2 className="h-3.5 w-3.5" />
					Emitida — conta a receber gerada com vencimento{' '}
					{fmtDate(fatura.vencimento)}.
				</p>
			)}

			{/* Observações */}
			{fatura.observacoes && (
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Observações</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="whitespace-pre-wrap text-sm text-muted-foreground">
							{fatura.observacoes}
						</p>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
