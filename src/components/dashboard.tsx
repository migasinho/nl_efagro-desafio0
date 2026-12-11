'use client';

import {
	addDays,
	addMonths,
	differenceInDays,
	endOfWeek,
	format,
	startOfMonth,
	startOfWeek,
	startOfYear,
	subDays,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	BarChart3,
	CalendarDays,
	DollarSign,
	MapPin,
	Package,
	PiggyBank,
	ShieldAlert,
	ShoppingCart,
	Target,
	TrendingDown,
	TrendingUp,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts';
import {
	type Custo,
	type Pedido,
	type Perda,
	type Produto,
	useEstoque,
} from '@/components/estoque-context';
import { SetupChecklist } from '@/components/setup-checklist';
import { SystemMap } from '@/components/system-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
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
import { formatCurrency } from '@/lib/utils';

interface VendaProduto {
	produtoId: string;
	nome: string;
	quantidade: number;
	receita: number;
}

const LOCAIS_VENDA = [
	{ value: 'todos', label: 'Todos os locais' },
	{ value: 'Mercado Livre', label: 'Mercado Livre' },
	{ value: 'Shopee', label: 'Shopee' },
	{ value: 'Instagram', label: 'Instagram' },
	{ value: 'WhatsApp', label: 'WhatsApp' },
	{ value: 'Wpp/Tráfego pago', label: 'Wpp/Tráfego pago' },
	{ value: 'Venda Loja', label: 'Venda Loja' },
];

export function Dashboard() {
	const { produtos, pedidos, perdas, custos, permissoesUsuario } = useEstoque();
	const [periodo, setPeriodo] = useState<string>('este-mes');
	const [localVenda, setLocalVenda] = useState<string>('todos');
	const [dateRange, setDateRange] = useState<DateRange | undefined>({
		from: startOfMonth(new Date()),
		to: new Date(),
	});
	const [customDateOpen, setCustomDateOpen] = useState(false);

	const getTotalQuantity = useCallback((produto: Produto) => {
		if (!produto || !Array.isArray(produto.variations)) {
			return 0;
		}
		return produto.variations.reduce(
			(acc, v) => acc + (Number(v.quantidade) || 0),
			0,
		);
	}, []);

	const filterByPeriod = <
		T extends {
			dataPedido?: string;
			dataPerda?: string;
			dataVencimento?: string;
		},
	>(
		items: T[],
		dateField: keyof T,
	): T[] => {
		if (periodo === 'todos') return items;
		const now = new Date();
		let startDate: Date;
		let endDate: Date = new Date();
		endDate.setHours(23, 59, 59, 999);

		switch (periodo) {
			case 'hoje':
				startDate = new Date(now);
				startDate.setHours(0, 0, 0, 0);
				break;
			case 'semana':
				startDate = startOfWeek(now, { locale: ptBR });
				endDate = endOfWeek(now, { locale: ptBR });
				break;
			case 'este-mes':
				startDate = startOfMonth(now);
				break;
			case 'ultimos-7-dias':
				startDate = subDays(now, 7);
				break;
			case 'ultimos-30-dias':
				startDate = subDays(now, 30);
				break;
			case 'este-ano':
				startDate = startOfYear(now);
				break;
			case 'personalizado':
				if (!dateRange?.from) return [];
				startDate = dateRange.from;
				endDate = dateRange.to || dateRange.from;
				endDate.setHours(23, 59, 59, 999);
				break;
			default:
				return items;
		}

		if (periodo !== 'personalizado') {
			startDate.setHours(0, 0, 0, 0);
		}

		return items.filter((item) => {
			const itemDateValue = item[dateField];
			if (typeof itemDateValue !== 'string') {
				return false;
			}

			// Converter a string ISO para uma data no timezone local
			const itemDateFull = new Date(itemDateValue);
			if (Number.isNaN(itemDateFull.getTime())) {
				return false;
			}

			// Extrair dia, mês e ano da data convertida para o timezone local
			const year = itemDateFull.getFullYear();
			const month = itemDateFull.getMonth();
			const day = itemDateFull.getDate();

			// Criar uma data no timezone local com apenas dia/mês/ano (sem hora)
			const itemDate = new Date(year, month, day);
			itemDate.setHours(0, 0, 0, 0);

			// Compara as datas corretamente (ambas normalizadas para início do dia)
			return itemDate >= startDate && itemDate <= endDate;
		});
	};

	const filterByLocalVenda = (pedidos: Pedido[]): Pedido[] => {
		if (localVenda === 'todos') return pedidos;
		return pedidos.filter((pedido) => pedido.ParametroVenda === localVenda);
	};

	// ---- CÁLCULOS E MÉTRICAS POR PERÍODO E LOCAL DE VENDA ----
	const {
		receitaBruta,
		receitaLiquida,
		custoProdutosVendidos,
		totalCustos,
		totalPerdas,
		lucrobruto,
		lucroLiquido,
		pedidosNoPeriodo,
		ticketMedio,
		itensVendidos,
		produtosMaisVendidos,
		custosPorCategoria,
		perdasPorMotivo,
		vendasPorLocal,
		vendasGraficoEvolucao,
		graficoLabel,
		graficoTitulo,
		vendasPorCategoria,
	} = useMemo(() => {
		const pedidosFiltrados = filterByPeriod<Pedido>(pedidos, 'dataPedido');
		const pedidosFiltradosPorLocal = filterByLocalVenda(pedidosFiltrados);
		const perdasFiltradas = filterByPeriod<Perda>(perdas, 'dataPerda');
		const custosFiltrados = filterByPeriod<Custo>(custos, 'dataVencimento');

		const pedidosConcluidos = pedidosFiltradosPorLocal.filter(
			(p) => p.status === 'concluido',
		);

		// 1. Receita Bruta (total_bruto - valor cheio sem descontar taxas)
		const receitaBruta = pedidosConcluidos.reduce(
			(acc, p) => acc + Number((p as any).total_bruto || p.total || 0),
			0,
		);

		// 2. Receita Líquida (total - valor real que entra após taxas)
		const receitaLiquida = pedidosConcluidos.reduce(
			(acc, p) => acc + Number(p.total || 0),
			0,
		);

		// 3. Custo dos Produtos Vendidos (CMV)
		const custoProdutosVendidos = pedidosConcluidos.reduce(
			(acc, p) => acc + Number((p as any).total_custo || 0),
			0,
		);

		// 4. Custos Operacionais e Perdas
		const totalCustos = custosFiltrados.reduce(
			(acc, c) => acc + Number(c.valor || 0),
			0,
		);
		const totalPerdas = perdasFiltradas.reduce(
			(acc, p) => acc + Number(p.valorTotal || 0),
			0,
		);

		// 5. DUAS MÉTRICAS DE LUCRO:
		// Lucro Bruto = Receita Líquida - Custo dos Produtos (mostra a rentabilidade após taxas e custo dos produtos)
		const lucrobruto = receitaLiquida - custoProdutosVendidos;

		// Lucro Líquido = Receita Líquida - (Custo dos Produtos + Custos Operacionais + Perdas)
		const lucroLiquido =
			receitaLiquida - (custoProdutosVendidos + totalCustos + totalPerdas);

		const pedidosNoPeriodo = pedidosConcluidos.length;
		const ticketMedio =
			pedidosNoPeriodo > 0 ? receitaLiquida / pedidosNoPeriodo : 0;

		const itensVendidos = pedidosConcluidos.reduce(
			(acc, p) => acc + p.produtos.reduce((s, i) => s + i.quantidade, 0),
			0,
		);

		const vendasAgrupadas = pedidosConcluidos
			.flatMap((p) => p.produtos)
			.reduce((acc: VendaProduto[], produto) => {
				const existing = acc.find((p) => p.produtoId === produto.produtoId);
				if (existing) {
					existing.quantidade += produto.quantidade;
					existing.receita += produto.quantidade * produto.preco;
				} else {
					acc.push({
						produtoId: produto.produtoId,
						nome: produto.nome,
						quantidade: produto.quantidade,
						receita: produto.quantidade * produto.preco,
					});
				}
				return acc;
			}, []);

		const produtosMaisVendidos = vendasAgrupadas
			.sort((a, b) => b.receita - a.receita)
			.slice(0, 10);

		const custosPorCategoria = custosFiltrados.reduce(
			(acc, custo) => {
				const categoria = custo.categoria || 'Outros';
				acc[categoria] = (acc[categoria] || 0) + Number(custo.valor);
				return acc;
			},
			{} as Record<string, number>,
		);

		const perdasPorMotivo = perdasFiltradas.reduce(
			(acc, perda) => {
				const motivo = perda.motivo || 'outros';
				acc[motivo] = (acc[motivo] || 0) + Number(perda.valorTotal || 0);
				return acc;
			},
			{} as Record<string, number>,
		);

		// Vendas por local (apenas para pedidos do período, independente do filtro de local)
		const vendasPorLocal = filterByPeriod<Pedido>(pedidos, 'dataPedido')
			.filter((p) => p.status === 'concluido')
			.reduce(
				(acc, pedido) => {
					const local = pedido.ParametroVenda || 'Não informado';
					if (!acc[local]) {
						acc[local] = { quantidade: 0, receita: 0 };
					}
					acc[local].quantidade += 1;
					acc[local].receita += Number(pedido.total || 0);
					return acc;
				},
				{} as Record<string, { quantidade: number; receita: number }>,
			);

		// Vendas por mês (para gráfico de linha)
		const mapaProdutoCategoria = produtos.reduce(
			(acc, p) => {
				acc[p.id] = p.categoria || 'Outros';
				return acc;
			},
			{} as Record<string, string>,
		);

		// Evolução da receita - segue filtros de período e local (igual aos demais)
		const { vendasGraficoEvolucao, graficoLabel, graficoTitulo } = (() => {
			const now = new Date();
			let startDate: Date;
			let endDate: Date = new Date();
			endDate.setHours(23, 59, 59, 999);

			switch (periodo) {
				case 'hoje':
					startDate = new Date(now);
					startDate.setHours(0, 0, 0, 0);
					break;
				case 'semana':
					startDate = startOfWeek(now, { locale: ptBR });
					endDate = endOfWeek(now, { locale: ptBR });
					break;
				case 'este-mes':
					startDate = startOfMonth(now);
					break;
				case 'ultimos-7-dias':
					startDate = subDays(now, 7);
					break;
				case 'ultimos-30-dias':
					startDate = subDays(now, 30);
					break;
				case 'este-ano':
					startDate = startOfYear(now);
					break;
				case 'personalizado':
					if (!dateRange?.from)
						return {
							vendasGraficoEvolucao: [],
							graficoLabel: '',
							graficoTitulo: '',
						};
					startDate = dateRange.from;
					endDate = dateRange.to || dateRange.from;
					endDate.setHours(23, 59, 59, 999);
					break;
				case 'todos':
					startDate = subDays(now, 365);
					break;
				default:
					startDate = subDays(now, 90);
			}

			if (periodo !== 'personalizado') {
				startDate.setHours(0, 0, 0, 0);
			}

			const diasNoPeriodo = differenceInDays(endDate, startDate) + 1;
			const usarGranularidadeDiaria = diasNoPeriodo <= 45;

			const porChave = pedidosConcluidos.reduce(
				(acc, p) => {
					const d = p.dataPedido ? new Date(p.dataPedido) : null;
					if (!d || Number.isNaN(d.getTime())) return acc;
					const chave = usarGranularidadeDiaria
						? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
						: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
					if (!acc[chave]) acc[chave] = { receita: 0, quantidade: 0 };
					acc[chave].receita += Number(p.total || 0);
					acc[chave].quantidade += 1;
					return acc;
				},
				{} as Record<string, { receita: number; quantidade: number }>,
			);

			const dados: Array<{
				dia: string;
				label: string;
				receita: number;
				quantidade: number;
			}> = [];

			if (usarGranularidadeDiaria) {
				let cursor = new Date(
					startDate.getFullYear(),
					startDate.getMonth(),
					startDate.getDate(),
				);
				while (cursor <= endDate) {
					const chave = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
					const d = porChave[chave] || { receita: 0, quantidade: 0 };
					dados.push({
						dia: String(cursor.getDate()),
						label: format(cursor, 'dd/MM'),
						receita: d.receita,
						quantidade: d.quantidade,
					});
					cursor = addDays(cursor, 1);
				}
			} else {
				let cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
				const fim = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
				while (cursor <= fim) {
					const chave = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
					const d = porChave[chave] || { receita: 0, quantidade: 0 };
					dados.push({
						dia: format(cursor, 'MMM', { locale: ptBR }),
						label: format(cursor, 'MMM yyyy', { locale: ptBR }),
						receita: d.receita,
						quantidade: d.quantidade,
					});
					cursor = addMonths(cursor, 1);
				}
			}

			const titulo = usarGranularidadeDiaria
				? 'Evolução Diária da Receita'
				: 'Evolução Mensal da Receita';
			const label = `${format(startDate, 'dd/MM/yyyy')} - ${format(endDate, 'dd/MM/yyyy')}`;

			return {
				vendasGraficoEvolucao: dados,
				graficoLabel: label,
				graficoTitulo: titulo,
			};
		})();

		// Vendas por categoria (produtos do pedido + lookup categoria)
		const vendasPorCategoria = pedidosConcluidos
			.flatMap((p) =>
				p.produtos.map((item) => ({
					produtoId: item.produtoId,
					receita: item.quantidade * item.preco,
					categoria: mapaProdutoCategoria[item.produtoId] || 'Outros',
				})),
			)
			.reduce(
				(acc, item) => {
					acc[item.categoria] = (acc[item.categoria] || 0) + item.receita;
					return acc;
				},
				{} as Record<string, number>,
			);

		return {
			receitaBruta,
			receitaLiquida,
			custoProdutosVendidos,
			totalCustos,
			totalPerdas,
			lucrobruto,
			lucroLiquido,
			pedidosNoPeriodo,
			ticketMedio,
			itensVendidos,
			produtosMaisVendidos,
			custosPorCategoria,
			perdasPorMotivo,
			vendasPorLocal,
			vendasGraficoEvolucao,
			graficoLabel,
			graficoTitulo,
			vendasPorCategoria,
		};
	}, [
		pedidos,
		perdas,
		custos,
		periodo,
		dateRange,
		produtos,
		filterByLocalVenda,
		filterByPeriod,
	]);

	// ---- MÉTRICAS DE ESTOQUE (MEMOIZADAS) ----
	const {
		totalItensEstoque,
		valorTotalEstoque,
		produtosBaixoEstoque,
		valorTotalMateriaPrima,
	} = useMemo(() => {
		const totalItens = produtos.reduce(
			(acc, p) => acc + getTotalQuantity(p),
			0,
		);
		const valorTotal = produtos.reduce(
			(acc, p) => acc + getTotalQuantity(p) * Number(p.preco || 0),
			0,
		);
		const baixoEstoque = produtos.filter((p) => getTotalQuantity(p) < 20);

		const materiaPrima = produtos.reduce((acc, produto) => {
			const valorProduto = (produto.variations || []).reduce((subAcc, v) => {
				const custo = Number(v.custo_materia || 0);
				const qtd = Number(v.quantidade || 0);
				return subAcc + custo * qtd;
			}, 0);
			return acc + valorProduto;
		}, 0);

		return {
			totalItensEstoque: totalItens,
			valorTotalEstoque: valorTotal,
			produtosBaixoEstoque: baixoEstoque,
			valorTotalMateriaPrima: materiaPrima,
		};
	}, [produtos, getTotalQuantity]);

	const handlePeriodChange = (value: string) => {
		setPeriodo(value);
		if (value !== 'personalizado') {
			setDateRange(undefined);
		}
	};

	const formatDateRange = () => {
		if (!dateRange?.from) return 'Selecione o período';
		if (!dateRange.to) return format(dateRange.from, 'dd/MM/yyyy');
		return `${format(dateRange.from, 'dd/MM/yyyy')} - ${format(dateRange.to, 'dd/MM/yyyy')}`;
	};

	return (
		<div className="space-y-3 sm:space-y-4 md:space-y-6 p-3 sm:p-4 md:p-6 w-full min-w-0 overflow-x-hidden max-w-[100vw] pb-[env(safe-area-inset-bottom)]">
			{/* Checklist de configuração para novos usuários */}
			<SetupChecklist />

			{/* CABEÇALHO E FILTROS - Responsivo: stack em mobile, row em desktop */}
			<div className="flex flex-col gap-4 sm:gap-0 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-0.5 sm:space-y-1 min-w-0">
					<h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight truncate bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent dark:from-emerald-400 dark:to-emerald-300">
						Dashboard
					</h2>
					<p className="text-xs sm:text-sm md:text-base text-muted-foreground line-clamp-2 sm:line-clamp-1">
						Visão geral do seu negócio no período e local selecionado
					</p>
				</div>
				<div
					data-tutorial="dashboard-filtros"
					className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:gap-4 min-w-0"
				>
					{/* Filtro de Período */}
					<div className="w-full sm:w-auto">
						<Label
							htmlFor="periodo-filtro"
							className="text-sm font-medium block mb-1"
						>
							Filtrar Período
						</Label>
						<Select value={periodo} onValueChange={handlePeriodChange}>
							<SelectTrigger
								id="periodo-filtro"
								className="w-full min-w-0 sm:w-[160px] md:w-[180px]"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="hoje">Hoje</SelectItem>
								<SelectItem value="semana">Esta Semana</SelectItem>
								<SelectItem value="este-mes">Este Mês</SelectItem>
								<SelectItem value="ultimos-7-dias">Últimos 7 dias</SelectItem>
								<SelectItem value="ultimos-30-dias">Últimos 30 dias</SelectItem>
								<SelectItem value="este-ano">Este Ano</SelectItem>
								<SelectItem value="personalizado">Personalizado</SelectItem>
								<SelectItem value="todos">Todo o período</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Filtro de Local de Venda */}
					<div className="w-full sm:w-auto">
						<Label
							htmlFor="local-venda-filtro"
							className="text-sm font-medium block mb-1"
						>
							Local de Venda
						</Label>
						<Select value={localVenda} onValueChange={setLocalVenda}>
							<SelectTrigger
								id="local-venda-filtro"
								className="w-full min-w-0 sm:w-[160px] md:w-[180px]"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{LOCAIS_VENDA.map((local) => (
									<SelectItem key={local.value} value={local.value}>
										{local.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Período Personalizado */}
					{periodo === 'personalizado' && (
						<div className="w-full sm:w-auto">
							<Label
								htmlFor="date-range"
								className="text-sm font-medium block mb-1"
							>
								Período Personalizado
							</Label>
							<Popover open={customDateOpen} onOpenChange={setCustomDateOpen}>
								<PopoverTrigger asChild>
									<Button
										id="date-range"
										variant={'outline'}
										className="w-full min-w-0 sm:w-[260px] md:w-[280px] justify-start text-left font-normal"
									>
										<CalendarDays className="mr-2 h-4 w-4" />
										{formatDateRange()}
									</Button>
								</PopoverTrigger>
								<PopoverContent
									className="w-auto p-0 max-w-[calc(100vw-2rem)]"
									align="start"
								>
									<CalendarPicker
										initialFocus
										mode="range"
										defaultMonth={dateRange?.from}
										selected={dateRange}
										onSelect={(range) => {
											setDateRange(range);
											if (range?.from && range?.to) {
												setCustomDateOpen(false);
											}
										}}
										numberOfMonths={1}
										locale={ptBR}
									/>
								</PopoverContent>
							</Popover>
						</div>
					)}
				</div>
			</div>

			{/* INDICADOR DE FILTROS ATIVOS */}
			{localVenda !== 'todos' && (
				<div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40">
					<MapPin className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
					<span className="text-sm text-muted-foreground">
						Filtrando por:{' '}
						<span className="font-medium text-foreground">
							{LOCAIS_VENDA.find((l) => l.value === localVenda)?.label}
						</span>
					</span>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setLocalVenda('todos')}
						className="sm:ml-auto h-6 px-2 text-xs self-start sm:self-auto"
					>
						Limpar filtro
					</Button>
				</div>
			)}

			{/* CARDS DE RESUMO FINANCEIRO - Responsivo: 1 col mobile, 2 sm, 4 md, 8 xl */}
			<div
				data-tutorial="dashboard-cards"
				className="grid grid-cols-1 grid-rows-auto sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2 sm:gap-3 md:gap-4"
			>
				<Card className="group border-l-4 border-l-green-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Receita Bruta
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-green-500/10 flex-shrink-0">
							<DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 dark:text-green-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-green-600 dark:text-green-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(receitaBruta)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Venda cheia sem descontar taxas
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-emerald-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Receita Líquida
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-emerald-500/10 flex-shrink-0">
							<DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500 dark:text-emerald-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(receitaLiquida)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Valor real após descontar todas as taxas
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-blue-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Custo dos Produtos
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-blue-500/10 flex-shrink-0">
							<Package className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 dark:text-blue-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-blue-600 dark:text-blue-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(custoProdutosVendidos)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							CMV - Custo da mercadoria vendida
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-orange-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Custos Operacionais
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-orange-500/10 flex-shrink-0">
							<TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500 dark:text-orange-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-orange-600 dark:text-orange-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(totalCustos)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Despesas e custos fixos
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-red-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Perdas
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-red-500/10 flex-shrink-0">
							<ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 dark:text-red-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-red-600 dark:text-red-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(totalPerdas)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Prejuízo com produtos
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-amber-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Custo Matéria-Prima
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-amber-500/10 flex-shrink-0">
							<Package className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500 dark:text-amber-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div className="text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums break-all">
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(valorTotalMateriaPrima, { compact: true })
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Custo total dos materiais em estoque
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-cyan-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Lucro Bruto
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-cyan-500/10 flex-shrink-0">
							<Target className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500 dark:text-cyan-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div
							className={`text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight tabular-nums break-all transition-colors ${lucrobruto >= 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-red-600 dark:text-red-400'}`}
						>
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(lucrobruto)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Receita líquida - Custo dos produtos
						</p>
					</CardContent>
				</Card>

				<Card className="group border-l-4 border-l-emerald-500/90 bg-card/95 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden hover-lift">
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6">
						<CardTitle className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
							Lucro Líquido
						</CardTitle>
						<div className="rounded-md sm:rounded-lg p-1 sm:p-1.5 bg-emerald-500/10 flex-shrink-0">
							<PiggyBank className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500 dark:text-emerald-400" />
						</div>
					</CardHeader>
					<CardContent className="px-4 sm:px-6">
						<div
							className={`text-lg sm:text-xl md:text-2xl xl:text-3xl font-semibold tracking-tight tabular-nums break-all transition-colors ${lucroLiquido >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
						>
							{permissoesUsuario?.dashboard?.canPrice ? (
								formatCurrency(lucroLiquido)
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
							Resultado final após todos os custos
						</p>
					</CardContent>
				</Card>
			</div>

			{/* CARD EXPLICATIVO DAS MÉTRICAS */}
			{permissoesUsuario?.dashboard?.canPrice && (
				<Card
					data-tutorial="dashboard-metricas"
					className="bg-gradient-to-br from-emerald-50/60 to-emerald-50/30 dark:from-emerald-950/20 dark:to-emerald-950/10 border border-emerald-100/80 dark:border-emerald-900/30 shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80"
				>
					<CardHeader>
						<CardTitle className="text-base sm:text-lg flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
							<BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
							Entendendo as Métricas Financeiras
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
							<div className="space-y-2">
								<div className="flex items-start gap-2">
									<div className="w-3 h-3 bg-cyan-500 rounded-full mt-1 flex-shrink-0"></div>
									<div>
										<p className="font-medium">Lucro Bruto</p>
										<p className="text-muted-foreground text-xs">
											Mostra quanto você ganha com as vendas após descontar
											taxas de imposto, taxa da maquininha, taxa de comissão do
											marketplace, frete e custo dos produtos.
										</p>
									</div>
								</div>
							</div>
							<div className="space-y-2">
								<div className="flex items-start gap-2">
									<div className="w-3 h-3 bg-emerald-500 rounded-full mt-1 flex-shrink-0"></div>
									<div>
										<p className="font-medium">Lucro Líquido</p>
										<p className="text-muted-foreground text-xs">
											É o resultado final do seu negócio após descontar todos os
											custos: produtos, despesas operacionais e perdas. É o que
											realmente sobra.
										</p>
									</div>
								</div>
							</div>
						</div>
					</CardContent>
				</Card>
			)}

			<Tabs defaultValue="geral" className="w-full min-w-0">
				<TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 h-auto overflow-x-auto min-w-0 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl p-1">
					<TabsTrigger
						value="geral"
						className="text-xs sm:text-sm px-2 py-2 rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-emerald-900/40 data-[state=active]:text-emerald-700 dark:data-[state=active]:text-emerald-300 data-[state=active]:shadow-sm transition-all duration-200"
					>
						Visão Geral
					</TabsTrigger>
					{permissoesUsuario?.dashboard?.canPrice && (
						<TabsTrigger
							value="vendas"
							className="text-xs sm:text-sm px-2 py-2"
						>
							Análise de Vendas
						</TabsTrigger>
					)}
					{permissoesUsuario?.dashboard?.canPrice && (
						<TabsTrigger
							value="estoque"
							className="text-xs sm:text-sm px-2 py-2"
						>
							Análise de Estoque
						</TabsTrigger>
					)}
					{permissoesUsuario?.dashboard?.canPrice && (
						<TabsTrigger
							value="financeiro"
							className="text-xs sm:text-sm px-2 py-2"
						>
							Análise Financeira
						</TabsTrigger>
					)}
					<TabsTrigger value="mapa" className="text-xs sm:text-sm px-2 py-2">
						Mapa do Sistema
					</TabsTrigger>
				</TabsList>

				<TabsContent value="geral" className="space-y-3 sm:space-y-4 mt-4">
					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80 hover-lift">
							<CardHeader className="pb-3">
								<CardTitle className="flex items-center gap-2 text-base sm:text-lg">
									<ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500" />
									Resumo de Vendas
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Pedidos no período:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{pedidosNoPeriodo}
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Itens vendidos:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{itensVendidos}
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Ticket Médio:
									</span>
									<span className="font-bold text-sm sm:text-base tabular-nums">
										{permissoesUsuario?.dashboard?.canPrice ? (
											formatCurrency(ticketMedio)
										) : (
											<span className="text-muted-foreground">***</span>
										)}
									</span>
								</div>
							</CardContent>
						</Card>

						<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
							<CardHeader className="pb-3">
								<CardTitle className="flex items-center gap-2 text-base sm:text-lg">
									<Package className="h-4 w-4 sm:h-5 sm:w-5" />
									Resumo de Estoque
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Produtos únicos:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{produtos.length}
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Itens em estoque:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{totalItensEstoque}
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Valor em estoque:
									</span>
									<span className="font-bold text-sm sm:text-base break-all tabular-nums">
										{permissoesUsuario?.dashboard?.canPrice ? (
											formatCurrency(valorTotalEstoque)
										) : (
											<span className="text-muted-foreground">***</span>
										)}
									</span>
								</div>
							</CardContent>
						</Card>

						<Card className="md:col-span-2 xl:col-span-1 shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
							<CardHeader className="pb-3">
								<CardTitle className="flex items-center gap-2 text-base sm:text-lg">
									<TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
									Indicadores de Performance
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Margem Bruta %:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{receitaLiquida > 0
											? ((lucrobruto / receitaLiquida) * 100).toFixed(1)
											: 0}
										%
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Margem Líquida %:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{receitaLiquida > 0
											? ((lucroLiquido / receitaLiquida) * 100).toFixed(1)
											: 0}
										%
									</span>
								</div>
								<div className="flex justify-between items-center">
									<span className="text-sm text-muted-foreground">
										Produtos baixo estoque:
									</span>
									<span className="font-bold text-sm sm:text-base">
										{produtosBaixoEstoque.length}
									</span>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Gráfico: Evolução da Receita - segue filtros de período e local */}
					{permissoesUsuario?.dashboard?.canPrice && (
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border border-border/80 rounded-2xl">
							<CardHeader className="bg-gradient-to-r from-emerald-50/40 to-transparent dark:from-emerald-950/20 dark:to-transparent pb-3 border-b border-border/50">
								<CardTitle className="text-base sm:text-lg flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
									<TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
									{graficoTitulo}
								</CardTitle>
								<CardDescription className="text-sm">
									{graficoLabel || 'Selecione um período para visualizar.'}
								</CardDescription>
							</CardHeader>
							<CardContent>
								{vendasGraficoEvolucao.length > 0 ? (
									<div className="w-full h-[220px] sm:h-[280px] md:h-[320px] min-h-[180px]">
										<ResponsiveContainer width="100%" height="100%">
											<AreaChart
												data={vendasGraficoEvolucao}
												margin={{
													top: 10,
													right: 10,
													left: 0,
													bottom: 0,
												}}
											>
												<defs>
													<linearGradient
														id="gradientReceita"
														x1="0"
														y1="0"
														x2="0"
														y2="1"
													>
														<stop
															offset="5%"
															stopColor="var(--chart-1)"
															stopOpacity={0.4}
														/>
														<stop
															offset="95%"
															stopColor="var(--chart-1)"
															stopOpacity={0}
														/>
													</linearGradient>
												</defs>
												<CartesianGrid
													strokeDasharray="3 3"
													className="stroke-muted"
												/>
												<XAxis
													dataKey="label"
													tick={{ fontSize: 10 }}
													className="text-muted-foreground"
													interval={Math.max(
														0,
														Math.floor(vendasGraficoEvolucao.length / 8),
													)}
												/>
												<YAxis
													tick={{ fontSize: 11 }}
													className="text-muted-foreground"
													tickFormatter={(v) =>
														v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
													}
												/>
												<Tooltip
													contentStyle={{
														backgroundColor: 'var(--card)',
														border: '1px solid var(--border)',
														borderRadius: '12px',
														boxShadow: 'var(--shadow-md)',
														fontSize: '12px',
													}}
													formatter={(value) => [
														formatCurrency(Number(value ?? 0)),
														'Receita',
													]}
													labelFormatter={(_, payload) =>
														payload?.[0]?.payload
															? `${payload[0].payload.label}`
															: ''
													}
												/>
												<Area
													type="monotone"
													dataKey="receita"
													stroke="var(--chart-1)"
													strokeWidth={2}
													fill="url(#gradientReceita)"
												/>
											</AreaChart>
										</ResponsiveContainer>
									</div>
								) : (
									<div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
										Nenhuma venda no período selecionado para exibir o gráfico.
									</div>
								)}
							</CardContent>
						</Card>
					)}

					{/* Gráficos: Vendas por Local e por Categoria - 1 col mobile, 2 cols desktop */}
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
						{/* Vendas por Local - Bar Chart Horizontal */}
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden rounded-2xl border border-border/80">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg flex items-center gap-2">
									<MapPin className="h-4 w-4 sm:h-5 sm:w-5" />
									Vendas por Local
								</CardTitle>
								<CardDescription className="text-sm">
									Performance por canal no período selecionado.
								</CardDescription>
							</CardHeader>
							<CardContent>
								{Object.keys(vendasPorLocal).length > 0 ? (
									<div className="w-full h-[220px] sm:h-[260px] md:h-[300px] min-h-[180px]">
										<ResponsiveContainer width="100%" height="100%">
											<BarChart
												layout="vertical"
												data={Object.entries(vendasPorLocal)
													.sort(([, a], [, b]) => b.receita - a.receita)
													.map(([local, dados]) => ({
														name: local,
														receita: dados.receita,
														quantidade: dados.quantidade,
													}))}
												margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
											>
												<CartesianGrid
													strokeDasharray="3 3"
													className="stroke-muted"
													horizontal={false}
												/>
												<XAxis
													type="number"
													tick={{ fontSize: 10 }}
													className="text-muted-foreground"
													tickFormatter={(v) =>
														permissoesUsuario?.dashboard?.canPrice
															? v >= 1000
																? `R$ ${(v / 1000).toFixed(1)}k`
																: formatCurrency(v)
															: '***'
													}
												/>
												<YAxis
													type="category"
													dataKey="name"
													width={90}
													tick={{ fontSize: 10 }}
													className="text-muted-foreground"
												/>
												<Tooltip
													contentStyle={{
														backgroundColor: 'var(--card)',
														border: '1px solid var(--border)',
														borderRadius: '12px',
														boxShadow: 'var(--shadow-md)',
														fontSize: '12px',
													}}
													formatter={(value) => [
														permissoesUsuario?.dashboard?.canPrice
															? formatCurrency(Number(value ?? 0))
															: '***',
														'Receita',
													]}
													labelFormatter={(label) =>
														`${label} • ${Object.entries(vendasPorLocal).find(([l]) => l === label)?.[1]?.quantidade ?? 0} vendas`
													}
												/>
												<Bar
													dataKey="receita"
													fill="var(--chart-2)"
													radius={[0, 4, 4, 0]}
												/>
											</BarChart>
										</ResponsiveContainer>
									</div>
								) : (
									<div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
										Nenhuma venda registrada no período.
									</div>
								)}
							</CardContent>
						</Card>

						{/* Vendas por Categoria - Bar Chart Vertical */}
						{permissoesUsuario?.dashboard?.canPrice && (
							<Card className="shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden rounded-2xl border border-border/80">
								<CardHeader>
									<CardTitle className="text-base sm:text-lg flex items-center gap-2">
										<BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
										Vendas por Categoria
									</CardTitle>
									<CardDescription className="text-sm">
										Receita por categoria de produto no período.
									</CardDescription>
								</CardHeader>
								<CardContent>
									{Object.keys(vendasPorCategoria).length > 0 ? (
										<div className="w-full h-[220px] sm:h-[260px] md:h-[300px] min-h-[180px]">
											<ResponsiveContainer width="100%" height="100%">
												<BarChart
													data={Object.entries(vendasPorCategoria)
														.sort(([, a], [, b]) => b - a)
														.slice(0, 8)
														.map(([categoria, receita]) => ({
															name:
																categoria.length > 12
																	? `${categoria.slice(0, 12)}...`
																	: categoria,
															receita,
															fullName: categoria,
														}))}
													margin={{ top: 10, right: 10, left: 0, bottom: 30 }}
												>
													<CartesianGrid
														strokeDasharray="3 3"
														className="stroke-muted"
													/>
													<XAxis
														dataKey="name"
														tick={{ fontSize: 10 }}
														className="text-muted-foreground"
														angle={-35}
														textAnchor="end"
														height={50}
													/>
													<YAxis
														tick={{ fontSize: 10 }}
														className="text-muted-foreground"
														tickFormatter={(v) =>
															v >= 1000
																? `${(v / 1000).toFixed(1)}k`
																: String(v)
														}
													/>
													<Tooltip
														contentStyle={{
															backgroundColor: 'var(--card)',
															border: '1px solid var(--border)',
															borderRadius: '12px',
															boxShadow: 'var(--shadow-md)',
															fontSize: '12px',
														}}
														formatter={(value) => [
															formatCurrency(Number(value ?? 0)),
															'Receita',
														]}
														labelFormatter={(_, payload) =>
															payload?.[0]?.payload?.fullName ?? ''
														}
													/>
													<Bar dataKey="receita" radius={[4, 4, 0, 0]}>
														{Object.entries(vendasPorCategoria)
															.sort(([, a], [, b]) => b - a)
															.slice(0, 8)
															.map((_, index) => (
																<Cell
																	// biome-ignore lint/suspicious/noArrayIndexKey: paleta de cores fixa do gráfico, tamanho e ordem constantes
																	key={index}
																	fill={`var(--chart-${(index % 5) + 1})`}
																/>
															))}
													</Bar>
												</BarChart>
											</ResponsiveContainer>
										</div>
									) : (
										<div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
											Nenhuma venda por categoria no período.
										</div>
									)}
								</CardContent>
							</Card>
						)}
					</div>

					{/* Vendas por Local - Cards (fallback quando sem canPrice ou complementar) */}
					{!permissoesUsuario?.dashboard?.canPrice && (
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg flex items-center gap-2">
									<MapPin className="h-4 w-4 sm:h-5 sm:w-5" />
									Vendas por Local
								</CardTitle>
								<CardDescription className="text-sm">
									Performance de vendas por canal no período selecionado.
								</CardDescription>
							</CardHeader>
							<CardContent>
								{Object.keys(vendasPorLocal).length > 0 ? (
									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
										{Object.entries(vendasPorLocal)
											.sort(([, a], [, b]) => b.receita - a.receita)
											.map(([local, dados]) => (
												<div
													key={local}
													className="border rounded-lg p-4 space-y-2"
												>
													<div className="flex items-center justify-between">
														<h4 className="font-medium text-sm">{local}</h4>
														<Badge variant="secondary" className="text-xs">
															{dados.quantidade} vendas
														</Badge>
													</div>
													<div className="text-lg font-bold text-muted-foreground">
														***
													</div>
												</div>
											))}
									</div>
								) : (
									<div className="p-8 text-center">
										<p className="text-sm text-muted-foreground">
											Nenhuma venda registrada no período.
										</p>
									</div>
								)}
							</CardContent>
						</Card>
					)}

					{/* Vendas por Local - Cards (quando canPrice, para mobile/alternativa) */}
					{permissoesUsuario?.dashboard?.canPrice && (
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80 lg:hidden">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg flex items-center gap-2">
									<MapPin className="h-4 w-4 sm:h-5 sm:w-5" />
									Detalhes por Local
								</CardTitle>
								<CardDescription className="text-sm">
									Valores e ticket médio por canal.
								</CardDescription>
							</CardHeader>
							<CardContent>
								{Object.keys(vendasPorLocal).length > 0 ? (
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										{Object.entries(vendasPorLocal)
											.sort(([, a], [, b]) => b.receita - a.receita)
											.map(([local, dados]) => (
												<div
													key={local}
													className="border rounded-lg p-4 space-y-2"
												>
													<div className="flex items-center justify-between">
														<h4 className="font-medium text-sm">{local}</h4>
														<Badge variant="secondary" className="text-xs">
															{dados.quantidade} vendas
														</Badge>
													</div>
													<div className="text-lg font-bold text-green-600 dark:text-green-400 tabular-nums">
														{formatCurrency(dados.receita)}
													</div>
													<div className="text-xs text-muted-foreground">
														Ticket médio:{' '}
														{formatCurrency(
															dados.quantidade > 0
																? dados.receita / dados.quantidade
																: 0,
														)}
													</div>
												</div>
											))}
									</div>
								) : (
									<div className="p-8 text-center">
										<p className="text-sm text-muted-foreground">
											Nenhuma venda registrada no período.
										</p>
									</div>
								)}
							</CardContent>
						</Card>
					)}
				</TabsContent>

				<TabsContent value="vendas" className="mt-4">
					<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
						<CardHeader>
							<CardTitle className="text-base sm:text-lg">
								Top 10 Produtos Mais Vendidos
							</CardTitle>
							<CardDescription className="text-sm">
								Produtos com maior receita no período selecionado.
							</CardDescription>
						</CardHeader>
						<CardContent className="p-0 sm:p-6">
							{produtosMaisVendidos.length > 0 ? (
								<>
									<div className="block sm:hidden">
										<div className="space-y-3 p-4">
											{produtosMaisVendidos.map((p, index) => (
												<div
													key={p.produtoId}
													className="border rounded-lg p-3 space-y-2"
												>
													<div className="flex items-center justify-between">
														<Badge variant="secondary" className="text-xs">
															{index + 1}º lugar
														</Badge>
														<span className="font-mono text-sm font-bold tabular-nums">
															{permissoesUsuario?.dashboard?.canPrice ? (
																formatCurrency(p.receita)
															) : (
																<span className="text-muted-foreground">
																	***
																</span>
															)}
														</span>
													</div>
													<div>
														<h4 className="font-medium text-sm">{p.nome}</h4>
														<p className="text-xs text-muted-foreground">
															{p.quantidade} unidades vendidas
														</p>
													</div>
												</div>
											))}
										</div>
									</div>
									<div className="hidden sm:block">
										<Table>
											<TableHeader>
												<TableRow>
													<TableHead className="w-[50px]">Rank</TableHead>
													<TableHead>Produto</TableHead>
													<TableHead>Qtd. Vendida</TableHead>
													<TableHead className="text-right">Receita</TableHead>
												</TableRow>
											</TableHeader>
											<TableBody>
												{produtosMaisVendidos.map((p, index) => (
													<TableRow key={p.produtoId}>
														<TableCell>
															<Badge variant="secondary">{index + 1}º</Badge>
														</TableCell>
														<TableCell className="font-medium">
															{p.nome}
														</TableCell>
														<TableCell>{p.quantidade}</TableCell>
														<TableCell className="text-right font-mono tabular-nums">
															{permissoesUsuario?.dashboard?.canPrice ? (
																formatCurrency(p.receita)
															) : (
																<span className="text-muted-foreground">
																	***
																</span>
															)}
														</TableCell>
													</TableRow>
												))}
											</TableBody>
										</Table>
									</div>
								</>
							) : (
								<div className="p-8 text-center">
									<p className="text-sm text-muted-foreground">
										Nenhuma venda concluída no período.
									</p>
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="estoque" className="mt-4 space-y-4">
					{/* Alerta de Estoque */}
					<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
						<CardHeader>
							<CardTitle className="text-base sm:text-lg">
								Alerta de Estoque
							</CardTitle>
							<CardDescription className="text-sm">
								Produtos com quantidade total abaixo de 20 unidades.
							</CardDescription>
						</CardHeader>
						<CardContent className="p-0 sm:p-6">
							{produtosBaixoEstoque.length > 0 ? (
								<>
									<div className="block sm:hidden">
										<div className="space-y-3 p-4">
											{produtosBaixoEstoque.map((p) => {
												const totalQuantity = getTotalQuantity(p);
												return (
													<div
														key={p.id}
														className="border rounded-lg p-3 space-y-2"
													>
														<div className="flex items-center justify-between">
															<h4 className="font-medium text-sm">{p.nome}</h4>
															<Badge variant="destructive" className="text-xs">
																{totalQuantity} unidades
															</Badge>
														</div>
														<div className="flex justify-between items-center text-sm">
															<span className="text-muted-foreground">
																{p.categoria}
															</span>
															<span className="font-mono tabular-nums">
																{permissoesUsuario?.dashboard?.canPrice ? (
																	formatCurrency(
																		totalQuantity * Number(p.preco || 0),
																	)
																) : (
																	<span className="text-muted-foreground">
																		***
																	</span>
																)}
															</span>
														</div>
													</div>
												);
											})}
										</div>
									</div>
									<div className="hidden sm:block">
										<Table>
											<TableHeader>
												<TableRow>
													<TableHead>Produto</TableHead>
													<TableHead>Categoria</TableHead>
													<TableHead>Estoque Atual</TableHead>
													<TableHead className="text-right">
														Valor em Estoque
													</TableHead>
												</TableRow>
											</TableHeader>
											<TableBody>
												{produtosBaixoEstoque.map((p) => {
													const totalQuantity = getTotalQuantity(p);
													return (
														<TableRow key={p.id}>
															<TableCell className="font-medium">
																{p.nome}
															</TableCell>
															<TableCell>{p.categoria}</TableCell>
															<TableCell>
																<Badge variant="destructive">
																	{totalQuantity} unidades
																</Badge>
															</TableCell>
															<TableCell className="text-right font-mono tabular-nums">
																{permissoesUsuario?.dashboard?.canPrice ? (
																	formatCurrency(
																		totalQuantity * Number(p.preco || 0),
																	)
																) : (
																	<span className="text-muted-foreground">
																		***
																	</span>
																)}
															</TableCell>
														</TableRow>
													);
												})}
											</TableBody>
										</Table>
									</div>
								</>
							) : (
								<div className="p-8 text-center">
									<p className="text-sm text-muted-foreground">
										Nenhum produto com baixo estoque.
									</p>
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="financeiro" className="mt-4 space-y-4">
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
						<Card className="shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden rounded-2xl border border-border/80">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg">
									Custos por Categoria
								</CardTitle>
								<CardDescription className="text-sm">
									Distribuição dos seus gastos no período.
								</CardDescription>
							</CardHeader>
							<CardContent>
								{Object.keys(custosPorCategoria).length > 0 ? (
									<>
										<div className="w-full h-[200px] sm:h-[240px] md:h-[260px] min-h-[160px] mb-4">
											<ResponsiveContainer width="100%" height="100%">
												<BarChart
													data={Object.entries(custosPorCategoria)
														.sort(([, a], [, b]) => b - a)
														.slice(0, 6)
														.map(([cat, val]) => ({
															name:
																cat.length > 10
																	? `${cat.slice(0, 10)}...`
																	: cat,
															valor: val,
															fullName: cat.replace(/-/g, ' '),
														}))}
													margin={{ top: 10, right: 10, left: 0, bottom: 30 }}
												>
													<CartesianGrid
														strokeDasharray="3 3"
														className="stroke-muted"
													/>
													<XAxis
														dataKey="name"
														tick={{ fontSize: 10 }}
														className="text-muted-foreground"
														angle={-25}
														textAnchor="end"
														height={45}
													/>
													<YAxis
														tick={{ fontSize: 10 }}
														className="text-muted-foreground"
														tickFormatter={(v) =>
															permissoesUsuario?.dashboard?.canPrice
																? v >= 1000
																	? `${(v / 1000).toFixed(1)}k`
																	: String(v)
																: '***'
														}
													/>
													<Tooltip
														contentStyle={{
															backgroundColor: 'var(--card)',
															border: '1px solid var(--border)',
															borderRadius: '12px',
															boxShadow: 'var(--shadow-md)',
															fontSize: '12px',
														}}
														formatter={(value) => [
															permissoesUsuario?.dashboard?.canPrice
																? formatCurrency(Number(value ?? 0))
																: '***',
															'Valor',
														]}
														labelFormatter={(_, payload) =>
															payload?.[0]?.payload?.fullName ?? ''
														}
													/>
													<Bar
														dataKey="valor"
														fill="var(--chart-3)"
														radius={[4, 4, 0, 0]}
													/>
												</BarChart>
											</ResponsiveContainer>
										</div>
										<div className="space-y-2 border-t pt-3">
											{Object.entries(custosPorCategoria)
												.sort(([, a], [, b]) => b - a)
												.map(([cat, val]) => (
													<div
														key={cat}
														className="flex justify-between items-center py-1.5 text-sm"
													>
														<span className="capitalize truncate pr-2 text-muted-foreground">
															{cat.replace(/-/g, ' ')}
														</span>
														<span className="font-medium font-mono tabular-nums">
															{permissoesUsuario?.dashboard?.canPrice ? (
																formatCurrency(val)
															) : (
																<span className="text-muted-foreground">
																	***
																</span>
															)}
														</span>
													</div>
												))}
										</div>
									</>
								) : (
									<p className="text-center text-muted-foreground py-8 text-sm">
										Nenhum custo registrado no período.
									</p>
								)}
							</CardContent>
						</Card>

						<Card className="shadow-md hover:shadow-lg transition-all duration-300 rounded-2xl border border-border/80">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg">
									Perdas por Motivo
								</CardTitle>
								<CardDescription className="text-sm">
									Causas do prejuízo com produtos no período.
								</CardDescription>
							</CardHeader>
							<CardContent>
								{Object.keys(perdasPorMotivo).length > 0 ? (
									<div className="space-y-3">
										{Object.entries(perdasPorMotivo)
											.sort(([, a], [, b]) => b - a)
											.map(([mot, val]) => (
												<div
													key={mot}
													className="flex justify-between items-center py-2 border-b last:border-none"
												>
													<span className="text-sm capitalize truncate pr-2">
														{mot}
													</span>
													<span className="font-medium font-mono text-sm tabular-nums">
														{permissoesUsuario?.dashboard?.canPrice ? (
															formatCurrency(val)
														) : (
															<span className="text-muted-foreground">***</span>
														)}
													</span>
												</div>
											))}
									</div>
								) : (
									<p className="text-center text-muted-foreground py-8 text-sm">
										Nenhuma perda registrada no período.
									</p>
								)}
							</CardContent>
						</Card>
					</div>
				</TabsContent>

				<TabsContent value="mapa" className="mt-4">
					<SystemMap />
				</TabsContent>
			</Tabs>
		</div>
	);
}
