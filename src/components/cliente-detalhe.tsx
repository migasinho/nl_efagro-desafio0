'use client';

import {
	ArrowLeft,
	Building2,
	Calendar,
	CircleDollarSign,
	ClipboardList,
	FileDown,
	FileText,
	Hash,
	Loader2,
	Mail,
	MapPin,
	Pencil,
	Phone,
	Plus,
	RefreshCw,
	Send,
	ShoppingCart,
	Trash2,
	User,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BaixaDialog, type ContaBaixa } from '@/components/agro/baixa-dialog';
import { NovaFaturaDialog } from '@/components/agro/nova-fatura-dialog';
import { BuscarCnpjBotao, useCnpjAutomatico } from '@/components/buscar-cnpj';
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
import { maskCep, maskCnpj, maskCpf, maskPhone } from '@/lib/agro-masks';
import {
	camposDoClienteComCnpj,
	type DadosCnpj,
} from '@/lib/nfe/consulta-cnpj';
import { formatCurrency } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
type VendaStatus =
	| 'RASCUNHO'
	| 'DESPACHADA'
	| 'FATURADA_PARCIAL'
	| 'FATURADA'
	| 'CANCELADA';
type TipoPessoa = 'F' | 'J';
type IndicadorICMS =
	| 'NaoContribuinte'
	| 'ContribuinteICMS'
	| 'ContribuinteIsento';
type CicloFaturamento = 'avulso' | 'semanal' | 'quinzenal' | 'mensal';

interface VendaItem {
	id: string;
	qtdKg: string | number;
	unidade?: 'BJ' | 'CX' | 'kg' | null;
	quantidade?: string | number | null;
	pesoBandejaG?: string | number | null;
	precoUnitarioEstimado: string | number;
	totalEstimado: string | number;
	produto?: { nome: string; unidadeVenda: string };
}

interface Venda {
	id: string;
	status: VendaStatus;
	dataSaida: string;
	createdAt?: string;
	valorEstimado: string | number;
	localVenda?: string | null;
	observacoes?: string | null;
	faturaId?: string | null;
	cliente?: { nome: string };
	itens: VendaItem[];
}

interface Cliente {
	id: string;
	nome: string;
	cnpj: string | null;
	cpf: string | null;
	tipoPessoa: TipoPessoa | null;
	inscricaoEstadual: string | null;
	inscricaoMunicipal: string | null;
	telefone: string | null;
	email: string | null;
	cep: string | null;
	logradouro: string | null;
	numero: string | null;
	complemento: string | null;
	bairro: string | null;
	municipio: string | null;
	uf: string | null;
	codigoMunicipio: string | null;
	indicadorContribuinteICMS: IndicadorICMS | null;
	suframa: string | null;
	prazoPagamentoDias: number;
	cicloFaturamento: CicloFaturamento;
	faturaPorRomaneio: boolean;
	ativo: boolean;
	createdAt: string;
	vendas?: Venda[];
	_count?: { vendas: number; faturas: number };
}

interface ContaCliente {
	id: string;
	valor: string | number;
	valorPago: string | number;
	valorAbatido?: string | number;
	vencimento: string;
	status: 'ABERTA' | 'PARCIAL' | 'PAGA' | 'VENCIDA';
	vencida: boolean;
}

type FaturaStatus = 'RASCUNHO' | 'EMITIDA' | 'PAGA' | 'CANCELADA';
interface NfeResumo {
	id: string;
	status: string;
	chave_acesso: string | null;
	xml_url: string | null;
	pdf_url: string | null;
	numero: number;
}
interface ContaResumo {
	id: string;
	status: string;
	valor: string | number;
	valorPago: string | number;
	valorAbatido?: string | number;
	vencimento?: string | null;
	dataPagamento?: string | null;
}
interface FaturaCliente {
	id: string;
	status: FaturaStatus;
	valorTotal: string | number;
	numeroNfe: string | null;
	chaveNfe: string | null;
	dataEmissao?: string | null;
	vencimento?: string | null;
	createdAt: string;
	_count?: { itens: number; vendas: number };
	vendas?: { id: string; dataSaida: string }[];
	contasReceber?: ContaResumo[];
	nfesEmitidas?: NfeResumo[];
}

const FATURA_STATUS_META: Record<FaturaStatus, string> = {
	RASCUNHO: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	EMITIDA: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	PAGA: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	CANCELADA: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};
const FATURA_STATUS_LABEL: Record<FaturaStatus, string> = {
	RASCUNHO: 'Rascunho',
	EMITIDA: 'Emitida',
	PAGA: 'Paga',
	CANCELADA: 'Cancelada',
};
const saldoConta = (c: {
	valor: string | number;
	valorPago: string | number;
	valorAbatido?: string | number;
}) =>
	Math.max(
		0,
		Number(c.valor) - Number(c.valorPago) - Number(c.valorAbatido ?? 0),
	);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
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
const nf = (n: number, d = 0) =>
	n.toLocaleString('pt-BR', { maximumFractionDigits: d });

const TIPO_PESSOA_LABEL: Record<TipoPessoa, string> = {
	F: 'Pessoa física',
	J: 'Pessoa jurídica',
};

const CICLO_LABEL: Record<CicloFaturamento, string> = {
	avulso: 'Avulso',
	semanal: 'Semanal',
	quinzenal: 'Quinzenal',
	mensal: 'Mensal',
};

const INDICADOR_LABEL: Record<IndicadorICMS, string> = {
	NaoContribuinte: 'Não contribuinte',
	ContribuinteICMS: 'Contribuinte ICMS',
	ContribuinteIsento: 'Contribuinte isento',
};

const VENDA_STATUS_META: Record<VendaStatus, string> = {
	RASCUNHO: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	DESPACHADA: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	FATURADA_PARCIAL:
		'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
	FATURADA:
		'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	CANCELADA: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};
const VENDA_STATUS_LABEL: Record<VendaStatus, string> = {
	RASCUNHO: 'Rascunho',
	DESPACHADA: 'Despachada',
	FATURADA_PARCIAL: 'Faturada parcial',
	FATURADA: 'Faturada',
	CANCELADA: 'Cancelada',
};

const TIPO_PESSOA_OPTS: { value: TipoPessoa; label: string }[] = [
	{ value: 'F', label: 'Pessoa física (CPF)' },
	{ value: 'J', label: 'Pessoa jurídica (CNPJ)' },
];
const INDICADOR_OPTS: { value: IndicadorICMS; label: string }[] = [
	{ value: 'NaoContribuinte', label: 'Não contribuinte' },
	{ value: 'ContribuinteICMS', label: 'Contribuinte ICMS' },
	{ value: 'ContribuinteIsento', label: 'Contribuinte isento' },
];
const CICLO_OPTS: { value: CicloFaturamento; label: string }[] = [
	{ value: 'avulso', label: 'Avulso' },
	{ value: 'semanal', label: 'Semanal' },
	{ value: 'quinzenal', label: 'Quinzenal' },
	{ value: 'mensal', label: 'Mensal' },
];

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export function ClienteDetalhe({
	clienteId,
	onVoltar,
	onAlterado,
}: {
	clienteId: string;
	onVoltar: () => void;
	onAlterado?: () => void;
}) {
	const [cliente, setCliente] = useState<Cliente | null>(null);
	const [contas, setContas] = useState<ContaCliente[]>([]);
	const [loadingContas, setLoadingContas] = useState(true);
	const [faturas, setFaturas] = useState<FaturaCliente[]>([]);
	const [loadingFaturas, setLoadingFaturas] = useState(true);
	const [loading, setLoading] = useState(true);
	const [editOpen, setEditOpen] = useState(false);
	const [vendaSelecionada, setVendaSelecionada] = useState<Venda | null>(null);
	const [faturarOpen, setFaturarOpen] = useState(false);
	const [baixaConta, setBaixaConta] = useState<ContaBaixa | null>(null);
	const [acaoNfeId, setAcaoNfeId] = useState<string | null>(null);
	const [notaManual, setNotaManual] = useState<{
		faturaId: string;
		numero: string;
		chave: string;
	} | null>(null);

	const carregar = useCallback(async () => {
		setLoading(true);
		try {
			const res = await fetch(`/api/clientes/${clienteId}?with=full`);
			if (res.ok) {
				const data = await res.json();
				setCliente(data);
			} else {
				toast.error('Erro ao carregar cliente');
			}
		} finally {
			setLoading(false);
		}
	}, [clienteId]);

	const carregarContas = useCallback(async () => {
		setLoadingContas(true);
		try {
			const res = await fetch(`/api/contas-receber?clienteId=${clienteId}`);
			if (!res.ok) return;
			const data = await res.json();
			setContas((data.itens ?? data) as ContaCliente[]);
		} finally {
			setLoadingContas(false);
		}
	}, [clienteId]);

	const carregarFaturas = useCallback(async () => {
		setLoadingFaturas(true);
		try {
			const res = await fetch(`/api/faturas?clienteId=${clienteId}`);
			if (!res.ok) return;
			const data = await res.json();
			setFaturas((data.itens ?? data) as FaturaCliente[]);
		} finally {
			setLoadingFaturas(false);
		}
	}, [clienteId]);

	useEffect(() => {
		carregar();
		carregarContas();
		carregarFaturas();
	}, [carregar, carregarContas, carregarFaturas]);

	// Recarrega os blocos financeiros após faturar/emitir/pagar.
	const recarregarFinanceiro = useCallback(() => {
		carregar();
		carregarContas();
		carregarFaturas();
	}, [carregar, carregarContas, carregarFaturas]);

	const emitirNota = useCallback(
		async (faturaId: string) => {
			setAcaoNfeId(faturaId);
			try {
				const res = await fetch(`/api/faturas/${faturaId}/emitir`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: '{}',
				});
				const data = await res.json().catch(() => ({}));
				if (data.cadastroCompletado?.length) {
					toast.info(
						'Endereço do cliente completado pelo CNPJ na Receita e salvo no cadastro.',
					);
				}
				if (res.ok) {
					toast.success(
						data.fatura?.numeroNfe
							? `NF-e ${data.fatura.numeroNfe} autorizada pela SEFAZ`
							: 'Nota enviada; ainda em processamento na SEFAZ',
					);
					recarregarFinanceiro();
				} else {
					toast.error(data.error || 'Erro ao emitir a nota', {
						duration: 15000,
					});
					recarregarFinanceiro();
				}
			} finally {
				setAcaoNfeId(null);
			}
		},
		[recarregarFinanceiro],
	);

	const informarNotaManual = useCallback(async () => {
		if (!notaManual) return;
		const numero = notaManual.numero.trim();
		const chave = notaManual.chave.replace(/\D/g, '');
		if (!numero && !chave) {
			toast.error('Informe o número ou a chave de acesso da nota.');
			return;
		}
		setAcaoNfeId(notaManual.faturaId);
		try {
			const res = await fetch(`/api/faturas/${notaManual.faturaId}/emitir`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					numeroNfe: numero || null,
					chaveNfe: chave || null,
				}),
			});
			const data = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.success('Nota vinculada à fatura');
				setNotaManual(null);
			} else {
				toast.error(data.error || 'Erro ao vincular a nota');
			}
			recarregarFinanceiro();
		} finally {
			setAcaoNfeId(null);
		}
	}, [notaManual, recarregarFinanceiro]);

	const cancelarFatura = useCallback(
		async (f: FaturaCliente, estornar: boolean) => {
			const aviso = estornar
				? 'Esta fatura foi marcada como paga, mas a NF-e foi cancelada. Cancelar a fatura vai ESTORNAR o pagamento registrado e liberar os pedidos para faturar de novo. Continuar?'
				: 'Cancelar esta fatura? Os pedidos voltam a ficar disponíveis para faturar.';
			if (!window.confirm(aviso)) return;
			setAcaoNfeId(f.id);
			try {
				const res = await fetch(`/api/faturas/${f.id}/cancelar`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ estornarPagamentos: estornar }),
				});
				const data = await res.json().catch(() => ({}));
				if (res.ok) {
					toast.success(
						estornar
							? 'Fatura cancelada e pagamento estornado'
							: 'Fatura cancelada',
					);
				} else {
					toast.error(data.error || 'Erro ao cancelar a fatura');
				}
				recarregarFinanceiro();
			} finally {
				setAcaoNfeId(null);
			}
		},
		[recarregarFinanceiro],
	);

	const atualizarStatusNfe = useCallback(
		async (faturaId: string) => {
			setAcaoNfeId(faturaId);
			try {
				const res = await fetch(`/api/faturas/${faturaId}/nfe/consultar`, {
					method: 'POST',
				});
				const data = await res.json().catch(() => ({}));
				if (res.ok) {
					toast.success(`Status da NF-e: ${data.status ?? 'atualizado'}`);
					recarregarFinanceiro();
				} else {
					toast.error(data.error || 'Erro ao consultar a NF-e');
				}
			} finally {
				setAcaoNfeId(null);
			}
		},
		[recarregarFinanceiro],
	);

	const excluir = async () => {
		if (!cliente) return;
		if (
			!window.confirm(
				`Inativar o cliente "${cliente.nome}"? Ele não aparecerá mais nas listagens, mas o histórico de vendas será preservado.`,
			)
		)
			return;
		const res = await fetch(`/api/clientes/${cliente.id}`, {
			method: 'DELETE',
		});
		if (res.ok) {
			toast.success('Cliente inativado');
			onAlterado?.();
			onVoltar();
		} else {
			toast.error('Erro ao inativar cliente');
		}
	};

	if (loading || !cliente) {
		return (
			<div className="flex flex-1 items-center justify-center p-8">
				<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const vendas = cliente.vendas ?? [];
	const totalComprado = vendas
		.filter((v) => v.status !== 'CANCELADA')
		.reduce((a, v) => a + Number(v.valorEstimado), 0);
	const ultimaVenda = vendas[0]?.dataSaida;
	const resumoRecebiveis = contas.reduce(
		(acumulado, conta) => {
			const saldo = Math.max(
				0,
				Number(conta.valor) -
					Number(conta.valorPago) -
					Number(conta.valorAbatido ?? 0),
			);
			if (conta.status !== 'PAGA') {
				acumulado.aberto += saldo;
				if (conta.vencida || conta.status === 'VENCIDA')
					acumulado.vencido += saldo;
			}
			return acumulado;
		},
		{ aberto: 0, vencido: 0 },
	);
	// documento a exibir: prioriza o doc do tipoPessoa
	const docPrincipal =
		cliente.tipoPessoa === 'F'
			? cliente.cpf
			: cliente.tipoPessoa === 'J'
				? cliente.cnpj
				: (cliente.cnpj ?? cliente.cpf);
	const docFormatado = docPrincipal
		? cliente.tipoPessoa === 'F'
			? maskCpf(docPrincipal)
			: maskCnpj(docPrincipal)
		: '—';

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
								{cliente.nome}
							</h2>
							<Badge
								className={`border-none ${
									cliente.ativo
										? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
										: 'bg-zinc-200 text-zinc-600'
								}`}
							>
								{cliente.ativo ? 'Ativo' : 'Inativo'}
							</Badge>
						</div>
						<p className="text-xs text-muted-foreground">
							{cliente.tipoPessoa
								? TIPO_PESSOA_LABEL[cliente.tipoPessoa]
								: 'Tipo não definido'}{' '}
							· Cliente desde {fmtDate(cliente.createdAt)}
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

			{/* InfoCards — dados básicos + contato */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<InfoCard
					icon={FileText}
					label={
						cliente.tipoPessoa === 'F'
							? 'CPF'
							: cliente.tipoPessoa === 'J'
								? 'CNPJ'
								: 'Documento'
					}
					value={docFormatado}
				/>
				<InfoCard
					icon={User}
					label="Tipo de pessoa"
					value={
						cliente.tipoPessoa ? TIPO_PESSOA_LABEL[cliente.tipoPessoa] : '—'
					}
				/>
				<InfoCard
					icon={Phone}
					label="Telefone"
					value={cliente.telefone ? maskPhone(cliente.telefone) : '—'}
				/>
				<InfoCard icon={Mail} label="E-mail" value={cliente.email ?? '—'} />
			</div>

			{/* Endereço + Documentos fiscais em 2 colunas */}
			<div className="grid gap-3 lg:grid-cols-2">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<MapPin className="h-4 w-4 text-muted-foreground" />
							Endereço
						</CardTitle>
					</CardHeader>
					<CardContent>
						{cliente.logradouro ? (
							<div className="space-y-1 text-sm">
								<p className="font-medium">
									{cliente.logradouro}
									{cliente.numero ? `, ${cliente.numero}` : ''}
									{cliente.complemento ? ` — ${cliente.complemento}` : ''}
								</p>
								<p className="text-muted-foreground">
									{cliente.bairro ? `${cliente.bairro} · ` : ''}
									{cliente.municipio ?? '—'}
									{cliente.uf ? `/${cliente.uf}` : ''}
								</p>
								<p className="text-muted-foreground">
									CEP: {cliente.cep ? maskCep(cliente.cep) : '—'}
									{cliente.codigoMunicipio
										? ` · Cód. IBGE: ${cliente.codigoMunicipio}`
										: ''}
								</p>
							</div>
						) : (
							<p className="text-sm text-muted-foreground">
								Endereço não preenchido.
							</p>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm">
							<Building2 className="h-4 w-4 text-muted-foreground" />
							Documentos fiscais
						</CardTitle>
					</CardHeader>
					<CardContent>
						<dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
							<dt className="text-muted-foreground">CNPJ</dt>
							<dd className="font-mono text-xs">
								{cliente.cnpj ? maskCnpj(cliente.cnpj) : '—'}
							</dd>
							<dt className="text-muted-foreground">CPF</dt>
							<dd className="font-mono text-xs">
								{cliente.cpf ? maskCpf(cliente.cpf) : '—'}
							</dd>
							<dt className="text-muted-foreground">IE</dt>
							<dd className="font-mono text-xs">
								{cliente.inscricaoEstadual ?? '—'}
							</dd>
							<dt className="text-muted-foreground">IM</dt>
							<dd className="font-mono text-xs">
								{cliente.inscricaoMunicipal ?? '—'}
							</dd>
							<dt className="text-muted-foreground">Contrib. ICMS</dt>
							<dd>
								{cliente.indicadorContribuinteICMS
									? INDICADOR_LABEL[cliente.indicadorContribuinteICMS]
									: '—'}
							</dd>
							<dt className="text-muted-foreground">SUFRAMA</dt>
							<dd className="font-mono text-xs">{cliente.suframa ?? '—'}</dd>
						</dl>
					</CardContent>
				</Card>
			</div>

			{/* KPIs */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<InfoCard
					icon={ShoppingCart}
					label="Total de pedidos"
					value={cliente._count?.vendas ?? vendas.length}
				/>
				<InfoCard
					icon={Calendar}
					label="Último pedido"
					value={ultimaVenda ? fmtDate(ultimaVenda) : '—'}
				/>
				<InfoCard
					icon={CircleDollarSign}
					label="Total comprado"
					value={formatCurrency(totalComprado)}
				/>
				<InfoCard
					icon={CircleDollarSign}
					label="Faturas emitidas"
					value={cliente._count?.faturas ?? 0}
				/>
			</div>

			{/* Faturamento e recebimentos — tudo inline, sem sair do cliente */}
			<Card className="border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20">
				<CardHeader className="pb-2">
					<div className="flex flex-wrap items-start justify-between gap-3">
						<div>
							<CardTitle className="flex items-center gap-2 text-sm">
								<CircleDollarSign className="h-4 w-4 text-emerald-600" />
								Faturamento e recebimentos
							</CardTitle>
							<CardDescription className="text-xs">
								Fature os pedidos despachados, emita a nota e registre o
								pagamento sem sair desta tela.
							</CardDescription>
						</div>
						<Button
							size="sm"
							className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
							onClick={() => setFaturarOpen(true)}
						>
							<Plus className="h-3.5 w-3.5" /> Faturar pedidos
						</Button>
					</div>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-3 sm:grid-cols-3">
						<InfoCard
							icon={FileText}
							label="Faturas"
							value={String(cliente._count?.faturas ?? faturas.length)}
						/>
						<InfoCard
							icon={CircleDollarSign}
							label="Em aberto"
							value={
								loadingContas
									? 'Carregando...'
									: formatCurrency(resumoRecebiveis.aberto)
							}
						/>
						<InfoCard
							icon={CircleDollarSign}
							label="Vencido"
							value={
								loadingContas
									? 'Carregando...'
									: formatCurrency(resumoRecebiveis.vencido)
							}
						/>
					</div>

					{loadingFaturas ? (
						<div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
							<Loader2 className="h-4 w-4 animate-spin" /> Carregando faturas...
						</div>
					) : faturas.length === 0 ? (
						<p className="rounded-md border border-dashed bg-background/60 px-3 py-4 text-center text-sm text-muted-foreground">
							Nenhuma fatura ainda. Use “Faturar pedidos” para gerar a primeira.
						</p>
					) : (
						<div className="divide-y rounded-md border bg-background/60">
							{faturas.map((f) => {
								const nfe = f.nfesEmitidas?.[0];
								const notaCancelada = nfe?.status === 'cancelada';
								const contaPaga = (f.contasReceber ?? []).find(
									(c) => c.status === 'PAGA',
								);
								const vencimentoConta = (f.contasReceber ?? [])[0]?.vencimento;
								const vencida =
									f.status === 'EMITIDA' &&
									!!(f.vencimento ?? vencimentoConta) &&
									new Date((f.vencimento ?? vencimentoConta) as string) <
										new Date(new Date().toDateString());
								const datasPedidos = (f.vendas ?? [])
									.map((v) => new Date(v.dataSaida).getTime())
									.sort((a, b) => a - b);
								const contaAberta = (f.contasReceber ?? []).find(
									(c) => c.status !== 'PAGA',
								);
								const ocupada = acaoNfeId === f.id;
								return (
									<div
										key={f.id}
										className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
									>
										<div className="min-w-0">
											<div className="flex items-center gap-2">
												<Badge
													className={`border-none ${FATURA_STATUS_META[f.status]}`}
												>
													{FATURA_STATUS_LABEL[f.status]}
												</Badge>
												<span className="font-medium">
													{formatCurrency(Number(f.valorTotal))}
												</span>
												{f.numeroNfe && (
													<span className="text-xs text-muted-foreground">
														NF-e {f.numeroNfe}
													</span>
												)}
												{nfe && !notaCancelada && (
													<span className="text-xs text-muted-foreground">
														· {nfe.status}
													</span>
												)}
												{notaCancelada && (
													<Badge className="border-none bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
														NF-e cancelada
													</Badge>
												)}
												{vencida && (
													<Badge className="border-none bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
														Vencida
													</Badge>
												)}
											</div>
											<p className="text-xs text-muted-foreground">
												{datasPedidos.length > 0 &&
													`Pedido de ${fmtDate(new Date(datasPedidos[0]).toISOString())}${
														datasPedidos.length > 1
															? ` a ${fmtDate(new Date(datasPedidos[datasPedidos.length - 1]).toISOString())}`
															: ''
													} · `}
												{f.dataEmissao
													? `Emitida em ${fmtDate(f.dataEmissao)} · `
													: `Criada em ${fmtDate(f.createdAt)} · `}
												{f.status === 'PAGA' && contaPaga?.dataPagamento
													? `Paga em ${fmtDate(contaPaga.dataPagamento)} · `
													: f.status === 'EMITIDA' &&
															(f.vencimento ?? vencimentoConta)
														? `Vence em ${fmtDate((f.vencimento ?? vencimentoConta) as string)} · `
														: ''}
												{f._count?.vendas ?? 0} pedido(s) ·{' '}
												{f._count?.itens ?? 0} item(ns)
												{contaAberta
													? ` · saldo ${formatCurrency(saldoConta(contaAberta))}`
													: ''}
											</p>
										</div>
										<div className="flex flex-wrap items-center gap-2">
											<Button
												size="sm"
												variant="ghost"
												className="gap-1.5"
												onClick={() =>
													window.open(
														`/api/faturas/${f.id}/romaneio-pdf`,
														'_blank',
													)
												}
											>
												<FileDown className="h-3.5 w-3.5" /> Romaneio
											</Button>
											{f.status === 'RASCUNHO' && (
												<Button
													size="sm"
													className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
													disabled={ocupada}
													onClick={() => emitirNota(f.id)}
												>
													{ocupada ? (
														<Loader2 className="h-3.5 w-3.5 animate-spin" />
													) : (
														<Send className="h-3.5 w-3.5" />
													)}
													Emitir Nota
												</Button>
											)}
											{f.status === 'RASCUNHO' && (
												<Button
													size="sm"
													variant="ghost"
													disabled={ocupada}
													onClick={() =>
														setNotaManual({
															faturaId: f.id,
															numero: '',
															chave: '',
														})
													}
												>
													Nota já emitida?
												</Button>
											)}
											{(f.status === 'RASCUNHO' ||
												(f.status === 'EMITIDA' && (!nfe || notaCancelada)) ||
												(f.status === 'PAGA' && notaCancelada)) && (
												<Button
													size="sm"
													variant="ghost"
													className="text-rose-600 hover:text-rose-700"
													disabled={ocupada}
													onClick={() => cancelarFatura(f, f.status === 'PAGA')}
												>
													{f.status === 'PAGA'
														? 'Cancelar e estornar pagamento'
														: 'Cancelar fatura'}
												</Button>
											)}
											{f.status !== 'RASCUNHO' && f.status !== 'CANCELADA' && (
												<>
													{nfe?.pdf_url && (
														<Button
															size="sm"
															variant="outline"
															className="gap-1.5"
															onClick={() =>
																window.open(nfe.pdf_url as string, '_blank')
															}
														>
															<FileText className="h-3.5 w-3.5" /> DANFE
														</Button>
													)}
													{nfe?.xml_url && (
														<Button
															size="sm"
															variant="outline"
															className="gap-1.5"
															onClick={() =>
																window.open(nfe.xml_url as string, '_blank')
															}
														>
															<FileDown className="h-3.5 w-3.5" /> XML
														</Button>
													)}
													{nfe && nfe.status !== 'autorizada' && (
														<Button
															size="sm"
															variant="ghost"
															className="gap-1.5"
															disabled={ocupada}
															onClick={() => atualizarStatusNfe(f.id)}
														>
															{ocupada ? (
																<Loader2 className="h-3.5 w-3.5 animate-spin" />
															) : (
																<RefreshCw className="h-3.5 w-3.5" />
															)}
															Atualizar status
														</Button>
													)}
													{contaAberta && (
														<Button
															size="sm"
															variant="outline"
															className="gap-1.5"
															onClick={() =>
																setBaixaConta({
																	...contaAberta,
																	fatura: { cliente: { nome: cliente.nome } },
																})
															}
														>
															<CircleDollarSign className="h-3.5 w-3.5" />{' '}
															Registrar pagamento
														</Button>
													)}
												</>
											)}
										</div>
									</div>
								);
							})}
						</div>
					)}
				</CardContent>
			</Card>

			{/* Condições comerciais */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="text-sm">Condições comerciais</CardTitle>
				</CardHeader>
				<CardContent>
					<dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-4">
						<dt className="text-muted-foreground">Prazo (dias)</dt>
						<dd className="font-medium">{cliente.prazoPagamentoDias}</dd>
						<dt className="text-muted-foreground">Ciclo</dt>
						<dd>{CICLO_LABEL[cliente.cicloFaturamento]}</dd>
						<dt className="text-muted-foreground">Fatura por romaneio?</dt>
						<dd>{cliente.faturaPorRomaneio ? 'Sim' : 'Não'}</dd>
					</dl>
				</CardContent>
			</Card>

			{/* Pedidos vinculados */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<ClipboardList className="h-4 w-4 text-muted-foreground" />
						Pedidos vinculados
					</CardTitle>
					<CardDescription className="text-xs">
						{vendas.length} pedido(s) — clique numa linha para ver detalhes.
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{vendas.length === 0 ? (
						<p className="px-4 py-6 text-center text-sm text-muted-foreground">
							Nenhum pedido vinculado a este cliente.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Data</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Itens</TableHead>
									<TableHead className="text-right">Valor</TableHead>
									<TableHead>Cobrança</TableHead>
									<TableHead>Local</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{vendas.map((v) => (
									<TableRow
										key={v.id}
										className="cursor-pointer hover:bg-muted/50"
										onClick={() => setVendaSelecionada(v)}
									>
										<TableCell className="text-muted-foreground">
											{fmtDate(v.dataSaida)}
										</TableCell>
										<TableCell>
											<Badge
												className={`border-none ${VENDA_STATUS_META[v.status]}`}
											>
												{VENDA_STATUS_LABEL[v.status]}
											</Badge>
										</TableCell>
										<TableCell>{v.itens.length}</TableCell>
										<TableCell className="text-right font-medium">
											{formatCurrency(Number(v.valorEstimado))}
										</TableCell>
										<TableCell>
											{(() => {
												const fat = v.faturaId
													? faturas.find((f) => f.id === v.faturaId)
													: undefined;
												if (!fat)
													return (
														<span className="text-xs text-muted-foreground">
															Sem fatura
														</span>
													);
												return (
													<Badge
														className={`border-none ${FATURA_STATUS_META[fat.status]}`}
													>
														{FATURA_STATUS_LABEL[fat.status]}
														{fat.status === 'PAGA'
															? ' ✓'
															: fat.status === 'EMITIDA'
																? ' · a receber'
																: ''}
													</Badge>
												);
											})()}
										</TableCell>
										<TableCell className="text-muted-foreground">
											{v.localVenda || '—'}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<ClienteEditDialog
				open={editOpen}
				onOpenChange={setEditOpen}
				cliente={cliente}
				onSaved={(updated) => {
					setCliente(updated);
					onAlterado?.();
				}}
			/>

			<Dialog
				open={!!notaManual}
				onOpenChange={(o) => !o && setNotaManual(null)}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Vincular nota já emitida</DialogTitle>
					</DialogHeader>
					<p className="text-sm text-muted-foreground">
						Use quando a NF-e desta venda já foi emitida por fora. A fatura
						passa a Emitida e o contas a receber é gerado, sem emitir outra
						nota.
					</p>
					<div className="space-y-3">
						<div className="space-y-1.5">
							<Label>Número da NF-e</Label>
							<Input
								value={notaManual?.numero ?? ''}
								onChange={(e) =>
									setNotaManual((n) => n && { ...n, numero: e.target.value })
								}
							/>
						</div>
						<div className="space-y-1.5">
							<Label>Chave de acesso (opcional)</Label>
							<Input
								value={notaManual?.chave ?? ''}
								onChange={(e) =>
									setNotaManual((n) => n && { ...n, chave: e.target.value })
								}
							/>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setNotaManual(null)}>
							Fechar
						</Button>
						<Button disabled={acaoNfeId !== null} onClick={informarNotaManual}>
							Vincular nota
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<NovaFaturaDialog
				open={faturarOpen}
				onOpenChange={setFaturarOpen}
				clienteFixo={{ id: cliente.id, nome: cliente.nome }}
				onSaved={() => recarregarFinanceiro()}
			/>

			<BaixaDialog
				conta={baixaConta}
				onClose={() => setBaixaConta(null)}
				onSaved={recarregarFinanceiro}
			/>

			{vendaSelecionada && (
				<DetalheVendaModal
					venda={vendaSelecionada}
					onClose={() => setVendaSelecionada(null)}
				/>
			)}
		</div>
	);
}

// ---------------------------------------------------------------------------
// Modal com o detalhe de uma venda (reaproveita layout do agro-vendas.tsx:983)
// ---------------------------------------------------------------------------
function DetalheVendaModal({
	venda,
	onClose,
}: {
	venda: Venda;
	onClose: () => void;
}) {
	const idCurto = venda.id.slice(0, 8).toUpperCase();

	// soma BJ/CX/kg dos itens
	let bj = 0,
		cx = 0,
		kg = 0;
	for (const it of venda.itens) {
		const un = (it.unidade ?? 'kg') as 'BJ' | 'CX' | 'kg';
		const q = it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg);
		if (un === 'BJ') bj += q;
		else if (un === 'CX') cx += q;
		else kg += q;
	}
	const resumo = [
		bj > 0 ? `${nf(bj)} BJ` : null,
		cx > 0 ? `${nf(cx)} CX` : null,
		kg > 0 ? `${nf(kg, 1)} kg` : null,
	]
		.filter(Boolean)
		.join(' · ');

	// labelQtd inline
	const labelQtd = (it: VendaItem): string => {
		const un = (it.unidade ?? 'kg') as 'BJ' | 'CX' | 'kg';
		const q = it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg);
		if (un === 'BJ') {
			const peso = it.pesoBandejaG ? ` × ${nf(Number(it.pesoBandejaG))}g` : '';
			return `${nf(q)} BJ${peso}`;
		}
		if (un === 'CX') return `${nf(q)} CX`;
		return `${nf(q, 1)} kg`;
	};

	return (
		<Dialog open onOpenChange={(o) => !o && onClose()}>
			<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Hash className="h-4 w-4 text-muted-foreground" />
						Pedido {idCurto}
					</DialogTitle>
					<div className="flex items-center gap-2 pt-1 text-sm">
						<Badge className={`border-none ${VENDA_STATUS_META[venda.status]}`}>
							{VENDA_STATUS_LABEL[venda.status]}
						</Badge>
						<span className="text-muted-foreground">
							{fmtDateTime(venda.dataSaida)}
						</span>
					</div>
				</DialogHeader>

				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					<InfoCard
						icon={User}
						label="Cliente"
						value={venda.cliente?.nome ?? '—'}
					/>
					<InfoCard
						icon={Calendar}
						label="Data de saída"
						value={fmtDateTime(venda.dataSaida)}
					/>
					<InfoCard
						icon={MapPin}
						label="Local / destino"
						value={venda.localVenda || '—'}
					/>
					<InfoCard
						icon={FileText}
						label="Nota fiscal"
						value={venda.faturaId ? 'Vinculada' : 'Sem nota ainda'}
					/>
				</div>

				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Itens do pedido</CardTitle>
						<CardDescription className="text-xs">
							{venda.itens.length} item(s) · {resumo || '—'}
						</CardDescription>
					</CardHeader>
					<CardContent className="overflow-x-auto p-0">
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Produto</TableHead>
									<TableHead className="text-right">Quantidade</TableHead>
									<TableHead className="text-right">Equivale (kg)</TableHead>
									<TableHead className="text-right">Preço unit.</TableHead>
									<TableHead className="text-right">Total</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{venda.itens.map((i) => (
									<TableRow key={i.id}>
										<TableCell className="font-medium">
											{i.produto?.nome ?? '—'}
										</TableCell>
										<TableCell className="text-right">{labelQtd(i)}</TableCell>
										<TableCell className="text-right text-muted-foreground">
											{nf(Number(i.qtdKg), 1)} kg
										</TableCell>
										<TableCell className="text-right">
											{formatCurrency(Number(i.precoUnitarioEstimado))}
										</TableCell>
										<TableCell className="text-right font-medium">
											{formatCurrency(Number(i.totalEstimado))}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
						<Separator />
						<div className="flex items-center justify-between px-4 py-3">
							<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
								<CircleDollarSign className="h-4 w-4" />
								Valor total estimado
							</span>
							<span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
								{formatCurrency(Number(venda.valorEstimado))}
							</span>
						</div>
					</CardContent>
				</Card>

				{venda.observacoes && (
					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-sm">Observações</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="whitespace-pre-wrap text-sm text-muted-foreground">
								{venda.observacoes}
							</p>
						</CardContent>
					</Card>
				)}

				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Fechar
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ---------------------------------------------------------------------------
// Dialog de edição
// ---------------------------------------------------------------------------
function ClienteEditDialog({
	open,
	onOpenChange,
	cliente,
	onSaved,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	cliente: Cliente;
	onSaved: (c: Cliente) => void;
}) {
	const [form, setForm] = useState(cliente);
	const [saving, setSaving] = useState(false);

	const set = <K extends keyof Cliente>(k: K, v: Cliente[K]) =>
		setForm((prev) => ({ ...prev, [k]: v }));

	// CNPJ trocado → nome (se vazio), contato e endereço da Receita.
	const aplicarCnpj = useCallback((dados: DadosCnpj) => {
		setForm((prev) => ({
			...prev,
			...(camposDoClienteComCnpj(prev, dados, {
				sobrescrever: true,
			}) as Partial<Cliente>),
		}));
	}, []);
	const cnpjAuto = useCnpjAutomatico(form.cnpj ?? '', aplicarCnpj);
	const reiniciarCnpj = cnpjAuto.reiniciar;

	useEffect(() => {
		if (open) {
			setForm(cliente);
			reiniciarCnpj(cliente.cnpj ?? '');
		}
	}, [open, cliente, reiniciarCnpj]);

	const salvar = async () => {
		if (!form.nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch(`/api/clientes/${cliente.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome: form.nome,
					cnpj: form.cnpj || null,
					cpf: form.cpf || null,
					tipoPessoa: form.tipoPessoa || null,
					inscricaoEstadual: form.inscricaoEstadual || null,
					inscricaoMunicipal: form.inscricaoMunicipal || null,
					telefone: form.telefone || null,
					email: form.email || null,
					cep: form.cep || null,
					logradouro: form.logradouro || null,
					numero: form.numero || null,
					complemento: form.complemento || null,
					bairro: form.bairro || null,
					municipio: form.municipio || null,
					uf: form.uf || null,
					codigoMunicipio: form.codigoMunicipio || null,
					indicadorContribuinteICMS: form.indicadorContribuinteICMS || null,
					suframa: form.suframa || null,
					prazoPagamentoDias: form.prazoPagamentoDias,
					cicloFaturamento: form.cicloFaturamento,
					faturaPorRomaneio: form.faturaPorRomaneio,
					ativo: form.ativo,
				}),
			});
			if (res.ok) {
				const updated = await res.json();
				toast.success('Cliente atualizado');
				onOpenChange(false);
				onSaved(updated);
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao atualizar cliente');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Editar cliente</DialogTitle>
				</DialogHeader>

				<div className="space-y-5">
					{/* Identificação */}
					<div>
						<h4 className="mb-2 text-sm font-semibold">Identificação</h4>
						<div className="grid gap-3">
							<div className="grid gap-1.5">
								<Label>Nome</Label>
								<Input
									value={form.nome}
									onChange={(e) => set('nome', e.target.value)}
								/>
							</div>
							<div className="grid grid-cols-3 gap-3">
								<div className="grid gap-1.5">
									<Label>Tipo de pessoa</Label>
									<Select
										value={form.tipoPessoa ?? ''}
										onValueChange={(v) => set('tipoPessoa', v as TipoPessoa)}
									>
										<SelectTrigger>
											<SelectValue placeholder="Selecione" />
										</SelectTrigger>
										<SelectContent>
											{TIPO_PESSOA_OPTS.map((o) => (
												<SelectItem key={o.value} value={o.value}>
													{o.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="grid gap-1.5">
									<Label>CNPJ</Label>
									<div className="flex gap-1.5">
										<Input
											value={form.cnpj ?? ''}
											onChange={(e) => set('cnpj', maskCnpj(e.target.value))}
											placeholder="00.000.000/0000-00"
										/>
										<BuscarCnpjBotao
											cnpj={form.cnpj ?? ''}
											onAchou={aplicarCnpj}
											buscando={cnpjAuto.buscando}
										/>
									</div>
								</div>
								<div className="grid gap-1.5">
									<Label>CPF</Label>
									<Input
										value={form.cpf ?? ''}
										onChange={(e) => set('cpf', maskCpf(e.target.value))}
										placeholder="000.000.000-00"
									/>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="grid gap-1.5">
									<Label>Inscrição Estadual</Label>
									<Input
										value={form.inscricaoEstadual ?? ''}
										onChange={(e) => set('inscricaoEstadual', e.target.value)}
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>Inscrição Municipal</Label>
									<Input
										value={form.inscricaoMunicipal ?? ''}
										onChange={(e) => set('inscricaoMunicipal', e.target.value)}
									/>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="grid gap-1.5">
									<Label>Telefone</Label>
									<Input
										value={form.telefone ?? ''}
										onChange={(e) => set('telefone', maskPhone(e.target.value))}
										placeholder="(00) 00000-0000"
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>E-mail</Label>
									<Input
										type="email"
										value={form.email ?? ''}
										onChange={(e) => set('email', e.target.value)}
										placeholder="contato@empresa.com.br"
									/>
								</div>
							</div>
						</div>
					</div>

					{/* Endereço */}
					<div>
						<h4 className="mb-2 text-sm font-semibold">Endereço</h4>
						<div className="grid gap-3">
							<div className="grid grid-cols-3 gap-3">
								<div className="grid gap-1.5">
									<Label>CEP</Label>
									<Input
										value={form.cep ?? ''}
										onChange={(e) => set('cep', maskCep(e.target.value))}
										placeholder="00000-000"
									/>
								</div>
								<div className="col-span-2 grid gap-1.5">
									<Label>Logradouro</Label>
									<Input
										value={form.logradouro ?? ''}
										onChange={(e) => set('logradouro', e.target.value)}
									/>
								</div>
							</div>
							<div className="grid grid-cols-3 gap-3">
								<div className="grid gap-1.5">
									<Label>Número</Label>
									<Input
										value={form.numero ?? ''}
										onChange={(e) => set('numero', e.target.value)}
									/>
								</div>
								<div className="col-span-2 grid gap-1.5">
									<Label>Complemento</Label>
									<Input
										value={form.complemento ?? ''}
										onChange={(e) => set('complemento', e.target.value)}
									/>
								</div>
							</div>
							<div className="grid grid-cols-4 gap-3">
								<div className="col-span-2 grid gap-1.5">
									<Label>Bairro</Label>
									<Input
										value={form.bairro ?? ''}
										onChange={(e) => set('bairro', e.target.value)}
									/>
								</div>
								<div className="col-span-1 grid gap-1.5">
									<Label>Município</Label>
									<Input
										value={form.municipio ?? ''}
										onChange={(e) => set('municipio', e.target.value)}
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>UF</Label>
									<Input
										value={form.uf ?? ''}
										onChange={(e) =>
											set('uf', e.target.value.toUpperCase().slice(0, 2))
										}
										placeholder="MG"
										maxLength={2}
									/>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="grid gap-1.5">
									<Label>Cód. IBGE (7 dígitos)</Label>
									<Input
										value={form.codigoMunicipio ?? ''}
										onChange={(e) =>
											set(
												'codigoMunicipio',
												e.target.value.replace(/\D/g, '').slice(0, 7),
											)
										}
										placeholder="3106200"
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>SUFRAMA</Label>
									<Input
										value={form.suframa ?? ''}
										onChange={(e) => set('suframa', e.target.value)}
									/>
								</div>
							</div>
						</div>
					</div>

					{/* Documentos fiscais */}
					<div>
						<h4 className="mb-2 text-sm font-semibold">Documentos fiscais</h4>
						<div className="grid gap-1.5">
							<Label>Indicador de contribuinte ICMS</Label>
							<Select
								value={form.indicadorContribuinteICMS ?? 'NaoContribuinte'}
								onValueChange={(v) =>
									set('indicadorContribuinteICMS', v as IndicadorICMS)
								}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{INDICADOR_OPTS.map((o) => (
										<SelectItem key={o.value} value={o.value}>
											{o.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					{/* Condições comerciais */}
					<div>
						<h4 className="mb-2 text-sm font-semibold">Condições comerciais</h4>
						<div className="grid grid-cols-3 gap-3">
							<div className="grid gap-1.5">
								<Label>Prazo (dias)</Label>
								<Input
									type="number"
									min={0}
									value={form.prazoPagamentoDias}
									onChange={(e) =>
										set('prazoPagamentoDias', Number(e.target.value) || 0)
									}
								/>
							</div>
							<div className="grid gap-1.5">
								<Label>Ciclo</Label>
								<Select
									value={form.cicloFaturamento}
									onValueChange={(v) =>
										set('cicloFaturamento', v as CicloFaturamento)
									}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{CICLO_OPTS.map((o) => (
											<SelectItem key={o.value} value={o.value}>
												{o.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="grid gap-1.5">
								<Label>Fatura por romaneio?</Label>
								<Select
									value={form.faturaPorRomaneio ? 'sim' : 'nao'}
									onValueChange={(v) => set('faturaPorRomaneio', v === 'sim')}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="nao">Não</SelectItem>
										<SelectItem value="sim">Sim</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
					</div>

					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={form.ativo}
							onChange={(e) => set('ativo', e.target.checked)}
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
