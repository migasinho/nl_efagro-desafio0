'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
	ArrowLeft,
	Calendar,
	CircleDollarSign,
	ClipboardList,
	CopyPlus,
	FileCheck2,
	FileText,
	Hash,
	Layers,
	List,
	Loader2,
	MapPin,
	Package,
	Plus,
	Printer,
	Search,
	Send,
	ShoppingCart,
	Snowflake,
	Trash2,
	Truck,
	User,
	Users,
	XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ListSkeleton } from '@/components/agro/agro-skeletons';
import { CancelarNfeButton } from '@/components/cancelar-nfe-button';
import { DevolverNfeButton } from '@/components/devolver-nfe-button';
import { useNavigation } from '@/components/navigation-context';
import {
	getInitialNfeForm,
	NfeFormSection,
	type NfeForm,
} from '@/components/nfe-form-section';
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
import { formatCurrency } from '@/lib/utils';

type Unidade = 'BJ' | 'CX' | 'kg';

interface Cliente {
	id: string;
	codigo?: number;
	nome: string;
}
interface Produto {
	id: string;
	nome: string;
	categoria?: string | null;
	unidadeVenda: string;
	unidadeCompra?: string;
	fatorConversao?: string | number;
}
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
			? ` (${Number(p.fatorConversao).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg)`
			: '';
	return `${p.nome} — ${categoria}${fator}`;
};
interface EstoqueItem {
	produtoId: string;
	nome: string;
	unidadeVenda: string;
	kgDisponivel: number;
}
interface VendaItem {
	id: string;
	produtoId?: string;
	qtdKg: string | number;
	unidade?: Unidade | null;
	quantidade?: string | number | null;
	pesoBandejaG?: string | number | null;
	precoUnitarioEstimado: string | number;
	totalEstimado: string | number;
	produto?: { nome: string; unidadeVenda: string };
}
type VendaStatus =
	| 'RASCUNHO'
	| 'DESPACHADA'
	| 'FATURADA_PARCIAL'
	| 'FATURADA'
	| 'CANCELADA';
interface Venda {
	id: string;
	status: VendaStatus;
	dataSaida: string;
	createdAt?: string;
	valorEstimado: string | number;
	localVenda?: string | null;
	vendedorId?: string | null;
	observacoes?: string | null;
	faturaId?: string | null;
	emissaoNfeDesativada?: boolean;
	descricaoEmissaoNfe?: string | null;
	cliente?: {
		id: string;
		nome: string;
		cnpj?: string | null;
		cpf?: string | null;
		tipoPessoa?: string | null;
		telefone?: string | null;
		email?: string | null;
		cep?: string | null;
		logradouro?: string | null;
		numero?: string | null;
		complemento?: string | null;
		bairro?: string | null;
		municipio?: string | null;
		uf?: string | null;
	};
	itens: VendaItem[];
}

interface NfeEmitida {
	id: string;
	pedidoId: string | null;
	numero: number;
	serie: number;
	status: string;
	motivoStatus?: string | null;
	tipoOperacao?: string;
	chaveReferenciada?: string | null;
	chaveAcesso: string | null;
	xmlUrl: string | null;
	pdfUrl: string | null;
	dataEmissao: string;
}

const STATUS_META: Record<
	VendaStatus,
	{
		label: string;
		cls: string;
		dot: string;
		border: string;
		icon: typeof Package;
	}
> = {
	RASCUNHO: {
		label: 'A despachar',
		cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
		dot: 'bg-zinc-400',
		border: 'border-l-zinc-400',
		icon: Package,
	},
	DESPACHADA: {
		label: 'Despachada',
		cls: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
		dot: 'bg-sky-500',
		border: 'border-l-sky-500',
		icon: Truck,
	},
	FATURADA_PARCIAL: {
		label: 'Faturada parcial',
		cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
		dot: 'bg-amber-500',
		border: 'border-l-amber-500',
		icon: FileText,
	},
	FATURADA: {
		label: 'Faturada',
		cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
		dot: 'bg-emerald-500',
		border: 'border-l-emerald-500',
		icon: FileCheck2,
	},
	CANCELADA: {
		label: 'Cancelada',
		cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
		dot: 'bg-rose-500',
		border: 'border-l-rose-500',
		icon: XCircle,
	},
};

interface LinhaNova {
	id: string;
	produtoId: string;
	unidade: Unidade;
	quantidade: string;
	pesoBandejaG: string;
	tipoBandejaId: string;
	preco: string;
}

const novaLinhaNova = (): LinhaNova => ({
	id: crypto.randomUUID(),
	produtoId: '',
	unidade: 'BJ',
	quantidade: '',
	pesoBandejaG: '500',
	tipoBandejaId: '',
	preco: '',
});

interface RodapeDia {
	camaraFria: string;
	percas: string;
	tocoMiudas: string;
}
interface TipoBandeja { id: string; codigo: number; nome: string; pesoBandejaG: string | number }

const nf = (n: number, d = 0) =>
	n.toLocaleString('pt-BR', { maximumFractionDigits: d });
const fmtData = (s?: string) =>
	s ? new Date(s).toLocaleDateString('pt-BR') : '—';

function getInitialNfeFormFromVenda(venda: Venda): NfeForm {
	const form = getInitialNfeForm();
	const cliente = venda.cliente;
	const documento = (cliente?.cnpj ?? cliente?.cpf ?? '').replace(/\D/g, '');
	const total = Number(venda.valorEstimado) || 0;
	return {
		...form,
		cliente: {
			tipoPessoa:
				cliente?.tipoPessoa === 'J' ||
				(!cliente?.tipoPessoa && documento.length > 11)
					? 'J'
					: 'F',
			nome: cliente?.nome ?? '',
			email: cliente?.email ?? '',
			cpfCnpj: documento,
			telefone: (cliente?.telefone ?? '').replace(/\D/g, ''),
			endereco: {
				uf: cliente?.uf ?? '',
				cidade: cliente?.municipio ?? '',
				logradouro: cliente?.logradouro ?? '',
				numero: cliente?.numero ?? '',
				complemento: cliente?.complemento ?? '',
				bairro: cliente?.bairro ?? '',
				cep: (cliente?.cep ?? '').replace(/\D/g, ''),
			},
		},
		itens: venda.itens.map((item, index) => {
			const quantidade = Number(item.quantidade ?? item.qtdKg) || 1;
			const valorUnitario = Number(item.precoUnitarioEstimado) || 0;
			return {
				cfop: '',
				codigo: item.produtoId ?? String(index + 1),
				descricao: item.produto?.nome ?? 'Produto',
				ncm: '',
				quantidade: String(quantidade),
				valorUnitario: String(valorUnitario),
				valorTotal: String(Number(item.totalEstimado) || quantidade * valorUnitario),
				unidadeMedida:
					item.unidade === 'kg' ? 'KG' : item.unidade === 'CX' ? 'CX' : 'UN',
				produtoId: item.produtoId,
			};
		}),
		pedido: {
			presencaConsumidor: 'OperacaoPresencial',
			pagamento: {
				tipo: 'PagamentoAVista',
				formas: [{ tipo: 'Dinheiro', valor: total }],
			},
		},
		informacoesAdicionais: venda.observacoes ?? '',
	};
}
/** Formata uma data-only "YYYY-MM-DD" em pt-BR sem deslocar por fuso horário */
const fmtDia = (isoDate: string) => {
	const [y, m, d] = (isoDate || '').split('-');
	return d && m && y ? `${d}/${m}/${y}` : isoDate || '—';
};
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

/** yyyy-mm-dd local (para <input type=date> e comparação por dia) */
const toISODate = (d: Date) => {
	const off = d.getTimezoneOffset();
	return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};
const mesmaData = (iso: string, isoDate: string) =>
	toISODate(new Date(iso)) === isoDate;

const isCeasa = (nome?: string) =>
	(nome ?? '').trim().toUpperCase().startsWith('CEASA');

/** Rótulo da linha no jeito da cliente: "1.000 BJ × 500g", "20 CX", "150 kg" */
function labelQtd(it: VendaItem): string {
	const un = (it.unidade ?? 'kg') as Unidade;
	const q = it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg);
	if (un === 'BJ') {
		const peso = it.pesoBandejaG ? ` × ${nf(Number(it.pesoBandejaG))}g` : '';
		return `${nf(q)} BJ${peso}`;
	}
	if (un === 'CX') return `${nf(q)} CX`;
	return `${nf(q, 1)} kg`;
}

/** Soma bandejas/caixas/kg de uma lista de itens (respeita a unidade da linha) */
function somaUnidades(itens: VendaItem[]) {
	let bj = 0;
	let cx = 0;
	let kg = 0;
	for (const it of itens) {
		const un = (it.unidade ?? 'kg') as Unidade;
		const q = it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg);
		if (un === 'BJ') bj += q;
		else if (un === 'CX') cx += q;
		else kg += q;
	}
	return { bj, cx, kg };
}

export function AgroVendas({
	initialVendaId,
}: {
	/** abre direto o detalhe deste pedido ao montar (ex.: veio de um clique
	 * numa saída de venda na tela de Estoque) */
	initialVendaId?: string;
}) {
	const queryClient = useQueryClient();
	const { setPedidoDetalheId } = useNavigation();

	const vendasQuery = useQuery<Venda[]>({
		queryKey: ['agro', 'vendas'],
		queryFn: async () => {
			const res = await fetch('/api/vendas');
			return res.ok ? ((await res.json()) as Venda[]) : [];
		},
	});
	const clientesQuery = useQuery<Cliente[]>({
		queryKey: ['agro', 'clientes'],
		queryFn: async () => {
			const res = await fetch('/api/clientes');
			return res.ok ? ((await res.json()) as Cliente[]) : [];
		},
	});
	const produtosQuery = useQuery<Produto[]>({
		queryKey: ['agro', 'produtos-ativos'],
		queryFn: async () => {
			const res = await fetch('/api/produtos?ativo=true');
			return res.ok ? ((await res.json()) as Produto[]) : [];
		},
	});
	const estoqueQuery = useQuery<EstoqueItem[]>({
		queryKey: ['agro', 'estoque-atual'],
		queryFn: async () => {
			const res = await fetch('/api/estoque/atual');
			if (!res.ok) return [];
			const data = await res.json();
			return (data.itens ?? []) as EstoqueItem[];
		},
	});

	const vendas = vendasQuery.data ?? [];
	const clientes = clientesQuery.data ?? [];
	const produtos = produtosQuery.data ?? [];
	const estoque = estoqueQuery.data ?? [];
	const loading = vendasQuery.isLoading;

	const [novoOpen, setNovoOpen] = useState(false);
	// cliente pré-selecionado ao abrir "Novo pedido" (fluxo por cliente)
	const [novoClienteId, setNovoClienteId] = useState('');
	const [selecionada, setSelecionada] = useState<Venda | null>(null);
	const [dia, setDia] = useState(() => toISODate(new Date()));
	// "Ver todos" — visão padrão ao abrir Pedidos: lista completa (qualquer
	// data), com busca por cliente. Um botão troca pra "Pedido do Dia" (um
	// dia só, folha por cliente, imprimir).
	const [verTodos, setVerTodos] = useState(true);
	const [buscaTodos, setBuscaTodos] = useState('');
	// filtro por cliente na visão "Todos os pedidos" ('' = todos)
	const [filtroClienteId, setFiltroClienteId] = useState('');
	const [rodape, setRodape] = useState<RodapeDia>({
		camaraFria: '',
		percas: '',
		tocoMiudas: '',
	});

	// abre direto o detalhe do pedido pedido via initialVendaId (ex.: clique
	// numa saída de venda em Estoque) assim que a lista carregar — consome o
	// id uma vez só (limpa no contexto pra não reabrir em navegações futuras)
	useEffect(() => {
		if (!initialVendaId || vendas.length === 0) return;
		const v = vendas.find((x) => x.id === initialVendaId);
		if (v) setSelecionada(v);
		setPedidoDetalheId(null);
	}, [initialVendaId, vendas, setPedidoDetalheId]);

	// Refresh após mutações: refaz as 4 queries (em cache) e devolve a lista de
	// vendas atualizada — usado por refreshKeepingDetail e callbacks de salvar.
	const carregar = useCallback(async (): Promise<Venda[]> => {
		await Promise.all([
			queryClient.refetchQueries({ queryKey: ['agro', 'vendas'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'clientes'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'produtos-ativos'] }),
			queryClient.refetchQueries({ queryKey: ['agro', 'estoque-atual'] }),
		]);
		return (
			(queryClient.getQueryData(['agro', 'vendas']) as Venda[] | undefined) ??
			[]
		);
	}, [queryClient]);

	// rodapé do dia persistido no banco (Câmara Fria / Percas / Toco e Miúdas)
	useEffect(() => {
		let vivo = true;
		fetch(`/api/meta-dia?data=${dia}`)
			.then((r) => (r.ok ? r.json() : null))
			.then((d) => {
				if (!vivo) return;
				setRodape({
					camaraFria: d?.camaraFria ?? '',
					percas: d?.percas ?? '',
					tocoMiudas: d?.tocoMiudas ?? '',
				});
			})
			.catch(() => {});
		return () => {
			vivo = false;
		};
	}, [dia]);

	// atualiza o campo na tela; persiste no banco ao sair do campo (onBlur)
	const setRodapeCampo = (patch: Partial<RodapeDia>) =>
		setRodape((prev) => ({ ...prev, ...patch }));
	const salvarRodape = (campos: RodapeDia) => {
		fetch('/api/meta-dia', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ data: dia, ...campos }),
		}).catch(() => {});
	};

	// destinos CEASA (#1): cria os clientes-destino se ainda não existirem
	const temCeasa = clientes.some((c) => isCeasa(c.nome));
	const criarCeasa = async () => {
		const nomes = ['CEASA Juiz de Fora', 'CEASA Pouso Alegre'];
		await Promise.all(
			nomes
				.filter((n) => !clientes.some((c) => c.nome === n))
				.map((nome) =>
					fetch('/api/clientes', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ nome }),
					}),
				),
		);
		toast.success('Destinos CEASA criados');
		carregar();
	};

	// repetir pedidos do dia anterior (#4): clona as vendas do último dia com pedidos
	const [repetindo, setRepetindo] = useState(false);
	const repetirDiaAnterior = async () => {
		const anteriores = vendas
			.filter(
				(v) =>
					toISODate(new Date(v.dataSaida)) < dia && v.status !== 'CANCELADA',
			)
			.sort(
				(a, b) =>
					new Date(b.dataSaida).getTime() - new Date(a.dataSaida).getTime(),
			);
		if (anteriores.length === 0) {
			toast.error('Nenhum pedido anterior para repetir');
			return;
		}
		const diaFonte = toISODate(new Date(anteriores[0].dataSaida));
		const fonte = anteriores.filter(
			(v) => toISODate(new Date(v.dataSaida)) === diaFonte,
		);
		setRepetindo(true);
		try {
			const dataSaida = new Date(`${dia}T12:00:00`).toISOString();
			for (const v of fonte) {
				const itens = v.itens.map((it) => ({
					produtoId: it.produtoId,
					unidade: (it.unidade ?? 'kg') as Unidade,
					quantidade:
						it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg),
					...(it.unidade === 'BJ' && it.pesoBandejaG
						? { pesoBandejaG: Number(it.pesoBandejaG) }
						: {}),
					precoUnitarioEstimado: Number(it.precoUnitarioEstimado) || 0,
				}));
				// precisa do clienteId; buscamos pelo nome do cliente da venda fonte
				const cli = clientes.find((c) => c.nome === v.cliente?.nome);
				if (!cli) continue;
				await fetch('/api/vendas', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ clienteId: cli.id, dataSaida, itens }),
				});
			}
			toast.success(`Pedidos de ${fmtDia(diaFonte)} repetidos`);
			carregar();
		} finally {
			setRepetindo(false);
		}
	};

	const refreshKeepingDetail = useCallback(async () => {
		const list = await carregar();
		setSelecionada((prev) =>
			prev ? (list.find((x) => x.id === prev.id) ?? null) : null,
		);
	}, [carregar]);

	const despachar = async (venda: Venda) => {
		const res = await fetch(`/api/vendas/${venda.id}/despachar`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: '{}',
		});
		if (res.ok) {
			toast.success('Pedido despachado — estoque baixado');
			refreshKeepingDetail();
			return;
		}
		const e = await res.json().catch(() => ({}));
		if (res.status === 409 && e.insuficientes) {
			if (
				window.confirm(
					'Estoque beneficiado insuficiente para despachar. Beneficie o produto para gerar saldo, ou confirme a venda no susto (o estoque pode ficar negativo)?',
				)
			) {
				const r2 = await fetch(`/api/vendas/${venda.id}/despachar`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ permitirNegativo: true }),
				});
				if (r2.ok) {
					toast.success('Pedido despachado (com override)');
					refreshKeepingDetail();
				} else {
					toast.error('Erro ao despachar');
				}
			}
			return;
		}
		toast.error(e.error || 'Erro ao despachar');
	};

	const cancelar = async (venda: Venda) => {
		if (
			!window.confirm(
				'Cancelar este pedido? Se já despachado, o estoque será devolvido.',
			)
		)
			return;
		const res = await fetch(`/api/vendas/${venda.id}/cancelar`, {
			method: 'POST',
		});
		if (res.ok) {
			toast.success('Pedido cancelado');
			refreshKeepingDetail();
		} else {
			const e = await res.json().catch(() => ({}));
			toast.error(e.error || 'Erro ao cancelar');
		}
	};

	const excluir = async (venda: Venda) => {
		if (
			!window.confirm(
				'Excluir este pedido cancelado definitivamente? Não pode ser desfeito.',
			)
		)
			return;
		const res = await fetch(`/api/vendas/${venda.id}`, { method: 'DELETE' });
		if (res.ok) {
			toast.success('Pedido excluído');
			setSelecionada(null);
			carregar();
		} else {
			const e = await res.json().catch(() => ({}));
			toast.error(e.error || 'Erro ao excluir pedido');
		}
	};

	// altera a data de saída (corrigir pedido lançado no dia errado)
	const editarData = async (venda: Venda, novaDataIso: string) => {
		// meio-dia local pra não virar o dia por fuso, igual ao lançamento
		const dataSaida = new Date(`${novaDataIso}T12:00:00`).toISOString();
		const res = await fetch(`/api/vendas/${venda.id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ dataSaida }),
		});
		if (res.ok) {
			toast.success('Data do pedido atualizada');
			refreshKeepingDetail();
			return true;
		}
		const e = await res.json().catch(() => ({}));
		toast.error(e.error || 'Erro ao alterar a data');
		return false;
	};

	// pedidos do dia selecionado
	const doDia = useMemo(
		() =>
			vendas
				.filter((v) => mesmaData(v.dataSaida, dia))
				.sort(
					(a, b) =>
						new Date(a.createdAt ?? a.dataSaida).getTime() -
						new Date(b.createdAt ?? b.dataSaida).getTime(),
				),
		[vendas, dia],
	);
	const ativosDia = useMemo(
		() => doDia.filter((v) => v.status !== 'CANCELADA'),
		[doDia],
	);

	// "Ver todos" (#6): lista completa de pedidos, mais recentes primeiro,
	// com busca por cliente — independe da data selecionada acima
	const todasOrdenadas = useMemo(
		() =>
			[...vendas].sort(
				(a, b) =>
					new Date(b.dataSaida).getTime() - new Date(a.dataSaida).getTime(),
			),
		[vendas],
	);
	const clienteFiltrado = useMemo(
		() => clientes.find((c) => c.id === filtroClienteId) ?? null,
		[clientes, filtroClienteId],
	);
	const todasFiltradas = useMemo(() => {
		const q = buscaTodos.trim().toLowerCase();
		const nomeCli = clienteFiltrado?.nome;
		return todasOrdenadas.filter((v) => {
			if (nomeCli && v.cliente?.nome !== nomeCli) return false;
			if (q && !(v.cliente?.nome ?? '').toLowerCase().includes(q)) return false;
			return true;
		});
	}, [todasOrdenadas, buscaTodos, clienteFiltrado]);

	// resumo do cliente selecionado (aparece quando ela filtra por 1 cliente)
	const resumoCliente = useMemo(() => {
		if (!clienteFiltrado) return null;
		const ativos = todasFiltradas.filter((v) => v.status !== 'CANCELADA');
		const pendente = todasFiltradas
			.filter((v) => v.status === 'DESPACHADA' && !v.faturaId)
			.reduce((a, v) => a + Number(v.valorEstimado), 0);
		return {
			pedidos: ativos.length,
			total: ativos.reduce((a, v) => a + Number(v.valorEstimado), 0),
			pendenteSemNota: pendente,
		};
	}, [clienteFiltrado, todasFiltradas]);

	// agrupado por cliente (CEASA por último, destacado)
	const grupos = useMemo(() => {
		const map = new Map<string, Venda[]>();
		for (const v of doDia) {
			const nome = v.cliente?.nome ?? '—';
			const arr = map.get(nome) ?? [];
			arr.push(v);
			map.set(nome, arr);
		}
		return [...map.entries()]
			.map(([nome, lista]) => ({ nome, lista }))
			.sort((a, b) => {
				const ca = isCeasa(a.nome) ? 1 : 0;
				const cb = isCeasa(b.nome) ? 1 : 0;
				if (ca !== cb) return ca - cb;
				return a.nome.localeCompare(b.nome, 'pt-BR');
			});
	}, [doDia]);

	const totais = useMemo(() => {
		const itens = ativosDia.flatMap((v) => v.itens);
		const { bj, cx, kg } = somaUnidades(itens);
		return {
			bj,
			cx,
			kg,
			clientes: new Set(ativosDia.map((v) => v.cliente?.nome ?? '—')).size,
			despachados: doDia.filter((v) => v.status === 'DESPACHADA').length,
			valor: ativosDia.reduce((a, v) => a + Number(v.valorEstimado), 0),
			valorDespachado: doDia
				.filter((v) => v.status === 'DESPACHADA')
				.reduce((a, v) => a + Number(v.valorEstimado), 0),
		};
	}, [ativosDia, doDia]);

	// subtotal por produto (#5): quanto produzir de cada item no dia
	const resumoProdutos = useMemo(() => {
		const map = new Map<
			string,
			{ nome: string; bj: number; cx: number; kg: number }
		>();
		for (const it of ativosDia.flatMap((v) => v.itens)) {
			const nome = it.produto?.nome ?? '—';
			const un = (it.unidade ?? 'kg') as Unidade;
			const q =
				it.quantidade != null ? Number(it.quantidade) : Number(it.qtdKg);
			const cur = map.get(nome) ?? { nome, bj: 0, cx: 0, kg: 0 };
			if (un === 'BJ') cur.bj += q;
			else if (un === 'CX') cur.cx += q;
			else cur.kg += q;
			map.set(nome, cur);
		}
		return [...map.values()].sort((a, b) =>
			a.nome.localeCompare(b.nome, 'pt-BR'),
		);
	}, [ativosDia]);

	const imprimir = () =>
		imprimirFolha({ dia, grupos, totais, rodape, resumoProdutos });

	if (loading) {
		return <ListSkeleton rows={6} />;
	}

	if (selecionada) {
		return (
			<DetalheVenda
				venda={selecionada}
				onVoltar={() => setSelecionada(null)}
				onDespachar={despachar}
				onCancelar={cancelar}
				onExcluir={excluir}
				onEditarData={editarData}
			/>
		);
	}

	return (
		<div className="flex flex-1 flex-col gap-5">
			{/* Cabeçalho */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-bold tracking-tight">
						{verTodos ? 'Todos os pedidos' : 'Pedido do Dia'}
					</h2>
					<p className="text-xs text-muted-foreground">
						{verTodos
							? 'Todos os pedidos lançados, de qualquer data.'
							: 'Monte a folha de pedidos por cliente, imprima e leve pro barracão.'}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button
						variant={verTodos ? 'outline' : 'default'}
						className={
							verTodos ? 'gap-2' : 'gap-2 bg-emerald-600 hover:bg-emerald-700'
						}
						onClick={() => {
							if (verTodos) setDia(toISODate(new Date()));
							setVerTodos((v) => !v);
						}}
					>
						{verTodos ? (
							<Calendar className="h-4 w-4" />
						) : (
							<List className="h-4 w-4" />
						)}
						{verTodos ? 'Pedido de hoje' : 'Ver todos'}
					</Button>
					{!verTodos && (
						<>
							<div className="relative">
								<Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
								<Input
									type="date"
									value={dia}
									onChange={(e) =>
										setDia(e.target.value || toISODate(new Date()))
									}
									className="w-[170px] pl-9"
								/>
							</div>
							<Button
								variant="outline"
								className="gap-2"
								onClick={repetirDiaAnterior}
								disabled={repetindo}
								title="Copiar os pedidos do último dia para hoje"
								data-tutorial="vendas-repetir"
							>
								{repetindo ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<CopyPlus className="h-4 w-4" />
								)}
								Repetir dia anterior
							</Button>
							<Button
								variant="outline"
								className="gap-2"
								onClick={imprimir}
								disabled={doDia.length === 0}
								data-tutorial="vendas-imprimir"
							>
								<Printer className="h-4 w-4" /> Imprimir
							</Button>
						</>
					)}
					<Button
						onClick={() => {
							setNovoClienteId('');
							setNovoOpen(true);
						}}
						className="gap-2 bg-emerald-600 hover:bg-emerald-700"
						data-tutorial="vendas-novo-pedido"
					>
						<Plus className="h-4 w-4" /> Novo pedido
					</Button>
				</div>
			</div>

			{verTodos && (
				<div className="flex flex-col gap-3" data-tutorial="vendas-todos">
					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={filtroClienteId || 'todos'}
							onValueChange={(v) => setFiltroClienteId(v === 'todos' ? '' : v)}
						>
							<SelectTrigger className="w-[240px]">
								<Users className="mr-1 h-4 w-4 text-muted-foreground" />
								<SelectValue placeholder="Todos os clientes" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="todos">Todos os clientes</SelectItem>
								{[...clientes]
									.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
									.map((c) => (
										<SelectItem key={c.id} value={c.id}>
											{c.nome}
										</SelectItem>
									))}
							</SelectContent>
						</Select>
						<div className="relative max-w-xs flex-1">
							<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								placeholder="Buscar por cliente..."
								value={buscaTodos}
								onChange={(e) => setBuscaTodos(e.target.value)}
								className="pl-9"
							/>
						</div>
					</div>

					{/* Resumo do cliente selecionado + atalho de novo pedido */}
					{clienteFiltrado && resumoCliente && (
						<Card className="border-emerald-200/60 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20">
							<CardContent className="flex flex-wrap items-center justify-between gap-3 p-3">
								<div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
									<span className="font-semibold">{clienteFiltrado.nome}</span>
									<span className="text-muted-foreground">
										{resumoCliente.pedidos} pedido(s) ·{' '}
										<span className="font-medium text-foreground">
											{formatCurrency(resumoCliente.total)}
										</span>
									</span>
									<span className="text-muted-foreground">
										Pendente s/ nota:{' '}
										<span
											className={`font-medium ${
												resumoCliente.pendenteSemNota > 0
													? 'text-rose-600 dark:text-rose-400'
													: 'text-foreground'
											}`}
										>
											{formatCurrency(resumoCliente.pendenteSemNota)}
										</span>
									</span>
								</div>
								<Button
									size="sm"
									className="gap-2 bg-emerald-600 hover:bg-emerald-700"
									onClick={() => {
										setNovoClienteId(clienteFiltrado.id);
										setNovoOpen(true);
									}}
								>
									<Plus className="h-3.5 w-3.5" /> Novo pedido p/ este cliente
								</Button>
							</CardContent>
						</Card>
					)}
					{todasFiltradas.length === 0 ? (
						<Card>
							<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
								<ShoppingCart className="h-10 w-10 text-muted-foreground/40" />
								<p className="text-sm text-muted-foreground">
									{vendas.length === 0
										? 'Nenhum pedido lançado ainda.'
										: 'Nenhum pedido encontrado com essa busca.'}
								</p>
							</CardContent>
						</Card>
					) : (
						<Card className="p-0">
							<div className="divide-y">
								{todasFiltradas.map((v) => (
									<PedidoLinha
										key={v.id}
										venda={v}
										nomeCliente={v.cliente?.nome ?? '—'}
										onAbrir={() => setSelecionada(v)}
										onDespachar={despachar}
										onCancelar={cancelar}
										onExcluir={excluir}
									/>
								))}
							</div>
						</Card>
					)}
				</div>
			)}

			{/* Atalho: criar destinos CEASA quando ainda não existem (#1) */}
			{!verTodos && !temCeasa && (
				<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-amber-300/60 bg-amber-50/40 px-3 py-2 text-xs dark:border-amber-800/40 dark:bg-amber-950/20">
					<span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
						<MapPin className="h-3.5 w-3.5" />
						Crie os destinos CEASA para eles aparecerem como blocos na folha.
					</span>
					<Button
						size="sm"
						variant="outline"
						className="h-7 gap-1 border-amber-400 text-amber-700 hover:bg-amber-100 dark:text-amber-300"
						onClick={criarCeasa}
					>
						<Plus className="h-3.5 w-3.5" /> Adicionar destinos CEASA
					</Button>
				</div>
			)}

			{!verTodos && (
				<>
					{/* Resumo do dia */}
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<KpiCard
							icon={Layers}
							color="emerald"
							label="Total do dia"
							value={nf(totais.bj)}
							hint="bandejas (BJ)"
						/>
						<KpiCard
							icon={Package}
							color="lime"
							label="Caixas"
							value={nf(totais.cx)}
							hint="CX no dia"
						/>
						<KpiCard
							icon={Users}
							color="sky"
							label="Clientes"
							value={String(totais.clientes)}
							hint={`${ativosDia.length} pedido(s)`}
						/>
						<KpiCard
							icon={Truck}
							color="zinc"
							label="Despachados"
							value={String(totais.despachados)}
							hint={
								totais.despachados > 0
									? formatCurrency(totais.valorDespachado)
									: 'pedidos despachados'
							}
						/>
					</div>

					{/* Folha do dia (grupos por cliente) */}
					{doDia.length === 0 ? (
						<Card>
							<CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
								<ShoppingCart className="h-10 w-10 text-muted-foreground/40" />
								<p className="text-sm text-muted-foreground">
									Nenhum pedido em {fmtDia(dia)}.
								</p>
								<Button
									variant="outline"
									size="sm"
									className="mt-1 gap-1"
									onClick={() => setNovoOpen(true)}
								>
									<Plus className="h-3.5 w-3.5" /> Lançar primeiro pedido
								</Button>
							</CardContent>
						</Card>
					) : (
						<div className="flex flex-col gap-3" data-tutorial="vendas-folha">
							{grupos.map((g) => (
								<ClienteGrupo
									key={g.nome}
									nome={g.nome}
									lista={g.lista}
									onAbrir={setSelecionada}
									onDespachar={despachar}
									onCancelar={cancelar}
									onExcluir={excluir}
								/>
							))}
						</div>
					)}

					{/* Rodapé de contadores do dia */}
					{doDia.length > 0 && (
						<Card data-tutorial="vendas-contadores">
							<CardHeader className="pb-2">
								<CardTitle className="flex items-center gap-2 text-sm">
									<Snowflake className="h-4 w-4 text-muted-foreground" />
									Contadores do dia
								</CardTitle>
								<CardDescription className="text-xs">
									Anotações que vão no rodapé da folha impressa.
								</CardDescription>
							</CardHeader>
							<CardContent
								className="grid gap-3 sm:grid-cols-3"
								onBlur={() => salvarRodape(rodape)}
							>
								<div className="grid gap-1.5">
									<Label className="text-xs">Câmara Fria</Label>
									<Input
										value={rodape.camaraFria}
										onChange={(e) =>
											setRodapeCampo({ camaraFria: e.target.value })
										}
										placeholder="—"
									/>
								</div>
								<div className="grid gap-1.5">
									<Label className="text-xs">Percas</Label>
									<Input
										value={rodape.percas}
										onChange={(e) => setRodapeCampo({ percas: e.target.value })}
										placeholder="—"
									/>
								</div>
								<div className="grid gap-1.5">
									<Label className="text-xs">Toco e Miúdas</Label>
									<Input
										value={rodape.tocoMiudas}
										onChange={(e) =>
											setRodapeCampo({ tocoMiudas: e.target.value })
										}
										placeholder="—"
									/>
								</div>
							</CardContent>
						</Card>
					)}

					{/* Subtotal por produto — quanto produzir de cada item (#5) */}
					{resumoProdutos.length > 0 && (
						<Card data-tutorial="vendas-total-produto">
							<CardHeader className="pb-2">
								<CardTitle className="flex items-center gap-2 text-sm">
									<Layers className="h-4 w-4 text-muted-foreground" />
									Total por produto no dia
								</CardTitle>
								<CardDescription className="text-xs">
									Soma de todos os clientes — o que o barracão precisa produzir.
								</CardDescription>
							</CardHeader>
							<CardContent className="overflow-x-auto p-0">
								<Table>
									<TableHeader>
										<TableRow className="hover:bg-transparent">
											<TableHead>Produto</TableHead>
											<TableHead className="text-right">
												Bandejas (BJ)
											</TableHead>
											<TableHead className="text-right">Caixas (CX)</TableHead>
											<TableHead className="text-right">Avulso (kg)</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{resumoProdutos.map((r) => (
											<TableRow key={r.nome}>
												<TableCell className="font-medium">{r.nome}</TableCell>
												<TableCell className="text-right">
													{r.bj > 0 ? nf(r.bj) : '—'}
												</TableCell>
												<TableCell className="text-right">
													{r.cx > 0 ? nf(r.cx) : '—'}
												</TableCell>
												<TableCell className="text-right">
													{r.kg > 0 ? nf(r.kg, 1) : '—'}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</CardContent>
						</Card>
					)}
				</>
			)}

			<NovaVendaDialog
				open={novoOpen}
				onOpenChange={setNovoOpen}
				dia={dia}
				clientes={clientes}
				produtos={produtos}
				estoque={estoque}
				onSaved={carregar}
				clienteIdInicial={novoClienteId}
			/>
		</div>
	);
}

/* ---------------- Grupo de cliente (bloco da folha) ---------------- */
function ClienteGrupo({
	nome,
	lista,
	onAbrir,
	onDespachar,
	onCancelar,
	onExcluir,
}: {
	nome: string;
	lista: Venda[];
	onAbrir: (v: Venda) => void;
	onDespachar: (v: Venda) => void;
	onCancelar: (v: Venda) => void;
	onExcluir: (v: Venda) => void;
}) {
	const ceasa = isCeasa(nome);
	const itensAtivos = lista
		.filter((v) => v.status !== 'CANCELADA')
		.flatMap((v) => v.itens);
	const { bj, cx } = somaUnidades(itensAtivos);

	return (
		<Card
			className={`border-l-4 p-0 shadow-sm ${
				ceasa ? 'border-l-amber-500' : 'border-l-emerald-500'
			}`}
		>
			<div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
				<div className="flex items-center gap-2">
					{ceasa ? (
						<MapPin className="h-4 w-4 text-amber-600" />
					) : (
						<User className="h-4 w-4 text-emerald-600" />
					)}
					<h3 className="text-base font-semibold">{nome}</h3>
				</div>
				<div className="flex items-center gap-2 text-sm font-medium">
					{bj > 0 && (
						<Badge className="border-none bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
							{nf(bj)} BJ
						</Badge>
					)}
					{cx > 0 && (
						<Badge className="border-none bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300">
							{nf(cx)} CX
						</Badge>
					)}
				</div>
			</div>
			<div className="divide-y">
				{lista.map((v) => (
					<PedidoLinha
						key={v.id}
						venda={v}
						onAbrir={() => onAbrir(v)}
						onDespachar={onDespachar}
						onCancelar={onCancelar}
						onExcluir={onExcluir}
					/>
				))}
			</div>
		</Card>
	);
}

function PedidoLinha({
	venda,
	onAbrir,
	onDespachar,
	onCancelar,
	onExcluir,
	nomeCliente,
}: {
	venda: Venda;
	onAbrir: () => void;
	onDespachar: (v: Venda) => void;
	onCancelar: (v: Venda) => void;
	onExcluir: (v: Venda) => void;
	/** mostra cliente + data acima dos itens — usado na visão "Todos os
	 * pedidos", onde a linha não está agrupada por cliente */
	nomeCliente?: string;
}) {
	const meta = STATUS_META[venda.status];
	const StatusIcon = meta.icon;
	const cancelada = venda.status === 'CANCELADA';

	return (
		<div
			className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40 ${
				cancelada ? 'opacity-60' : ''
			}`}
		>
			<button
				type="button"
				onClick={onAbrir}
				className="min-w-0 flex-1 text-left"
			>
				{nomeCliente && (
					<div className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
						<User className="h-3.5 w-3.5 text-emerald-600" />
						{nomeCliente}
						<span className="font-normal text-muted-foreground">
							· {fmtDia(toISODate(new Date(venda.dataSaida)))}
						</span>
					</div>
				)}
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
					{venda.itens.length === 0 && (
						<span className="text-muted-foreground">sem itens</span>
					)}
					{venda.itens.map((it, idx) => (
						<span key={it.id} className="inline-flex items-center gap-1">
							<span
								className={`font-semibold ${cancelada ? 'line-through' : ''}`}
							>
								{labelQtd(it)}
							</span>
							<span className="text-muted-foreground">
								{it.produto?.nome ?? ''}
							</span>
							{idx < venda.itens.length - 1 && (
								<span className="text-muted-foreground">·</span>
							)}
						</span>
					))}
				</div>
				<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
					<Badge className={`gap-1 border-none ${meta.cls}`}>
						<StatusIcon className="h-3 w-3" />
						{meta.label}
					</Badge>
					{venda.localVenda && (
						<span className="flex items-center gap-1">
							<MapPin className="h-3 w-3" /> {venda.localVenda}
						</span>
					)}
					{Number(venda.valorEstimado) > 0 && (
						<span>{formatCurrency(Number(venda.valorEstimado))}</span>
					)}
					<span className="flex items-center gap-1">
						<Hash className="h-3 w-3" /> {venda.id.slice(0, 8).toUpperCase()}
					</span>
				</div>
			</button>
			<div className="flex shrink-0 gap-1">
				{venda.status === 'RASCUNHO' && (
					<Button
						size="sm"
						variant="outline"
						className="gap-1"
						onClick={() => onDespachar(venda)}
						data-tutorial="vendas-despachar"
					>
						<Send className="h-3.5 w-3.5" /> Despachar
					</Button>
				)}
				{(venda.status === 'RASCUNHO' || venda.status === 'DESPACHADA') && (
					<Button
						size="sm"
						variant="ghost"
						className="gap-1 text-muted-foreground hover:text-rose-600"
						onClick={() => onCancelar(venda)}
					>
						<XCircle className="h-3.5 w-3.5" />
					</Button>
				)}
				{cancelada && (
					<Button
						size="sm"
						variant="ghost"
						className="gap-1 text-muted-foreground hover:text-rose-600"
						title="Excluir pedido cancelado"
						onClick={() => onExcluir(venda)}
					>
						<Trash2 className="h-3.5 w-3.5" />
					</Button>
				)}
			</div>
		</div>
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
	icon: typeof ShoppingCart;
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

/* ---------------- Detalhe do pedido ---------------- */
function DetalheVenda({
	venda,
	onVoltar,
	onDespachar,
	onCancelar,
	onExcluir,
	onEditarData,
}: {
	venda: Venda;
	onVoltar: () => void;
	onDespachar: (v: Venda) => void;
	onCancelar: (v: Venda) => void;
	onExcluir: (v: Venda) => void;
	onEditarData: (v: Venda, novaDataIso: string) => Promise<boolean>;
}) {
	const meta = STATUS_META[venda.status];
	const { bj, cx, kg } = somaUnidades(venda.itens);
	const idCurto = venda.id.slice(0, 8).toUpperCase();
	const podeEditarData =
		venda.status === 'RASCUNHO' || venda.status === 'DESPACHADA';
	const [dataOpen, setDataOpen] = useState(false);
	const [novaData, setNovaData] = useState(() =>
		toISODate(new Date(venda.dataSaida)),
	);
	const [salvandoData, setSalvandoData] = useState(false);

	const salvarData = async () => {
		if (!novaData) {
			toast.error('Escolha uma data');
			return;
		}
		setSalvandoData(true);
		const ok = await onEditarData(venda, novaData);
		setSalvandoData(false);
		if (ok) setDataOpen(false);
	};
	const resumo = [
		bj > 0 ? `${nf(bj)} BJ` : null,
		cx > 0 ? `${nf(cx)} CX` : null,
		kg > 0 ? `${nf(kg, 1)} kg` : null,
	]
		.filter(Boolean)
		.join(' · ');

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
								{venda.cliente?.nome ?? 'Pedido'}
							</h2>
							<Badge className={`gap-1.5 border-none ${meta.cls}`}>
								<span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
								{meta.label}
							</Badge>
						</div>
						<p className="flex items-center gap-1 text-xs text-muted-foreground">
							<Hash className="h-3 w-3" /> {idCurto} ·{' '}
							{fmtData(venda.dataSaida)}
						</p>
					</div>
				</div>
				<div className="flex gap-2">
					<Button
						variant="outline"
						className="gap-2"
						onClick={() => window.open(`/api/vendas/${venda.id}/pdf`, '_blank')}
					>
						<FileText className="h-4 w-4" /> Gerar PDF
					</Button>
					{podeEditarData && (
						<Button
							variant="outline"
							className="gap-2"
							onClick={() => {
								setNovaData(toISODate(new Date(venda.dataSaida)));
								setDataOpen(true);
							}}
						>
							<Calendar className="h-4 w-4" /> Alterar data
						</Button>
					)}
					{venda.status === 'RASCUNHO' && (
						<Button
							className="gap-2 bg-sky-600 hover:bg-sky-700"
							onClick={() => onDespachar(venda)}
						>
							<Send className="h-4 w-4" /> Despachar
						</Button>
					)}
					{(venda.status === 'RASCUNHO' || venda.status === 'DESPACHADA') && (
						<Button
							variant="outline"
							className="gap-2 text-rose-600 hover:text-rose-700"
							onClick={() => onCancelar(venda)}
						>
							<XCircle className="h-4 w-4" /> Cancelar
						</Button>
					)}
					{venda.status === 'CANCELADA' && (
						<Button
							variant="outline"
							className="gap-2 text-rose-600 hover:text-rose-700"
							onClick={() => onExcluir(venda)}
						>
							<Trash2 className="h-4 w-4" /> Excluir
						</Button>
					)}
				</div>
			</div>

			{/* Infos */}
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
					label="Fatura financeira"
					value={venda.faturaId ? 'Vinculada a uma fatura' : 'Sem fatura'}
				/>
			</div>

			{/* Itens */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<ClipboardList className="h-4 w-4 text-muted-foreground" />
						Itens do pedido
					</CardTitle>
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

			<SecaoEmissaoFiscal venda={venda} />

			{/* Observações */}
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

			{/* Dialog: alterar a data do pedido */}
			<Dialog open={dataOpen} onOpenChange={setDataOpen}>
				<DialogContent className="sm:max-w-[380px]">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Calendar className="h-5 w-5 text-emerald-600" />
							Alterar data do pedido
						</DialogTitle>
						<DialogDescription>
							Corrige a data de saída deste pedido. Ele passa a aparecer na
							folha do novo dia.
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-1.5">
						<Label>Data de saída</Label>
						<Input
							type="date"
							value={novaData}
							onChange={(e) => setNovaData(e.target.value)}
						/>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setDataOpen(false)}>
							Cancelar
						</Button>
						<Button onClick={salvarData} disabled={salvandoData}>
							{salvandoData ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								'Salvar'
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

function SecaoEmissaoFiscal({ venda }: { venda: Venda }) {
	const [form, setForm] = useState<NfeForm>(() => getInitialNfeFormFromVenda(venda));
	const [emissaoAtiva, setEmissaoAtiva] = useState(
		() => !venda.emissaoNfeDesativada,
	);
	const [alterandoPreferencia, setAlterandoPreferencia] = useState(false);
	const [emitindo, setEmitindo] = useState(false);
	const [historico, setHistorico] = useState<NfeEmitida[]>([]);

	const carregarHistorico = useCallback(async () => {
		const res = await fetch(
			`/api/gerencia-system/fiscal/nfes-emitidas?pedidoId=${encodeURIComponent(venda.id)}`,
		);
		if (res.ok) setHistorico((await res.json()) as NfeEmitida[]);
	}, [venda.id]);

	useEffect(() => {
		setForm(getInitialNfeFormFromVenda(venda));
		setEmissaoAtiva(!venda.emissaoNfeDesativada);
		void carregarHistorico();
	}, [venda, carregarHistorico]);

	const alterarEmissao = async (ativa: boolean) => {
		setEmissaoAtiva(ativa);
		setAlterandoPreferencia(true);
		try {
			const res = await fetch('/api/gerencia-system/fiscal/emitir-nfe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					pedidoId: venda.id,
					desativarEmissao: !ativa,
					reativarEmissao: ativa,
					descricaoEmissao: form.informacoesAdicionais,
				}),
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				setEmissaoAtiva(!ativa);
				toast.error(data.error || 'Não foi possível atualizar a emissão deste pedido');
				return;
			}
			toast.success(ativa ? 'Emissão de NFe reativada' : 'Emissão de NFe desativada');
		} finally {
			setAlterandoPreferencia(false);
		}
	};

	const emitir = async () => {
		if (form.tipoOperacao !== 'Saida') {
			toast.error('Pedidos de venda só podem emitir NFe de saída');
			return;
		}
		if (!form.cliente.nome || !form.cliente.cpfCnpj) {
			toast.error('Preencha o nome e o CPF/CNPJ do cliente antes de emitir');
			return;
		}
		setEmitindo(true);
		try {
			const res = await fetch('/api/gerencia-system/fiscal/emitir-nfe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ pedidoId: venda.id, tipoOperacao: 'Saida', nfeForm: form }),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(data.error || 'Não foi possível emitir a NFe');
				await carregarHistorico();
				return;
			}
			toast.success(
				data.status === 'autorizada'
					? `NFe ${data.numero ?? ''} autorizada pela SEFAZ`
					: 'NFe enviada; ainda em processamento na SEFAZ',
			);
			await carregarHistorico();
		} finally {
			setEmitindo(false);
		}
	};

	return (
		<Card>
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-2 text-sm">
					<FileCheck2 className="h-4 w-4 text-emerald-600" />
					Emissão fiscal (eNotas)
				</CardTitle>
				<CardDescription className="text-xs">
					A NFe é vinculada a este pedido e não cria nem altera faturas financeiras.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{venda.status === 'CANCELADA' ? (
					<div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
						Pedidos cancelados não podem emitir NFe.
					</div>
				) : (
					<>
						<label className="flex items-center gap-2 text-sm font-medium">
							<input
								type="checkbox"
								checked={emissaoAtiva}
								disabled={alterandoPreferencia}
								onChange={(event) => void alterarEmissao(event.target.checked)}
							/>
							Emitir NFe para este pedido
						</label>
						{!emissaoAtiva ? (
							<p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
								A emissão está desativada para este pedido. Marque a opção acima para reativá-la.
							</p>
						) : (
							<NfeFormSection
								form={form}
								onChange={setForm}
								onEmitir={emitir}
								loading={emitindo}
								tipoOperacao="Saida"
							/>
						)}
					</>
				)}

				<div className="space-y-2 border-t pt-4">
					<p className="text-xs font-medium text-muted-foreground">Histórico desta venda</p>
					{historico.length === 0 ? (
						<p className="text-sm text-muted-foreground">Nenhuma NFe registrada para este pedido.</p>
					) : (
						<div className="space-y-2">
							{historico.map((nfe) => (
								<div key={nfe.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
									<div>
										<span className="font-medium">{nfe.chaveReferenciada ? 'Devolução' : 'NFe'} {nfe.numero} / série {nfe.serie}</span>
										<span className="ml-2 text-xs text-muted-foreground">{fmtData(nfe.dataEmissao)} · {nfe.status}</span>
										{nfe.status === 'rejeitada' && nfe.motivoStatus && (
											<p className="mt-0.5 text-xs text-rose-600">{nfe.motivoStatus}</p>
										)}
									</div>
									<div className="flex items-center gap-3">
										{nfe.xmlUrl && (
											<a className="text-xs font-medium text-emerald-700 underline" href={nfe.xmlUrl} target="_blank" rel="noreferrer">
												XML
											</a>
										)}
										{nfe.pdfUrl && (
											<a className="text-xs font-medium text-emerald-700 underline" href={nfe.pdfUrl} target="_blank" rel="noreferrer">
												PDF
											</a>
										)}
										{nfe.status === 'autorizada' && nfe.tipoOperacao === 'Saida' && (
											<DevolverNfeButton
												nfeId={nfe.id}
												numero={nfe.numero}
												serie={nfe.serie}
												onDevolvida={() => void carregarHistorico()}
											/>
										)}
										{nfe.status === 'autorizada' && (
											<CancelarNfeButton
												nfeId={nfe.id}
												numero={nfe.numero}
												serie={nfe.serie}
												onCancelada={() => void carregarHistorico()}
											/>
										)}
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	);
}

/* ---------------- Novo pedido (dialog) ---------------- */
const PESOS_BJ = ['500', '400', '300', '250', '1000'];

function NovaVendaDialog({
	open,
	onOpenChange,
	dia,
	clientes,
	produtos,
	estoque,
	onSaved,
	clienteIdInicial,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	dia: string;
	clientes: Cliente[];
	produtos: Produto[];
	estoque: EstoqueItem[];
	onSaved: () => void;
	/** pré-seleciona um cliente ao abrir (fluxo "novo pedido por cliente") */
	clienteIdInicial?: string;
}) {
	const [clienteId, setClienteId] = useState('');
	const [dataPedido, setDataPedido] = useState(dia);
	const [linhas, setLinhas] = useState<LinhaNova[]>([novaLinhaNova()]);
	const [saving, setSaving] = useState(false);
	const tiposBandejaQuery = useQuery<TipoBandeja[]>({
		queryKey: ['agro', 'tipos-bandeja'],
		queryFn: async () => {
			const res = await fetch('/api/tipos-bandeja');
			return res.ok ? (await res.json()) as TipoBandeja[] : [];
		},
	});
	const tiposBandeja = tiposBandejaQuery.data ?? [];

	// Ao (re)abrir, aplica o cliente pré-selecionado e a data da tela.
	useEffect(() => {
		if (!open) return;
		setClienteId(clienteIdInicial ?? '');
		setDataPedido(dia);
	}, [open, clienteIdInicial, dia]);

	const dispById = useMemo(
		() => new Map(estoque.map((e) => [e.produtoId, e])),
		[estoque],
	);
	const prodById = useMemo(
		() => new Map(produtos.map((p) => [p.id, p])),
		[produtos],
	);

	// deriva kg da linha (mesma regra do servidor)
	const kgLinha = (l: LinhaNova) => {
		const q = Number(l.quantidade) || 0;
		if (l.unidade === 'BJ') return q * ((Number(l.pesoBandejaG) || 0) / 1000);
		if (l.unidade === 'CX')
			return q * (Number(prodById.get(l.produtoId)?.fatorConversao) || 0);
		return q;
	};

	const total = useMemo(
		() =>
			linhas.reduce(
				(acc, l) => acc + (Number(l.quantidade) || 0) * (Number(l.preco) || 0),
				0,
			),
		[linhas],
	);

	const setLinha = (i: number, patch: Partial<LinhaNova>) => {
		setLinhas((prev) =>
			prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
		);
	};
	const addLinha = () => setLinhas((prev) => [...prev, novaLinhaNova()]);
	const removeLinha = (i: number) =>
		setLinhas((prev) => prev.filter((_, idx) => idx !== i));

	const reset = () => {
		setClienteId('');
		setDataPedido(dia);
		setLinhas([novaLinhaNova()]);
	};

	const salvar = async () => {
		const itens = linhas
			.filter((l) => l.produtoId && Number(l.quantidade) > 0)
			.map((l) => ({
				produtoId: l.produtoId,
				unidade: l.unidade,
				quantidade: Number(l.quantidade),
					...(l.unidade === 'BJ'
					? { pesoBandejaG: Number(l.pesoBandejaG) || 0, ...(l.tipoBandejaId ? { tipoBandejaId: l.tipoBandejaId } : {}) }
					: {}),
				precoUnitarioEstimado: Number(l.preco) || 0,
			}));
		if (!clienteId) {
			toast.error('Selecione o cliente');
			return;
		}
		const dataSaidaLocal = new Date(`${dataPedido}T12:00:00`);
		if (!dataPedido || Number.isNaN(dataSaidaLocal.getTime())) {
			toast.error('Informe uma data válida para o pedido');
			return;
		}
		if (itens.length === 0) {
			toast.error('Adicione ao menos um item com quantidade');
			return;
		}
		if (
			itens.some(
				(it) =>
					it.unidade === 'BJ' && !(it.pesoBandejaG && it.pesoBandejaG > 0),
			)
		) {
			toast.error('Informe o peso da bandeja (g) nas linhas em BJ');
			return;
		}
		setSaving(true);
		try {
			// Meio-dia evita que a data escolhida vire o dia por causa do fuso horário.
			const dataSaida = dataSaidaLocal.toISOString();
			const res = await fetch('/api/vendas', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ clienteId, dataSaida, itens }),
			});
			if (res.ok) {
				toast.success('Pedido lançado');
				reset();
				onOpenChange(false);
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao lançar pedido');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-[720px]">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<ShoppingCart className="h-5 w-5 text-emerald-600" />
						Novo pedido — {dataPedido ? fmtDia(dataPedido) : 'sem data'}
					</DialogTitle>
					<DialogDescription>
						Cria um rascunho. O estoque só baixa quando você despachar.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label htmlFor="data-pedido">Data do pedido</Label>
						<Input
							id="data-pedido"
							type="date"
							value={dataPedido}
							onChange={(e) => setDataPedido(e.target.value)}
							required
						/>
					</div>
					<div className="grid gap-1.5">
						<Label>Cliente</Label>
						<Select value={clienteId} onValueChange={setClienteId}>
							<SelectTrigger>
								<SelectValue placeholder="Selecione o cliente (ou CEASA)" />
							</SelectTrigger>
							<SelectContent>
								{clientes.map((c) => (
									<SelectItem key={c.id} value={c.id}>
										{c.codigo ? `Cliente ${c.codigo} — ` : ''}{c.nome}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="grid gap-2">
						<Label>Itens</Label>
						{linhas.some(
							(l) =>
								l.produtoId &&
								(!dispById.get(l.produtoId) ||
									kgLinha(l) > (dispById.get(l.produtoId)?.kgDisponivel ?? 0)),
						) && (
							<div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
								Pedido pode ser lançado normalmente — o estoque só é baixado no{' '}
								<strong>despacho</strong>. Itens sem beneficiamento suficiente
								vão travar o despacho até haver saldo (ou até você confirmar a
								venda no susto).
							</div>
						)}
						{linhas.map((l, i) => {
							const disp = dispById.get(l.produtoId);
							const kg = kgLinha(l);
							const excede = disp != null && kg > disp.kgDisponivel;
							return (
								<div key={l.id} className="rounded-lg border p-2.5">
									<div className="grid grid-cols-[1fr_86px_92px] items-end gap-2">
										<div className="grid gap-1">
											<Label className="text-[11px] text-muted-foreground">
												Produto
											</Label>
											<Select
												value={l.produtoId}
												onValueChange={(v) => setLinha(i, { produtoId: v })}
											>
												<SelectTrigger>
													<SelectValue placeholder="Produto" />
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
										<div className="grid gap-1">
											<Label className="text-[11px] text-muted-foreground">
												Unidade
											</Label>
											<Select
												value={l.unidade}
												onValueChange={(v) =>
													setLinha(i, { unidade: v as Unidade })
												}
											>
												<SelectTrigger>
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="BJ">BJ (bandeja)</SelectItem>
													<SelectItem value="CX">CX (caixa)</SelectItem>
													<SelectItem value="kg">kg</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div className="grid gap-1">
											<Label className="text-[11px] text-muted-foreground">
												Qtd
											</Label>
											<Input
												type="number"
												min={0}
												placeholder={l.unidade}
												value={l.quantidade}
												onChange={(e) =>
													setLinha(i, { quantidade: e.target.value })
												}
											/>
										</div>
									</div>
					<div className="mt-2 grid grid-cols-[1fr_92px_32px] items-end gap-2">
						{l.unidade === 'BJ' ? (
							<div className="grid gap-2">
								<div className="grid gap-1">
									<Label className="text-[11px] text-muted-foreground">Tipo de bandeja</Label>
									<Select value={l.tipoBandejaId || 'manual'} onValueChange={(v) => {
										const tipo = tiposBandeja.find((t) => t.id === v);
										setLinha(i, { tipoBandejaId: v === 'manual' ? '' : v, ...(tipo ? { pesoBandejaG: String(tipo.pesoBandejaG) } : {}) });
									}}>
										<SelectTrigger><SelectValue placeholder="Cadastrar pelo beneficiamento" /></SelectTrigger>
										<SelectContent><SelectItem value="manual">Ainda não cadastrada</SelectItem>{tiposBandeja.map((t) => <SelectItem key={t.id} value={t.id}>Bandeja {t.codigo} — {t.nome} {t.pesoBandejaG}g</SelectItem>)}</SelectContent>
									</Select>
								</div>
								<div className="grid gap-1">
									<Label className="text-[11px] text-muted-foreground">
													Peso da bandeja (g)
												</Label>
												<Select
													value={l.pesoBandejaG}
													onValueChange={(v) =>
														setLinha(i, { pesoBandejaG: v })
													}
												>
													<SelectTrigger>
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														{PESOS_BJ.map((p) => (
															<SelectItem key={p} value={p}>
																{p}g
															</SelectItem>
														))}
													</SelectContent>
									</Select>
								</div>
							</div>
										) : (
											<div className="grid gap-1">
												<Label className="text-[11px] text-muted-foreground">
													Equivale
												</Label>
												<div className="flex h-9 items-center text-sm text-muted-foreground">
													{nf(kg, 1)} kg
												</div>
											</div>
										)}
										<div className="grid gap-1">
											<Label className="text-[11px] text-muted-foreground">
												R$/{l.unidade}
											</Label>
											<Input
												type="number"
												min={0}
												placeholder="0,00"
												value={l.preco}
												onChange={(e) => setLinha(i, { preco: e.target.value })}
											/>
										</div>
										<Button
											size="icon"
											variant="ghost"
											disabled={linhas.length === 1}
											onClick={() => removeLinha(i)}
											className="mb-0.5"
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</div>
									{l.produtoId && (
										<p
											className={`mt-1.5 text-[11px] ${
												excede
													? 'text-rose-600'
													: disp
														? 'text-emerald-600 dark:text-emerald-400'
														: 'text-amber-600 dark:text-amber-400'
											}`}
										>
											{l.unidade === 'BJ' && `Equivale a ${nf(kg, 1)} kg · `}
											{disp
												? `Disponível beneficiado: ${nf(disp.kgDisponivel, 1)} kg${
														excede ? ' — excede!' : ''
													}`
												: 'Sem beneficiamento — despacho vai pedir confirmação'}
										</p>
									)}
								</div>
							);
						})}
						<Button
							variant="outline"
							size="sm"
							className="w-fit gap-1"
							onClick={addLinha}
						>
							<Plus className="h-3.5 w-3.5" />
							Adicionar item
						</Button>
					</div>

					<p className="text-right text-sm">
						Total estimado:{' '}
						<span className="font-semibold">{formatCurrency(total)}</span>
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
							'Lançar pedido'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/* ---------------- Impressão da folha "PEDIDOS DO DIA" ---------------- */
function imprimirFolha({
	dia,
	grupos,
	totais,
	rodape,
	resumoProdutos,
}: {
	dia: string;
	grupos: { nome: string; lista: Venda[] }[];
	totais: { bj: number; cx: number };
	rodape: RodapeDia;
	resumoProdutos: { nome: string; bj: number; cx: number; kg: number }[];
}) {
	const esc = (s: string) =>
		s.replace(/[&<>]/g, (c) =>
			c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;',
		);

	const resumoHtml = resumoProdutos.length
		? `<div class="resumo">
			<h2>Total por produto</h2>
			<table>
				<tr><th>Produto</th><th>BJ</th><th>CX</th><th>kg</th></tr>
				${resumoProdutos
					.map(
						(r) =>
							`<tr><td class="nome">${esc(r.nome)}</td><td>${
								r.bj > 0 ? nf(r.bj) : ''
							}</td><td>${r.cx > 0 ? nf(r.cx) : ''}</td><td>${
								r.kg > 0 ? nf(r.kg, 1) : ''
							}</td></tr>`,
					)
					.join('')}
			</table>
		</div>`
		: '';

	const blocos = grupos
		.map((g) => {
			const ativos = g.lista.filter((v) => v.status !== 'CANCELADA');
			const itens = ativos.flatMap((v) => v.itens);
			if (itens.length === 0) return '';
			const { bj, cx } = somaUnidades(itens);
			const sub = [bj > 0 ? `${nf(bj)} BJ` : '', cx > 0 ? `${nf(cx)} CX` : '']
				.filter(Boolean)
				.join(' + ');
			const linhas = itens
				.map(
					(it) =>
						`<div class="linha"><span>${esc(labelQtd(it))} ${esc(
							it.produto?.nome ?? '',
						)}</span></div>`,
				)
				.join('');
			return `<div class="bloco ${isCeasa(g.nome) ? 'ceasa' : ''}">
				<div class="bloco-head"><strong>${esc(g.nome)}</strong><span>${esc(sub)}</span></div>
				${linhas}
			</div>`;
		})
		.join('');

	const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
	<title>Pedidos do dia ${esc(fmtDia(dia))}</title>
	<style>
		* { box-sizing: border-box; }
		body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 24px; }
		h1 { text-align: center; font-size: 18px; margin: 0 0 2px; }
		.total { text-align: center; font-size: 15px; font-weight: bold; margin-bottom: 16px; }
		.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; }
		.bloco { border: 1px solid #999; border-radius: 6px; padding: 8px 10px; break-inside: avoid; }
		.bloco.ceasa { border-color: #b8860b; background: #fffdf5; }
		.bloco-head { display: flex; justify-content: space-between; align-items: baseline;
			border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-bottom: 4px; font-size: 14px; }
		.linha { font-size: 13px; padding: 1px 0; }
		.linha span { font-weight: 600; }
		.rodape { margin-top: 22px; border-top: 1px solid #333; padding-top: 10px; font-size: 14px; }
		.rodape div { margin: 6px 0; }
		.rodape b { display: inline-block; min-width: 130px; }
		.resumo { margin-top: 20px; break-inside: avoid; }
		.resumo h2 { font-size: 14px; margin: 0 0 6px; }
		.resumo table { border-collapse: collapse; width: 60%; }
		.resumo th, .resumo td { border: 1px solid #999; padding: 4px 8px; font-size: 13px; text-align: right; }
		.resumo th:first-child, .resumo td.nome { text-align: left; }
		.resumo th { background: #eef7ee; }
		@media print { body { margin: 12mm; } }
	</style></head><body>
		<h1>PEDIDOS DO DIA — ${esc(fmtDia(dia))}</h1>
		<div class="total">Total: ${nf(totais.bj)} BJ${
			totais.cx > 0 ? ` + ${nf(totais.cx)} CX` : ''
		}</div>
		<div class="grid">${blocos || '<p>Sem pedidos.</p>'}</div>
		${resumoHtml}
		<div class="rodape">
			<div><b>Câmara Fria:</b> ${esc(rodape.camaraFria || '')}</div>
			<div><b>Percas:</b> ${esc(rodape.percas || '')}</div>
			<div><b>Toco e Miúdas:</b> ${esc(rodape.tocoMiudas || '')}</div>
		</div>
	</body></html>`;

	const win = window.open('', '_blank', 'width=900,height=1000');
	if (!win) {
		toast.error('Permita pop-ups para imprimir a folha');
		return;
	}
	win.document.write(html);
	win.document.close();
	win.focus();
	setTimeout(() => win.print(), 300);
}
