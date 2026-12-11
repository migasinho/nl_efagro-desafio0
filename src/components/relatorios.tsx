'use client';

import { format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	BarChart3,
	Building2,
	CalendarDays,
	DollarSign,
	Download,
	FileText,
	Info,
	Landmark,
	Loader2,
	MapPin,
	Package,
	PiggyBank,
	Search,
	ShieldAlert,
	ShoppingCart,
	Target,
	TrendingDown,
	TrendingUp,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import {
	type Custo,
	type Pedido,
	type Perda,
	type Produto,
	useEstoque,
} from '@/components/estoque-context';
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
import { Input } from '@/components/ui/input';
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
import {
	getCorHex,
	getDatePartsInTimezone,
	getEndOfDayInTimezone,
	getStartOfDayInTimezone,
	getTodayPartsInTimezone,
	getWeekdayInTimezone,
	TIMEZONE_RELATORIOS,
} from '@/lib/utils';

interface VendaProduto {
	produtoId: string;
	nome: string;
	quantidade: number;
	receita: number;
}

interface VendaVariante {
	produtoId: string;
	variationId?: string;
	nome: string;
	cor: string;
	quantidade: number;
	receita: number;
	pedidos: number;
	ticketMedio: number;
	precoMedio: number;
	categoria?: string;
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

const TIPO_MAQUINA_FILTROS = [
	{ value: 'todos', label: 'Todos os tipos' },
	{ value: 'Maquina Laser', label: 'Máquina Laser' },
	{ value: 'Maquina DTF_UV', label: 'Máquina DTF_UV' },
	{ value: 'Sem gravacao', label: 'Sem gravacao' },
];

function getPeriodBounds(
	periodo: string,
	dateRange: DateRange | undefined,
	timeZone: string,
): { startDate: Date; endDate: Date } | null {
	if (periodo === 'todos') return null;
	const today = getTodayPartsInTimezone(timeZone);
	const todayStart = getStartOfDayInTimezone(
		today.year,
		today.month,
		today.day,
		timeZone,
	);
	const todayEnd = getEndOfDayInTimezone(
		today.year,
		today.month,
		today.day,
		timeZone,
	);

	switch (periodo) {
		case 'hoje':
			return { startDate: todayStart, endDate: todayEnd };
		case 'semana': {
			const weekday = getWeekdayInTimezone(todayStart, timeZone);
			const startOfWeekInstant = new Date(
				todayStart.getTime() - weekday * 24 * 60 * 60 * 1000,
			);
			const startOfWeekParts = getDatePartsInTimezone(
				startOfWeekInstant,
				timeZone,
			);
			const endOfWeekInstant = new Date(
				startOfWeekInstant.getTime() + 6 * 24 * 60 * 60 * 1000,
			);
			const endOfWeekParts = getDatePartsInTimezone(endOfWeekInstant, timeZone);
			return {
				startDate: getStartOfDayInTimezone(
					startOfWeekParts.year,
					startOfWeekParts.month,
					startOfWeekParts.day,
					timeZone,
				),
				endDate: getEndOfDayInTimezone(
					endOfWeekParts.year,
					endOfWeekParts.month,
					endOfWeekParts.day,
					timeZone,
				),
			};
		}
		case 'este-mes':
			return {
				startDate: getStartOfDayInTimezone(
					today.year,
					today.month,
					1,
					timeZone,
				),
				endDate: todayEnd,
			};
		case 'ultimos-7-dias': {
			const sevenDaysAgoInstant = new Date(
				todayStart.getTime() - 7 * 24 * 60 * 60 * 1000,
			);
			const sevenDaysAgoParts = getDatePartsInTimezone(
				sevenDaysAgoInstant,
				timeZone,
			);
			return {
				startDate: getStartOfDayInTimezone(
					sevenDaysAgoParts.year,
					sevenDaysAgoParts.month,
					sevenDaysAgoParts.day,
					timeZone,
				),
				endDate: todayEnd,
			};
		}
		case 'ultimos-30-dias': {
			const thirtyDaysAgoInstant = new Date(
				todayStart.getTime() - 30 * 24 * 60 * 60 * 1000,
			);
			const thirtyDaysAgoParts = getDatePartsInTimezone(
				thirtyDaysAgoInstant,
				timeZone,
			);
			return {
				startDate: getStartOfDayInTimezone(
					thirtyDaysAgoParts.year,
					thirtyDaysAgoParts.month,
					thirtyDaysAgoParts.day,
					timeZone,
				),
				endDate: todayEnd,
			};
		}
		case 'este-ano':
			return {
				startDate: getStartOfDayInTimezone(today.year, 0, 1, timeZone),
				endDate: todayEnd,
			};
		case 'personalizado':
			if (!dateRange?.from) return null;
			{
				const fromY = dateRange.from.getFullYear();
				const fromM = dateRange.from.getMonth();
				const fromD = dateRange.from.getDate();
				const startDate = getStartOfDayInTimezone(
					fromY,
					fromM,
					fromD,
					timeZone,
				);
				const toDate = dateRange.to ?? dateRange.from;
				const toY = toDate.getFullYear();
				const toM = toDate.getMonth();
				const toD = toDate.getDate();
				const endDate = getEndOfDayInTimezone(toY, toM, toD, timeZone);
				return { startDate, endDate };
			}
		default:
			return null;
	}
}

export function Relatorios() {
	useAuth();
	const { produtos, pedidos, perdas, custos, permissoesUsuario } = useEstoque();
	const [periodo, setPeriodo] = useState<string>('este-mes');
	const [localVenda, setLocalVenda] = useState<string>('todos');
	const [dateRange, setDateRange] = useState<DateRange | undefined>({
		from: startOfMonth(new Date()),
		to: new Date(),
	});
	const [customDateOpen, setCustomDateOpen] = useState(false);
	const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
	const relatorioRef = useRef<HTMLDivElement>(null);
	const [produtoSelecionado, setProdutoSelecionado] = useState<string>('');
	const [varianteSelecionada, setVarianteSelecionada] = useState<string>('');
	const [abaPrincipal, setAbaPrincipal] = useState<'geral' | 'individual'>(
		'geral',
	);
	const [buscaProduto, setBuscaProduto] = useState<string>('');
	const [tipoFiltroPedido, setTipoFiltroPedido] = useState<
		'digitados' | 'concluidos' | 'digitados-nao-concluidos'
	>('digitados');
	const [agrupamento, setAgrupamento] = useState<'produto-variante' | 'pedido'>(
		'produto-variante',
	);
	const [tipoDataFiltro, setTipoDataFiltro] = useState<
		'dataPedido' | 'data_conclusao' | 'data_entrega'
	>('dataPedido');
	const [tipoMaquinaFiltro, setTipoMaquinaFiltro] = useState<string>('todos');

	const getTotalQuantity = useCallback((produto: Produto) => {
		if (!produto || !Array.isArray(produto.variations)) {
			return 0;
		}
		return produto.variations.reduce(
			(acc, v) => acc + (Number(v.quantidade) || 0),
			0,
		);
	}, []);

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

	const filterByPeriod = useCallback(
		<
			T extends {
				dataPedido?: string;
				data_conclusao?: string;
				data_entrega?: string;
				dataPerda?: string;
				dataVencimento?: string;
			},
		>(
			items: T[],
			dateField: keyof T,
		): T[] => {
			const bounds = getPeriodBounds(periodo, dateRange, TIMEZONE_RELATORIOS);
			if (!bounds) return items;
			const { startDate, endDate } = bounds;

			return items.filter((item) => {
				const itemDateValue = item[dateField];
				if (typeof itemDateValue !== 'string') return false;
				const itemDate = new Date(itemDateValue);
				if (Number.isNaN(itemDate.getTime())) return false;
				return itemDate >= startDate && itemDate <= endDate;
			});
		},
		[periodo, dateRange],
	);

	const filterByLocalVenda = useCallback(
		(pedidos: Pedido[]): Pedido[] => {
			if (localVenda === 'todos') return pedidos;
			return pedidos.filter((pedido) => pedido.ParametroVenda === localVenda);
		},
		[localVenda],
	);

	const filterByTipoMaquina = useCallback(
		(pedidos: Pedido[]): Pedido[] => {
			if (tipoMaquinaFiltro === 'todos') return pedidos;
			return pedidos.filter(
				(pedido) => pedido.tipo_maquina === tipoMaquinaFiltro,
			);
		},
		[tipoMaquinaFiltro],
	);

	const filterByTipoPedido = useCallback(
		(pedidos: Pedido[]): Pedido[] => {
			if (tipoFiltroPedido === 'digitados') {
				// Filtrar apenas pedidos que foram digitados (têm dataPedido)
				return pedidos.filter((pedido) => pedido.dataPedido);
			}

			if (tipoFiltroPedido === 'concluidos') {
				// Filtrar apenas pedidos concluídos (têm data_conclusao)
				return pedidos.filter((pedido) => pedido.data_conclusao);
			}

			if (tipoFiltroPedido === 'digitados-nao-concluidos') {
				// Filtrar pedidos digitados mas não concluídos (têm dataPedido mas não têm data_conclusao ou status não é concluído)
				return pedidos.filter(
					(pedido) =>
						pedido.dataPedido &&
						(!pedido.data_conclusao || pedido.status !== 'concluido'),
				);
			}

			return pedidos;
		},
		[tipoFiltroPedido],
	);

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
	} = useMemo(() => {
		const pedidosFiltrados = filterByPeriod<Pedido>(pedidos, tipoDataFiltro);
		const pedidosFiltradosPorLocal = filterByLocalVenda(pedidosFiltrados);
		const pedidosFiltradosPorTipoMaquina = filterByTipoMaquina(
			pedidosFiltradosPorLocal,
		);
		const perdasFiltradas = filterByPeriod<Perda>(perdas, 'dataPerda');
		const custosFiltrados = filterByPeriod<Custo>(custos, 'dataVencimento');

		const pedidosConcluidos = pedidosFiltradosPorTipoMaquina.filter(
			(p) => p.status === 'concluido',
		);

		// 1. Receita Bruta (total_bruto - valor cheio sem descontar taxas)
		const receitaBruta = pedidosConcluidos.reduce(
			(acc, p) => acc + Number(p.total_bruto || p.total || 0),
			0,
		);

		// 2. Receita Líquida (total - valor real que entra após taxas)
		const receitaLiquida = pedidosConcluidos.reduce(
			(acc, p) => acc + Number(p.total || 0),
			0,
		);

		// 3. Custo dos Produtos Vendidos (CMV)
		const custoProdutosVendidos = pedidosConcluidos.reduce(
			(acc, p) => acc + Number(p.total_custo || 0),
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
			.slice(0, 15);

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
		const vendasPorLocal = filterByPeriod<Pedido>(pedidos, tipoDataFiltro)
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
		};
	}, [
		pedidos,
		perdas,
		custos,
		tipoDataFiltro,
		filterByLocalVenda,
		filterByPeriod,
		filterByTipoMaquina,
	]);

	// ---- ANÁLISE DE VARIANTES VENDIDAS ----
	const vendasPorVariante = useMemo(() => {
		const pedidosFiltrados = filterByPeriod<Pedido>(pedidos, tipoDataFiltro);
		const pedidosFiltradosPorLocal = filterByLocalVenda(pedidosFiltrados);
		const pedidosFiltradosPorTipoMaquina = filterByTipoMaquina(
			pedidosFiltradosPorLocal,
		);
		const pedidosConcluidos = pedidosFiltradosPorTipoMaquina.filter(
			(p) => p.status === 'concluido',
		);

		const variantesMap = new Map<string, VendaVariante>();

		pedidosConcluidos.forEach((pedido) => {
			pedido.produtos.forEach((produto) => {
				// Criar chave única: produtoId + cor (ou variationId se disponível)
				const chave = produto.variationId
					? `${produto.produtoId}-${produto.variationId}`
					: `${produto.produtoId}-${produto.cor || 'sem-cor'}`;

				const produtoInfo = produtos.find((p) => p.id === produto.produtoId);
				const categoria = produtoInfo?.categoria || 'Não definido';

				let variante = variantesMap.get(chave);
				if (!variante) {
					variante = {
						produtoId: produto.produtoId,
						variationId: produto.variationId,
						nome: produto.nome,
						cor: produto.cor || 'Não informado',
						quantidade: 0,
						receita: 0,
						pedidos: 0,
						ticketMedio: 0,
						precoMedio: 0,
						categoria,
					};
					variantesMap.set(chave, variante);
				}

				variante.quantidade += produto.quantidade;
				variante.receita += produto.quantidade * produto.preco;
				variante.pedidos += 1;
			});
		});

		// Calcular métricas finais
		const variantesArray = Array.from(variantesMap.values()).map((v) => ({
			...v,
			ticketMedio: v.pedidos > 0 ? v.receita / v.pedidos : 0,
			precoMedio: v.quantidade > 0 ? v.receita / v.quantidade : 0,
		}));

		return variantesArray.sort((a, b) => b.receita - a.receita);
	}, [
		pedidos,
		produtos,
		tipoDataFiltro,
		filterByLocalVenda,
		filterByPeriod,
		filterByTipoMaquina,
	]);

	// ---- ANÁLISE INDIVIDUAL DE PRODUTO/VARIANTE ----
	const analiseIndividual = useMemo(() => {
		if (!produtoSelecionado || produtoSelecionado === '') {
			return null;
		}

		// Se "todos" estiver selecionado, processar todos os produtos
		const processarTodosProdutos = produtoSelecionado === 'todos';

		// Aplicar filtros sequenciais
		let pedidosFiltrados: Pedido[];

		// Filtrar por período usando o campo de data selecionado (pedido, conclusão ou entrega)
		pedidosFiltrados = filterByPeriod<Pedido>(pedidos, tipoDataFiltro);

		pedidosFiltrados = filterByLocalVenda(pedidosFiltrados);
		pedidosFiltrados = filterByTipoMaquina(pedidosFiltrados);
		pedidosFiltrados = filterByTipoPedido(pedidosFiltrados);

		// Aplicar filtro de status baseado no tipo de filtro
		let pedidosFinais = pedidosFiltrados;
		if (tipoFiltroPedido === 'concluidos') {
			// Para concluídos, garantir que tenham status concluído
			pedidosFinais = pedidosFiltrados.filter((p) => p.status === 'concluido');
		} else if (tipoFiltroPedido === 'digitados-nao-concluidos') {
			// Para digitados e não concluídos, garantir que não tenham status concluído
			pedidosFinais = pedidosFiltrados.filter((p) => p.status !== 'concluido');
		} else {
			// Para digitados, considerar todos os status
			pedidosFinais = pedidosFiltrados;
		}

		// Função auxiliar para normalizar strings (trim + lowercase)
		const normalizeString = (str: string | undefined | null): string => {
			if (!str) return '';
			return str.trim().toLowerCase();
		};

		// Obter informações da variante selecionada para melhor matching
		const produtoInfo = processarTodosProdutos
			? null
			: produtos.find((p) => p.id === produtoSelecionado);
		let varianteSelecionadaInfo: { id?: string; cor?: string } | null = null;

		if (
			!processarTodosProdutos &&
			varianteSelecionada &&
			varianteSelecionada !== 'todas' &&
			varianteSelecionada.trim() !== ''
		) {
			if (varianteSelecionada.includes('-')) {
				const parts = varianteSelecionada.split('-');
				const tipo = parts[0];
				const valor = parts.slice(1).join('-');

				if (tipo === 'variation') {
					const variante = produtoInfo?.variations.find((v) => v.id === valor);
					if (variante) {
						varianteSelecionadaInfo = { id: variante.id, cor: variante.cor };
					}
				} else if (tipo === 'cor') {
					const variante = produtoInfo?.variations.find(
						(v) => normalizeString(v.cor) === normalizeString(valor),
					);
					if (variante) {
						varianteSelecionadaInfo = { id: variante.id, cor: variante.cor };
					}
				}
			} else {
				// Fallback: tentar encontrar por ID ou cor
				const variante = produtoInfo?.variations.find(
					(v) =>
						v.id === varianteSelecionada ||
						normalizeString(v.cor) === normalizeString(varianteSelecionada),
				);
				if (variante) {
					varianteSelecionadaInfo = { id: variante.id, cor: variante.cor };
				}
			}
		}

		// Função melhorada para verificar se um produto do pedido corresponde à variante selecionada
		const matchVarianteMelhorado = (produtoPedido: {
			variationId?: string;
			cor?: string;
		}): boolean => {
			// Se não há variante selecionada, aceita todas
			if (!varianteSelecionadaInfo) {
				return true;
			}

			// Estratégia 1: Comparar por variationId (mais preciso e confiável)
			if (varianteSelecionadaInfo.id) {
				if (
					produtoPedido.variationId &&
					produtoPedido.variationId === varianteSelecionadaInfo.id
				) {
					return true;
				}
			}

			// Estratégia 2: Comparar por cor (case insensitive e sem espaços)
			// Esta comparação funciona mesmo quando não temos variationId no pedido
			// ou quando o variationId não foi salvo corretamente
			if (varianteSelecionadaInfo.cor) {
				const corPedido = normalizeString(produtoPedido.cor);
				const corVariante = normalizeString(varianteSelecionadaInfo.cor);

				// Se ambas as cores existem e são iguais (normalizadas)
				if (corPedido && corVariante && corPedido === corVariante) {
					return true;
				}
			}

			// Estratégia 3: Se temos variationId no pedido mas não na variante selecionada,
			// tentar encontrar a variante pelo variationId do pedido e comparar a cor
			if (produtoPedido.variationId && varianteSelecionadaInfo.cor) {
				const varianteDoPedido = produtoInfo?.variations.find(
					(v) => v.id === produtoPedido.variationId,
				);
				if (varianteDoPedido) {
					const corVariantePedido = normalizeString(varianteDoPedido.cor);
					const corVarianteSelecionada = normalizeString(
						varianteSelecionadaInfo.cor,
					);
					if (
						corVariantePedido &&
						corVarianteSelecionada &&
						corVariantePedido === corVarianteSelecionada
					) {
						return true;
					}
				}
			}

			return false;
		};

		// Filtrar pedidos que contêm o produto/variante selecionado
		const pedidosComProduto = processarTodosProdutos
			? pedidosFinais // Se "todos", pegar todos os pedidos
			: pedidosFinais.filter((pedido) =>
					pedido.produtos.some((p) => {
						const matchProduto = p.produtoId === produtoSelecionado;
						if (!matchProduto) return false;
						return matchVarianteMelhorado(p);
					}),
				);

		// Extrair apenas os itens do produto/variante selecionado
		const itensVendidos = processarTodosProdutos
			? pedidosComProduto.flatMap((pedido) =>
					pedido.produtos.map((p) => ({
						...p,
						pedidoId: pedido.id,
						dataPedido: pedido.dataPedido,
						dataConclusao: pedido.data_conclusao,
						dataEntrega: pedido.data_entrega,
						localVenda: pedido.ParametroVenda || 'Não informado',
						totalPedido: pedido.total,
					})),
				)
			: pedidosComProduto.flatMap((pedido) =>
					pedido.produtos
						.filter((p) => {
							const matchProduto = p.produtoId === produtoSelecionado;
							if (!matchProduto) return false;
							return matchVarianteMelhorado(p);
						})
						.map((p) => ({
							...p,
							pedidoId: pedido.id,
							dataPedido: pedido.dataPedido,
							dataConclusao: pedido.data_conclusao,
							dataEntrega: pedido.data_entrega,
							localVenda: pedido.ParametroVenda || 'Não informado',
							totalPedido: pedido.total,
						})),
				);

		// Encontrar a variante selecionada para exibição
		const varianteInfo = varianteSelecionadaInfo
			? produtoInfo?.variations.find(
					(v) =>
						(varianteSelecionadaInfo.id &&
							v.id === varianteSelecionadaInfo.id) ||
						(varianteSelecionadaInfo.cor &&
							normalizeString(v.cor) ===
								normalizeString(varianteSelecionadaInfo.cor)),
				)
			: null;

		// Calcular estatísticas
		const quantidadeTotal = itensVendidos.reduce(
			(acc, item) => acc + item.quantidade,
			0,
		);
		const receitaTotal = itensVendidos.reduce(
			(acc, item) => acc + item.quantidade * item.preco,
			0,
		);
		const numeroPedidos = new Set(itensVendidos.map((i) => i.pedidoId)).size;
		const ticketMedio = numeroPedidos > 0 ? receitaTotal / numeroPedidos : 0;
		const precoMedio = quantidadeTotal > 0 ? receitaTotal / quantidadeTotal : 0;

		// Vendas por local
		const vendasPorLocal = itensVendidos.reduce(
			(acc, item) => {
				const local = item.localVenda;
				if (!acc[local]) {
					acc[local] = { quantidade: 0, receita: 0, pedidos: new Set() };
				}
				acc[local].quantidade += item.quantidade;
				acc[local].receita += item.quantidade * item.preco;
				acc[local].pedidos.add(item.pedidoId);
				return acc;
			},
			{} as Record<
				string,
				{ quantidade: number; receita: number; pedidos: Set<string> }
			>,
		);

		// Vendas por data (para gráfico de tendência) — usa a mesma data do filtro de período
		const getDataItem = (item: {
			dataPedido?: string;
			dataConclusao?: string;
			dataEntrega?: string;
		}) =>
			tipoDataFiltro === 'data_conclusao'
				? item.dataConclusao
				: tipoDataFiltro === 'data_entrega'
					? item.dataEntrega
					: item.dataPedido;
		const vendasPorData = itensVendidos.reduce(
			(acc, item) => {
				const dataParaUsar = getDataItem(item) || item.dataPedido;
				if (!dataParaUsar) return acc;
				const parts = getDatePartsInTimezone(dataParaUsar, TIMEZONE_RELATORIOS);
				const datePart = `${parts.year}-${String(parts.month + 1).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
				if (!acc[datePart]) {
					acc[datePart] = { quantidade: 0, receita: 0, pedidos: new Set() };
				}
				acc[datePart].quantidade += item.quantidade;
				acc[datePart].receita += item.quantidade * item.preco;
				acc[datePart].pedidos.add(item.pedidoId);
				return acc;
			},
			{} as Record<
				string,
				{ quantidade: number; receita: number; pedidos: Set<string> }
			>,
		);

		// Histórico de vendas (últimos pedidos) — ordenar pela mesma data do filtro de período
		const historicoVendas = itensVendidos
			.sort((a, b) => {
				const dataAStr = getDataItem(a) || a.dataPedido || '';
				const dataBStr = getDataItem(b) || b.dataPedido || '';
				return new Date(dataBStr).getTime() - new Date(dataAStr).getTime();
			})
			.slice(0, 50);

		// Agrupar por produto/variante quando "todos" estiver selecionado e agrupamento for "produto-variante"
		const produtosVariantesAgrupados =
			processarTodosProdutos && agrupamento === 'produto-variante'
				? itensVendidos.reduce(
						(acc, item) => {
							const chave = `${item.produtoId}-${item.variationId || item.cor || 'sem-variante'}`;
							if (!acc[chave]) {
								acc[chave] = {
									produtoId: item.produtoId,
									nome: item.nome,
									cor: item.cor || 'Não informado',
									variationId: item.variationId,
									quantidadeTotal: 0,
									receitaTotal: 0,
									quantidadeConcluida: 0,
									receitaConcluida: 0,
									quantidadePendente: 0,
									receitaPendente: 0,
									pedidosConcluidos: new Set<string>(),
									pedidosPendentes: new Set<string>(),
								};
							}

							acc[chave].quantidadeTotal += item.quantidade;
							acc[chave].receitaTotal += item.quantidade * item.preco;

							// Verificar se o pedido está concluído
							const pedido = pedidosComProduto.find(
								(p) => p.id === item.pedidoId,
							);
							if (pedido?.status === 'concluido' && pedido?.data_conclusao) {
								acc[chave].quantidadeConcluida += item.quantidade;
								acc[chave].receitaConcluida += item.quantidade * item.preco;
								acc[chave].pedidosConcluidos.add(item.pedidoId);
							} else {
								acc[chave].quantidadePendente += item.quantidade;
								acc[chave].receitaPendente += item.quantidade * item.preco;
								acc[chave].pedidosPendentes.add(item.pedidoId);
							}

							return acc;
						},
						{} as Record<
							string,
							{
								produtoId: string;
								nome: string;
								cor: string;
								variationId?: string;
								quantidadeTotal: number;
								receitaTotal: number;
								quantidadeConcluida: number;
								receitaConcluida: number;
								quantidadePendente: number;
								receitaPendente: number;
								pedidosConcluidos: Set<string>;
								pedidosPendentes: Set<string>;
							}
						>,
					)
				: {};

		// Agrupar por pedido se necessário
		const pedidosAgrupados =
			agrupamento === 'pedido'
				? pedidosComProduto
						.map((pedido) => {
							const itensDoPedido = processarTodosProdutos
								? pedido.produtos.map((p) => ({
										...p,
										pedidoId: pedido.id,
										dataPedido: pedido.dataPedido,
										dataConclusao: pedido.data_conclusao,
										dataEntrega: pedido.data_entrega,
										localVenda: pedido.ParametroVenda || 'Não informado',
										totalPedido: pedido.total,
									}))
								: pedido.produtos
										.filter((p) => {
											const matchProduto = p.produtoId === produtoSelecionado;
											if (!matchProduto) return false;
											return matchVarianteMelhorado(p);
										})
										.map((p) => ({
											...p,
											pedidoId: pedido.id,
											dataPedido: pedido.dataPedido,
											dataConclusao: pedido.data_conclusao,
											dataEntrega: pedido.data_entrega,
											localVenda: pedido.ParametroVenda || 'Não informado',
											totalPedido: pedido.total,
										}));

							const quantidadePedido = itensDoPedido.reduce(
								(acc, item) => acc + item.quantidade,
								0,
							);
							const receitaPedido = itensDoPedido.reduce(
								(acc, item) => acc + item.quantidade * item.preco,
								0,
							);

							return {
								pedidoId: pedido.id,
								cliente: pedido.cliente,
								dataPedido: pedido.dataPedido,
								dataConclusao: pedido.data_conclusao,
								dataEntrega: pedido.data_entrega,
								localVenda: pedido.ParametroVenda || 'Não informado',
								totalPedido: pedido.total,
								status: pedido.status,
								quantidade: quantidadePedido,
								receita: receitaPedido,
								itens: itensDoPedido,
							};
						})
						.sort((a, b) => {
							const getDataAgrupado = (x: {
								dataPedido?: string;
								dataConclusao?: string;
								dataEntrega?: string;
							}) =>
								tipoDataFiltro === 'data_conclusao'
									? x.dataConclusao
									: tipoDataFiltro === 'data_entrega'
										? x.dataEntrega
										: x.dataPedido;
							const dataAStr = getDataAgrupado(a) || a.dataPedido || '';
							const dataBStr = getDataAgrupado(b) || b.dataPedido || '';
							return (
								new Date(dataBStr).getTime() - new Date(dataAStr).getTime()
							);
						})
				: [];

		return {
			produtoInfo,
			varianteInfo,
			quantidadeTotal,
			receitaTotal,
			numeroPedidos,
			ticketMedio,
			precoMedio,
			vendasPorLocal: Object.entries(vendasPorLocal).map(([local, dados]) => ({
				local,
				quantidade: dados.quantidade,
				receita: dados.receita,
				pedidos: dados.pedidos.size,
			})),
			vendasPorData: Object.entries(vendasPorData)
				.map(([data, dados]) => ({
					data,
					quantidade: dados.quantidade,
					receita: dados.receita,
					pedidos: dados.pedidos.size,
				}))
				.sort((a, b) => a.data.localeCompare(b.data)),
			historicoVendas,
			itensVendidos,
			pedidosAgrupados,
			produtosVariantesAgrupados: Object.values(produtosVariantesAgrupados).map(
				(pv) => ({
					...pv,
					pedidosConcluidos: pv.pedidosConcluidos.size,
					pedidosPendentes: pv.pedidosPendentes.size,
				}),
			),
		};
	}, [
		produtoSelecionado,
		varianteSelecionada,
		pedidos,
		produtos,
		tipoFiltroPedido,
		tipoDataFiltro,
		agrupamento,
		filterByLocalVenda,
		filterByPeriod,
		filterByTipoMaquina,
		filterByTipoPedido,
	]);

	// Obter variantes disponíveis do produto selecionado
	const variantesDisponiveis = useMemo(() => {
		if (!produtoSelecionado) return [];
		const produto = produtos.find((p) => p.id === produtoSelecionado);
		if (!produto) return [];
		return produto.variations.map((v) => ({
			id: v.id,
			cor: v.cor,
			quantidade: v.quantidade,
			sku: v.sku,
			label: `${v.cor}${v.sku ? ` (${v.sku})` : ''} - ${v.quantidade} em estoque`,
			value: v.id ? `variation-${v.id}` : `cor-${v.cor}`,
		}));
	}, [produtoSelecionado, produtos]);

	// Filtrar produtos baseado na busca
	const produtosFiltrados = useMemo(() => {
		if (!buscaProduto.trim()) return produtos;
		const termo = buscaProduto.toLowerCase();
		return produtos.filter(
			(produto) =>
				produto.nome.toLowerCase().includes(termo) ||
				produto.categoria.toLowerCase().includes(termo),
		);
	}, [produtos, buscaProduto]);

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

	const margemBrutaPercentual =
		receitaLiquida > 0 ? (lucrobruto / receitaLiquida) * 100 : 0;
	const margemLucroPercentual =
		receitaLiquida > 0 ? (lucroLiquido / receitaLiquida) * 100 : 0;

	const exportarRelatorio = async () => {
		if (!relatorioRef.current) {
			toast.error('Erro ao capturar conteúdo para o PDF.');
			return;
		}

		setIsGeneratingPdf(true);
		try {
			const contentNode = relatorioRef.current.cloneNode(true) as HTMLElement;
			contentNode.querySelectorAll('.no-print').forEach((el) => {
				el.remove();
			});
			const htmlContent = contentNode.innerHTML;

			const periodLabels: { [key: string]: string } = {
				hoje: 'Hoje',
				semana: 'Esta Semana',
				'este-mes': 'Este Mês',
				'ultimos-7-dias': 'Últimos 7 dias',
				'ultimos-30-dias': 'Últimos 30 dias',
				'este-ano': 'Este Ano',
				personalizado: 'Período Personalizado',
				todos: 'Todo o Período',
			};

			const periodoLabel =
				periodo === 'personalizado' ? formatDateRange() : periodLabels[periodo];
			const localLabel =
				LOCAIS_VENDA.find((l) => l.value === localVenda)?.label ||
				'Todos os locais';
			const tipoDataFiltroLabel =
				tipoDataFiltro === 'data_conclusao'
					? 'Data de conclusão'
					: tipoDataFiltro === 'data_entrega'
						? 'Data de entrega'
						: 'Data do pedido';

			const response = await fetch('/api/gerar-pdf-relatorio', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					htmlContent,
					periodo: periodoLabel,
					tipoDataFiltro: tipoDataFiltroLabel,
					localVenda: localLabel,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Falha ao gerar o PDF no servidor.');
			}

			const pdfBlob = await response.blob();
			const url = window.URL.createObjectURL(pdfBlob);
			const link = document.createElement('a');
			link.href = url;
			link.download = `Relatorio_Porteira_de_Minas_${new Date().toISOString().split('T')[0]}.pdf`;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			window.URL.revokeObjectURL(url);

			toast.success('PDF gerado com sucesso!');
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: 'Ocorreu um erro desconhecido.',
			);
		} finally {
			setIsGeneratingPdf(false);
		}
	};

	if (
		!permissoesUsuario?.relatorios?.canView ||
		!permissoesUsuario?.relatorios?.canAdmin
	) {
		return (
			<div className="flex items-center justify-center h-64">
				<div className="text-center">
					<h3 className="text-lg font-semibold">Acesso Negado</h3>
					<p className="text-muted-foreground">
						Você não tem permissão para visualizar relatórios.
					</p>
				</div>
			</div>
		);
	}

	const getPeriodoLabel = () => {
		const periodLabels: { [key: string]: string } = {
			hoje: 'Hoje',
			semana: 'Esta Semana',
			'este-mes': 'Este Mês',
			'ultimos-7-dias': 'Últimos 7 dias',
			'ultimos-30-dias': 'Últimos 30 dias',
			'este-ano': 'Este Ano',
			personalizado: formatDateRange(),
			todos: 'Todo o Período',
		};
		return periodLabels[periodo] || periodo;
	};

	const getLocalLabel = () => {
		return (
			LOCAIS_VENDA.find((l) => l.value === localVenda)?.label ||
			'Todos os locais'
		);
	};
	return (
		<div className="min-h-screen bg-background">
			<div ref={relatorioRef} className="max-w-7xl mx-auto space-y-8 p-6">
				{/* CABEÇALHO DO RELATÓRIO */}
				<div className="bg-card rounded-lg border border-border shadow-sm p-8">
					<div className="flex flex-col space-y-6 sm:space-y-0 sm:flex-row sm:items-start sm:justify-between">
						<div className="space-y-3">
							<div className="flex items-center gap-3">
								<div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
									<FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
								</div>

								<div>
									<h1 className="text-3xl font-bold text-foreground">
										Relatório Gerencial Completo
									</h1>
									<p className="text-lg text-muted-foreground">
										{process.env.NEXT_PUBLIC_COMPANY_SYSTEM}
									</p>
								</div>
							</div>
							<div className="space-y-2">
								<div className="flex items-center gap-2 text-sm text-muted-foreground">
									<CalendarDays className="h-4 w-4" />
									<span className="font-medium">Período:</span>
									<span>{getPeriodoLabel()}</span>
								</div>
								<div className="flex items-center gap-2 text-sm text-muted-foreground">
									<CalendarDays className="h-4 w-4" />
									<span className="font-medium">Filtrar por data:</span>
									<span>
										{tipoDataFiltro === 'data_conclusao'
											? 'Data de conclusão'
											: tipoDataFiltro === 'data_entrega'
												? 'Data de entrega'
												: 'Data do pedido'}
									</span>
								</div>
								<div className="flex items-center gap-2 text-sm text-muted-foreground">
									<Building2 className="h-4 w-4" />
									<span className="font-medium">Canal de Venda:</span>
									<span>{getLocalLabel()}</span>
								</div>
								<div className="flex items-center gap-2 text-sm text-muted-foreground">
									<FileText className="h-4 w-4" />
									<span className="font-medium">Gerado em:</span>
									<span>
										{format(new Date(), "dd/MM/yyyy 'às' HH:mm", {
											locale: ptBR,
										})}
									</span>
								</div>
							</div>
						</div>

						{/* FILTROS */}
						<div
							className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:items-end sm:gap-4 no-print"
							data-tutorial="relatorios-filtros"
						>
							<div className="w-full sm:w-auto">
								<Label
									htmlFor="periodo-filtro"
									className="text-sm font-medium block mb-1"
								>
									Período
								</Label>
								<Select value={periodo} onValueChange={handlePeriodChange}>
									<SelectTrigger
										id="periodo-filtro"
										className="w-full sm:w-[180px]"
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="hoje">Hoje</SelectItem>
										<SelectItem value="semana">Esta Semana</SelectItem>
										<SelectItem value="este-mes">Este Mês</SelectItem>
										<SelectItem value="ultimos-7-dias">
											Últimos 7 dias
										</SelectItem>
										<SelectItem value="ultimos-30-dias">
											Últimos 30 dias
										</SelectItem>
										<SelectItem value="este-ano">Este Ano</SelectItem>
										<SelectItem value="personalizado">Personalizado</SelectItem>
										<SelectItem value="todos">Todo o período</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div className="w-full sm:w-auto">
								<Label
									htmlFor="tipo-data-filtro"
									className="text-sm font-medium block mb-1"
								>
									Filtrar por data
								</Label>
								<Select
									value={tipoDataFiltro}
									onValueChange={(v) =>
										setTipoDataFiltro(
											v as 'dataPedido' | 'data_conclusao' | 'data_entrega',
										)
									}
								>
									<SelectTrigger
										id="tipo-data-filtro"
										className="w-full sm:w-[180px]"
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="dataPedido">Data do pedido</SelectItem>
										<SelectItem value="data_conclusao">
											Data de conclusão
										</SelectItem>
										<SelectItem value="data_entrega">
											Data de entrega
										</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div className="w-full sm:w-auto">
								<Label
									htmlFor="local-venda-filtro"
									className="text-sm font-medium block mb-1"
								>
									Canal de Venda
								</Label>
								<Select value={localVenda} onValueChange={setLocalVenda}>
									<SelectTrigger
										id="local-venda-filtro"
										className="w-full sm:w-[180px]"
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

							<div className="w-full sm:w-auto">
								<Label
									htmlFor="tipo-maquina-filtro"
									className="text-sm font-medium block mb-1"
								>
									Tipo de Máquina
								</Label>
								<Select
									value={tipoMaquinaFiltro}
									onValueChange={setTipoMaquinaFiltro}
								>
									<SelectTrigger
										id="tipo-maquina-filtro"
										className="w-full sm:w-[180px]"
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{TIPO_MAQUINA_FILTROS.map((tipo) => (
											<SelectItem key={tipo.value} value={tipo.value}>
												{tipo.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							{periodo === 'personalizado' && (
								<div className="w-full sm:w-auto">
									<Label
										htmlFor="date-range"
										className="text-sm font-medium block mb-1"
									>
										Período Personalizado
									</Label>
									<Popover
										open={customDateOpen}
										onOpenChange={setCustomDateOpen}
									>
										<PopoverTrigger asChild>
											<Button
												id="date-range"
												variant={'outline'}
												className="w-full sm:w-[280px] justify-start text-left font-normal"
											>
												<CalendarDays className="mr-2 h-4 w-4" />
												{formatDateRange()}
											</Button>
										</PopoverTrigger>
										<PopoverContent className="w-auto p-0" align="start">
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
												numberOfMonths={2}
												locale={ptBR}
											/>
										</PopoverContent>
									</Popover>
								</div>
							)}

							<Button
								data-tutorial="relatorios-exportar"
								variant="default"
								onClick={exportarRelatorio}
								className="self-end"
								disabled={isGeneratingPdf}
							>
								{isGeneratingPdf ? (
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								) : (
									<Download className="mr-2 h-4 w-4" />
								)}
								{isGeneratingPdf ? 'Gerando PDF...' : 'Exportar PDF'}
							</Button>
						</div>
					</div>
				</div>

				{/* INDICADOR DE FILTROS ATIVOS */}
				{(localVenda !== 'todos' || tipoMaquinaFiltro !== 'todos') && (
					<div className="flex flex-wrap items-center gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
						{localVenda !== 'todos' && (
							<span className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
								<MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
								Canal:{' '}
								<span className="font-medium">
									{LOCAIS_VENDA.find((l) => l.value === localVenda)?.label}
								</span>
							</span>
						)}
						{tipoMaquinaFiltro !== 'todos' && (
							<span className="text-sm text-blue-700 dark:text-blue-300">
								Tipo máquina:{' '}
								<span className="font-medium">
									{
										TIPO_MAQUINA_FILTROS.find(
											(t) => t.value === tipoMaquinaFiltro,
										)?.label
									}
								</span>
							</span>
						)}
					</div>
				)}

				{/* ABAS PRINCIPAIS DO RELATÓRIO */}
				<Tabs
					value={abaPrincipal}
					onValueChange={(v) => setAbaPrincipal(v as 'geral' | 'individual')}
					className="w-full"
				>
					<TabsList
						className="grid w-full grid-cols-2 h-auto mb-6"
						data-tutorial="relatorios-tabs"
					>
						<TabsTrigger value="geral" className="text-base px-6 py-3">
							<FileText className="mr-2 h-4 w-4" />
							Relatório Geral Completo
						</TabsTrigger>
						<TabsTrigger value="individual" className="text-base px-6 py-3">
							<Target className="mr-2 h-4 w-4" />
							Análise Individual de Produto/Variante
						</TabsTrigger>
					</TabsList>

					<TabsContent value="geral" className="space-y-8">
						{/* CARDS DE RESUMO FINANCEIRO COMPLETO */}
						<Card className="bg-card shadow-sm">
							<CardHeader className="border-b border-border bg-muted/50">
								<CardTitle className="text-xl font-bold flex items-center gap-2">
									<DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
									Resumo Financeiro Completo
								</CardTitle>
								<CardDescription>
									Todas as métricas financeiras do período selecionado
								</CardDescription>
							</CardHeader>
							<CardContent className="p-6">
								<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
									{/* Receita Bruta */}
									<div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 border-l-4 border-l-green-500 dark:border-l-green-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-green-800 dark:text-green-300">
												Receita Bruta
											</span>
											<DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
										</div>
										<div className="text-2xl font-bold text-green-600 dark:text-green-400">
											R$ {receitaBruta.toFixed(2)}
										</div>
										<p className="text-xs text-green-700 dark:text-green-400 mt-1">
											Venda cheia sem descontar taxas
										</p>
									</div>

									{/* Receita Líquida */}
									<div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-4 border-l-4 border-l-emerald-500 dark:border-l-emerald-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
												Receita Líquida
											</span>
											<DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
										</div>
										<div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
											R$ {receitaLiquida.toFixed(2)}
										</div>
										<p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
											Valor real após descontar todas as taxas
										</p>
									</div>

									{/* Custo dos Produtos */}
									<div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 border-l-4 border-l-blue-500 dark:border-l-blue-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-blue-800 dark:text-blue-300">
												Custo dos Produtos
											</span>
											<Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
										</div>
										<div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
											R$ {custoProdutosVendidos.toFixed(2)}
										</div>
										<p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
											CMV - Custo da mercadoria vendida
										</p>
									</div>

									{/* Custos Operacionais */}
									<div className="bg-orange-50 dark:bg-orange-950/30 rounded-lg p-4 border-l-4 border-l-orange-500 dark:border-l-orange-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-orange-800 dark:text-orange-300">
												Custos Operacionais
											</span>
											<TrendingDown className="h-4 w-4 text-orange-600 dark:text-orange-400" />
										</div>
										<div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
											R$ {totalCustos.toFixed(2)}
										</div>
										<p className="text-xs text-orange-700 dark:text-orange-400 mt-1">
											Despesas e custos fixos
										</p>
									</div>

									{/* Perdas */}
									<div className="bg-red-50 dark:bg-red-950/30 rounded-lg p-4 border-l-4 border-l-red-500 dark:border-l-red-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-red-800 dark:text-red-300">
												Perdas
											</span>
											<ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400" />
										</div>
										<div className="text-2xl font-bold text-red-600 dark:text-red-400">
											R$ {totalPerdas.toFixed(2)}
										</div>
										<p className="text-xs text-red-700 dark:text-red-400 mt-1">
											Prejuízo com produtos
										</p>
									</div>

									{/* Custo Matéria-Prima */}
									<div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 border-l-4 border-l-amber-500 dark:border-l-amber-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-amber-800 dark:text-amber-300">
												Custo Matéria-Prima
											</span>
											<Package className="h-4 w-4 text-amber-600 dark:text-amber-400" />
										</div>
										<div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
											R$ {valorTotalMateriaPrima.toFixed(2)}
										</div>
										<p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
											Custo total dos materiais em estoque
										</p>
									</div>

									{/* Lucro Bruto */}
									<div className="bg-cyan-50 dark:bg-cyan-950/30 rounded-lg p-4 border-l-4 border-l-cyan-500 dark:border-l-cyan-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-cyan-800 dark:text-cyan-300">
												Lucro Bruto
											</span>
											<Target className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
										</div>
										<div
											className={`text-2xl font-bold ${lucrobruto >= 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-red-600 dark:text-red-400'}`}
										>
											R$ {lucrobruto.toFixed(2)}
										</div>
										<p className="text-xs text-cyan-700 dark:text-cyan-400 mt-1">
											Receita líquida - Custo dos produtos
										</p>
									</div>

									{/* Lucro Líquido */}
									<div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-4 border-l-4 border-l-emerald-500 dark:border-l-emerald-400">
										<div className="flex items-center justify-between mb-2">
											<span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
												Lucro Líquido
											</span>
											<PiggyBank className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
										</div>
										<div
											className={`text-2xl font-bold ${lucroLiquido >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
										>
											R$ {lucroLiquido.toFixed(2)}
										</div>
										<p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
											Resultado final após todos os custos
										</p>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* CARD EXPLICATIVO DAS MÉTRICAS */}
						<Card className="bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
							<CardHeader>
								<CardTitle className="text-lg font-bold flex items-center gap-2 text-blue-800 dark:text-blue-200">
									<Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
									Entendendo as Métricas Financeiras
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
									<div className="space-y-3">
										<div className="flex items-start gap-3">
											<div className="w-3 h-3 bg-cyan-500 dark:bg-cyan-400 rounded-full mt-1 flex-shrink-0"></div>
											<div>
												<p className="font-semibold text-cyan-800 dark:text-cyan-200">
													Lucro Bruto
												</p>
												<p className="text-foreground text-xs leading-relaxed">
													Mostra quanto você ganha com as vendas após descontar
													taxas de imposto, taxa da maquininha, taxa de comissão
													do marketplace, frete e custo dos produtos.
												</p>
											</div>
										</div>
										<div className="flex items-start gap-3">
											<div className="w-3 h-3 bg-green-500 dark:bg-green-400 rounded-full mt-1 flex-shrink-0"></div>
											<div>
												<p className="font-semibold text-green-800 dark:text-green-200">
													Receita Bruta vs Líquida
												</p>
												<p className="text-foreground text-xs leading-relaxed">
													A receita bruta é o valor total das vendas. A líquida
													é o que realmente entra na conta após descontar todas
													as taxas e comissões.
												</p>
											</div>
										</div>
									</div>
									<div className="space-y-3">
										<div className="flex items-start gap-3">
											<div className="w-3 h-3 bg-emerald-500 dark:bg-emerald-400 rounded-full mt-1 flex-shrink-0"></div>
											<div>
												<p className="font-semibold text-emerald-800 dark:text-emerald-200">
													Lucro Líquido
												</p>
												<p className="text-foreground text-xs leading-relaxed">
													É o resultado final do seu negócio após descontar
													todos os custos: produtos, despesas operacionais e
													perdas. É o que realmente sobra.
												</p>
											</div>
										</div>
										<div className="flex items-start gap-3">
											<div className="w-3 h-3 bg-amber-500 dark:bg-amber-400 rounded-full mt-1 flex-shrink-0"></div>
											<div>
												<p className="font-semibold text-amber-800 dark:text-amber-200">
													Custo Matéria-Prima
												</p>
												<p className="text-foreground text-xs leading-relaxed">
													Representa o valor investido em materiais que ainda
													estão em estoque, importante para controle de capital
													de giro.
												</p>
											</div>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* ANÁLISE DETALHADA EM ABAS */}
						<Card className="bg-card shadow-sm">
							<CardHeader className="border-b border-border bg-muted/50">
								<CardTitle className="text-xl font-bold flex items-center gap-2">
									<BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
									Análise Detalhada por Categoria
								</CardTitle>
							</CardHeader>
							<CardContent className="p-0">
								<Tabs defaultValue="geral" className="w-full">
									<TabsList className="grid w-full grid-cols-5 h-auto m-6 mb-0">
										<TabsTrigger value="geral" className="text-sm px-4 py-2">
											Visão Geral
										</TabsTrigger>
										<TabsTrigger value="vendas" className="text-sm px-4 py-2">
											Análise de Vendas
										</TabsTrigger>
										<TabsTrigger
											value="variantes"
											className="text-sm px-4 py-2"
										>
											Análise de Variantes
										</TabsTrigger>
										<TabsTrigger value="estoque" className="text-sm px-4 py-2">
											Análise de Estoque
										</TabsTrigger>
										<TabsTrigger
											value="financeiro"
											className="text-sm px-4 py-2"
										>
											Análise Financeira
										</TabsTrigger>
									</TabsList>

									<TabsContent value="geral" className="p-6 space-y-6">
										<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
											{/* Resumo de Vendas */}
											<Card className="border-l-4 border-l-blue-500 dark:border-l-blue-400">
												<CardHeader className="pb-3">
													<CardTitle className="flex items-center gap-2 text-lg">
														<ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
														Resumo de Vendas
													</CardTitle>
												</CardHeader>
												<CardContent className="space-y-3">
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Pedidos no período:
														</span>
														<span className="font-bold text-lg">
															{pedidosNoPeriodo}
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Itens vendidos:
														</span>
														<span className="font-bold text-lg">
															{itensVendidos}
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Ticket Médio:
														</span>
														<span className="font-bold text-lg">
															R$ {ticketMedio.toFixed(2)}
														</span>
													</div>
												</CardContent>
											</Card>

											{/* Resumo de Estoque */}
											<Card className="border-l-4 border-l-green-500 dark:border-l-green-400">
												<CardHeader className="pb-3">
													<CardTitle className="flex items-center gap-2 text-lg">
														<Package className="h-5 w-5 text-green-600 dark:text-green-400" />
														Resumo de Estoque
													</CardTitle>
												</CardHeader>
												<CardContent className="space-y-3">
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Produtos únicos:
														</span>
														<span className="font-bold text-lg">
															{produtos.length}
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Itens em estoque:
														</span>
														<span className="font-bold text-lg">
															{totalItensEstoque}
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Valor em estoque:
														</span>
														<span className="font-bold text-lg">
															R$ {valorTotalEstoque.toFixed(2)}
														</span>
													</div>
												</CardContent>
											</Card>

											{/* Indicadores de Performance */}
											<Card className="border-l-4 border-l-emerald-500 dark:border-l-emerald-400 md:col-span-2 xl:col-span-1">
												<CardHeader className="pb-3">
													<CardTitle className="flex items-center gap-2 text-lg">
														<TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
														Indicadores de Performance
													</CardTitle>
												</CardHeader>
												<CardContent className="space-y-3">
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Margem Bruta %:
														</span>
														<span className="font-bold text-lg">
															{margemBrutaPercentual.toFixed(1)}%
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Margem Líquida %:
														</span>
														<span className="font-bold text-lg">
															{margemLucroPercentual.toFixed(1)}%
														</span>
													</div>
													<div className="flex justify-between items-center">
														<span className="text-sm text-muted-foreground">
															Produtos baixo estoque:
														</span>
														<span className="font-bold text-lg text-red-600 dark:text-red-400">
															{produtosBaixoEstoque.length}
														</span>
													</div>
												</CardContent>
											</Card>
										</div>

										{/* Vendas por Local */}
										{Object.keys(vendasPorLocal).length > 0 && (
											<Card>
												<CardHeader>
													<CardTitle className="text-lg flex items-center gap-2">
														<MapPin className="h-5 w-5 text-blue-600 dark:text-blue-400" />
														Performance por Canal de Venda
													</CardTitle>
													<CardDescription>
														Análise detalhada de vendas por canal no período
														selecionado
													</CardDescription>
												</CardHeader>
												<CardContent>
													<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
														{Object.entries(vendasPorLocal)
															.sort(([, a], [, b]) => b.receita - a.receita)
															.map(([local, dados]) => (
																<div
																	key={local}
																	className="border border-border rounded-lg p-4 space-y-3 bg-muted"
																>
																	<div className="flex items-center justify-between">
																		<h4 className="font-semibold text-sm">
																			{local}
																		</h4>
																		<Badge
																			variant="secondary"
																			className="text-xs"
																		>
																			{dados.quantidade} vendas
																		</Badge>
																	</div>
																	<div className="text-xl font-bold text-green-600 dark:text-green-400">
																		R$ {dados.receita.toFixed(2)}
																	</div>
																	<div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
																		<div>
																			<span className="block">
																				Ticket médio:
																			</span>
																			<span className="font-medium">
																				R${' '}
																				{dados.quantidade > 0
																					? (
																							dados.receita / dados.quantidade
																						).toFixed(2)
																					: '0.00'}
																			</span>
																		</div>
																		<div>
																			<span className="block">
																				Participação:
																			</span>
																			<span className="font-medium">
																				{receitaLiquida > 0
																					? (
																							(dados.receita / receitaLiquida) *
																							100
																						).toFixed(1)
																					: 0}
																				%
																			</span>
																		</div>
																	</div>
																</div>
															))}
													</div>
												</CardContent>
											</Card>
										)}
									</TabsContent>

									<TabsContent value="vendas" className="p-6 space-y-6">
										{/* Top 15 Produtos Mais Vendidos */}
										<Card>
											<CardHeader>
												<CardTitle className="text-lg">
													Top 15 Produtos Mais Vendidos
												</CardTitle>
												<CardDescription>
													Produtos com maior receita no período selecionado
												</CardDescription>
											</CardHeader>
											<CardContent>
												{produtosMaisVendidos.length > 0 ? (
													<div className="overflow-x-auto">
														<Table>
															<TableHeader>
																<TableRow>
																	<TableHead className="w-[60px] font-semibold">
																		Posição
																	</TableHead>
																	<TableHead className="font-semibold">
																		Produto
																	</TableHead>
																	<TableHead className="text-center font-semibold">
																		Qtd. Vendida
																	</TableHead>
																	<TableHead className="text-right font-semibold">
																		Receita Total
																	</TableHead>
																	<TableHead className="text-right font-semibold">
																		Preço Médio
																	</TableHead>
																	<TableHead className="text-right font-semibold">
																		Participação
																	</TableHead>
																</TableRow>
															</TableHeader>
															<TableBody>
																{produtosMaisVendidos.map((produto, index) => (
																	<TableRow
																		key={produto.produtoId}
																		className={
																			index < 3
																				? 'bg-yellow-50 dark:bg-yellow-950/20'
																				: ''
																		}
																	>
																		<TableCell>
																			<Badge
																				variant={
																					index < 3 ? 'default' : 'secondary'
																				}
																			>
																				{index + 1}º
																			</Badge>
																		</TableCell>
																		<TableCell className="font-medium">
																			{produto.nome}
																		</TableCell>
																		<TableCell className="text-center">
																			{produto.quantidade}
																		</TableCell>
																		<TableCell className="text-right font-mono">
																			R$ {produto.receita.toFixed(2)}
																		</TableCell>
																		<TableCell className="text-right font-mono">
																			R${' '}
																			{(
																				produto.receita / produto.quantidade
																			).toFixed(2)}
																		</TableCell>
																		<TableCell className="text-right">
																			{receitaLiquida > 0
																				? (
																						(produto.receita / receitaLiquida) *
																						100
																					).toFixed(1)
																				: 0}
																			%
																		</TableCell>
																	</TableRow>
																))}
															</TableBody>
														</Table>
													</div>
												) : (
													<div className="text-center py-8">
														<p className="text-muted-foreground">
															Nenhuma venda registrada no período selecionado.
														</p>
													</div>
												)}
											</CardContent>
										</Card>
									</TabsContent>

									<TabsContent value="variantes" className="p-6 space-y-6">
										<div className="space-y-4">
											<div>
												<CardTitle className="text-lg mb-2">
													Relatório Completo de Variantes Vendidas
												</CardTitle>
												<CardDescription>
													Análise detalhada de cada variante de produto vendida
													no período selecionado, incluindo quantidade, receita,
													ticket médio e participação nas vendas.
												</CardDescription>
											</div>

											{vendasPorVariante.length > 0 ? (
												<>
													{/* Resumo Estatístico */}
													<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
														<Card className="border-l-4 border-l-blue-500 dark:border-l-blue-400">
															<CardHeader className="pb-3">
																<CardTitle className="text-sm font-medium text-muted-foreground">
																	Total de Variantes
																</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{vendasPorVariante.length}
																</div>
																<p className="text-xs text-muted-foreground mt-1">
																	Variantes únicas vendidas
																</p>
															</CardContent>
														</Card>

														<Card className="border-l-4 border-l-green-500 dark:border-l-green-400">
															<CardHeader className="pb-3">
																<CardTitle className="text-sm font-medium text-muted-foreground">
																	Total de Unidades
																</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{vendasPorVariante.reduce(
																		(acc, v) => acc + v.quantidade,
																		0,
																	)}
																</div>
																<p className="text-xs text-muted-foreground mt-1">
																	Itens vendidos no período
																</p>
															</CardContent>
														</Card>

														<Card className="border-l-4 border-l-emerald-500 dark:border-l-emerald-400">
															<CardHeader className="pb-3">
																<CardTitle className="text-sm font-medium text-muted-foreground">
																	Receita Total Variantes
																</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold text-green-600 dark:text-green-400">
																	R${' '}
																	{vendasPorVariante
																		.reduce((acc, v) => acc + v.receita, 0)
																		.toFixed(2)}
																</div>
																<p className="text-xs text-muted-foreground mt-1">
																	Soma de todas as variantes
																</p>
															</CardContent>
														</Card>

														<Card className="border-l-4 border-l-amber-500 dark:border-l-amber-400">
															<CardHeader className="pb-3">
																<CardTitle className="text-sm font-medium text-muted-foreground">
																	Preço Médio
																</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	R${' '}
																	{vendasPorVariante.length > 0
																		? (
																				vendasPorVariante.reduce(
																					(acc, v) => acc + v.precoMedio,
																					0,
																				) / vendasPorVariante.length
																			).toFixed(2)
																		: '0.00'}
																</div>
																<p className="text-xs text-muted-foreground mt-1">
																	Média de preço por variante
																</p>
															</CardContent>
														</Card>
													</div>

													{/* Tabela Completa de Variantes */}
													<Card>
														<CardHeader>
															<CardTitle className="text-lg">
																Detalhamento por Variante
															</CardTitle>
															<CardDescription>
																Lista completa de todas as variantes vendidas,
																ordenadas por receita (maior para menor)
															</CardDescription>
														</CardHeader>
														<CardContent>
															<div className="overflow-x-auto">
																<Table>
																	<TableHeader>
																		<TableRow>
																			<TableHead className="w-[60px] font-semibold">
																				#
																			</TableHead>
																			<TableHead className="font-semibold min-w-[200px]">
																				Produto
																			</TableHead>
																			<TableHead className="font-semibold">
																				Categoria
																			</TableHead>
																			<TableHead className="font-semibold text-center">
																				Cor/Variação
																			</TableHead>
																			<TableHead className="font-semibold text-center">
																				Qtd. Vendida
																			</TableHead>
																			<TableHead className="font-semibold text-right">
																				Preço Médio
																			</TableHead>
																			<TableHead className="font-semibold text-right">
																				Receita Total
																			</TableHead>
																			<TableHead className="font-semibold text-center">
																				Pedidos
																			</TableHead>
																			<TableHead className="font-semibold text-right">
																				Ticket Médio
																			</TableHead>
																			<TableHead className="font-semibold text-right">
																				Participação
																			</TableHead>
																		</TableRow>
																	</TableHeader>
																	<TableBody>
																		{vendasPorVariante.map(
																			(variante, index) => {
																				const participacao =
																					receitaLiquida > 0
																						? (variante.receita /
																								receitaLiquida) *
																							100
																						: 0;
																				return (
																					<TableRow
																						key={`${variante.produtoId}-${variante.variationId || variante.cor}`}
																						className={
																							index < 5
																								? 'bg-yellow-50 dark:bg-yellow-950/20'
																								: ''
																						}
																					>
																						<TableCell>
																							<Badge
																								variant={
																									index < 5
																										? 'default'
																										: 'secondary'
																								}
																							>
																								{index + 1}º
																							</Badge>
																						</TableCell>
																						<TableCell className="font-medium">
																							{variante.nome}
																						</TableCell>
																						<TableCell>
																							<Badge
																								variant="outline"
																								className="text-xs"
																							>
																								{variante.categoria}
																							</Badge>
																						</TableCell>
																						<TableCell className="text-center">
																							<div className="flex items-center justify-center gap-2">
																								{variante.cor !==
																									'Não informado' && (
																									<span
																										className="w-4 h-4 rounded-full border border-border flex-shrink-0"
																										style={{
																											backgroundColor:
																												getCorHex(variante.cor),
																										}}
																										title={variante.cor}
																									/>
																								)}
																								<span className="text-sm">
																									{variante.cor}
																								</span>
																							</div>
																						</TableCell>
																						<TableCell className="text-center font-semibold">
																							{variante.quantidade}
																						</TableCell>
																						<TableCell className="text-right font-mono">
																							R${' '}
																							{variante.precoMedio.toFixed(2)}
																						</TableCell>
																						<TableCell className="text-right font-mono font-bold text-green-600 dark:text-green-400">
																							R$ {variante.receita.toFixed(2)}
																						</TableCell>
																						<TableCell className="text-center">
																							<Badge variant="secondary">
																								{variante.pedidos}
																							</Badge>
																						</TableCell>
																						<TableCell className="text-right font-mono text-sm">
																							R${' '}
																							{variante.ticketMedio.toFixed(2)}
																						</TableCell>
																						<TableCell className="text-right">
																							<div className="flex items-center justify-end gap-2">
																								<span className="font-medium">
																									{participacao.toFixed(1)}%
																								</span>
																								<div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
																									<div
																										className="h-full bg-blue-500 transition-all"
																										style={{
																											width: `${Math.min(participacao, 100)}%`,
																										}}
																									/>
																								</div>
																							</div>
																						</TableCell>
																					</TableRow>
																				);
																			},
																		)}
																	</TableBody>
																</Table>
															</div>
														</CardContent>
													</Card>

													{/* Análise por Categoria */}
													{vendasPorVariante.length > 0 && (
														<Card>
															<CardHeader>
																<CardTitle className="text-lg">
																	Análise por Categoria
																</CardTitle>
																<CardDescription>
																	Resumo de vendas agrupadas por categoria de
																	produto
																</CardDescription>
															</CardHeader>
															<CardContent>
																<div className="space-y-3">
																	{Object.entries(
																		vendasPorVariante.reduce(
																			(acc, v) => {
																				const cat =
																					v.categoria || 'Não definido';
																				if (!acc[cat]) {
																					acc[cat] = {
																						quantidade: 0,
																						receita: 0,
																						variantes: 0,
																					};
																				}
																				acc[cat].quantidade += v.quantidade;
																				acc[cat].receita += v.receita;
																				acc[cat].variantes += 1;
																				return acc;
																			},
																			{} as Record<
																				string,
																				{
																					quantidade: number;
																					receita: number;
																					variantes: number;
																				}
																			>,
																		),
																	)
																		.sort(
																			([, a], [, b]) => b.receita - a.receita,
																		)
																		.map(([categoria, dados]) => (
																			<div
																				key={categoria}
																				className="flex justify-between items-center py-3 border-b last:border-none"
																			>
																				<div className="flex-1">
																					<div className="flex items-center gap-2">
																						<span className="font-semibold capitalize">
																							{categoria}
																						</span>
																						<Badge
																							variant="outline"
																							className="text-xs"
																						>
																							{dados.variantes} variante
																							{dados.variantes !== 1 ? 's' : ''}
																						</Badge>
																					</div>
																					<div className="text-xs text-muted-foreground mt-1">
																						{dados.quantidade} unidades vendidas
																					</div>
																				</div>
																				<div className="text-right">
																					<div className="font-mono font-bold text-lg">
																						R$ {dados.receita.toFixed(2)}
																					</div>
																					<div className="text-xs text-muted-foreground">
																						{receitaLiquida > 0
																							? (
																									(dados.receita /
																										receitaLiquida) *
																									100
																								).toFixed(1)
																							: 0}
																						% do total
																					</div>
																				</div>
																			</div>
																		))}
																</div>
															</CardContent>
														</Card>
													)}
												</>
											) : (
												<div className="text-center py-12">
													<Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
													<p className="text-lg font-semibold text-muted-foreground">
														Nenhuma variante vendida no período selecionado
													</p>
													<p className="text-sm text-muted-foreground mt-2">
														Tente ajustar o período ou o canal de venda para ver
														os resultados.
													</p>
												</div>
											)}
										</div>
									</TabsContent>

									<TabsContent value="estoque" className="p-6 space-y-6">
										{/* Alerta de Estoque */}
										<Card>
											<CardHeader>
												<CardTitle className="text-lg">
													Alerta de Estoque
												</CardTitle>
												<CardDescription>
													Produtos com quantidade total abaixo de 20 unidades -
													Ação necessária
												</CardDescription>
											</CardHeader>
											<CardContent>
												{produtosBaixoEstoque.length > 0 ? (
													<div className="overflow-x-auto">
														<Table>
															<TableHeader>
																<TableRow>
																	<TableHead className="font-semibold">
																		Produto
																	</TableHead>
																	<TableHead className="font-semibold">
																		Categoria
																	</TableHead>
																	<TableHead className="text-center font-semibold">
																		Estoque Atual
																	</TableHead>
																	<TableHead className="text-right font-semibold">
																		Valor Unitário
																	</TableHead>
																	<TableHead className="text-right font-semibold">
																		Valor Total em Estoque
																	</TableHead>
																	<TableHead className="text-center font-semibold">
																		Status
																	</TableHead>
																</TableRow>
															</TableHeader>
															<TableBody>
																{produtosBaixoEstoque.map((produto) => {
																	const totalQuantity =
																		getTotalQuantity(produto);
																	const valorUnitario = Number(
																		produto.preco || 0,
																	);
																	const valorTotal =
																		totalQuantity * valorUnitario;
																	return (
																		<TableRow key={produto.id}>
																			<TableCell className="font-medium">
																				{produto.nome}
																			</TableCell>
																			<TableCell>{produto.categoria}</TableCell>
																			<TableCell className="text-center">
																				<Badge variant="destructive">
																					{totalQuantity} unidades
																				</Badge>
																			</TableCell>
																			<TableCell className="text-right font-mono">
																				R$ {valorUnitario.toFixed(2)}
																			</TableCell>
																			<TableCell className="text-right font-mono">
																				R$ {valorTotal.toFixed(2)}
																			</TableCell>
																			<TableCell className="text-center">
																				<Badge
																					variant={
																						totalQuantity < 10
																							? 'destructive'
																							: 'secondary'
																					}
																				>
																					{totalQuantity < 10
																						? 'Crítico'
																						: 'Baixo'}
																				</Badge>
																			</TableCell>
																		</TableRow>
																	);
																})}
															</TableBody>
														</Table>
													</div>
												) : (
													<div className="text-center py-8">
														<p className="text-muted-foreground">
															Nenhum produto com baixo estoque.
														</p>
													</div>
												)}
											</CardContent>
										</Card>
									</TabsContent>

									<TabsContent value="financeiro" className="p-6">
										<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
											<Card>
												<CardHeader>
													<CardTitle className="text-lg">
														Custos por Categoria
													</CardTitle>
													<CardDescription>
														Distribuição dos seus gastos no período
													</CardDescription>
												</CardHeader>
												<CardContent>
													{Object.keys(custosPorCategoria).length > 0 ? (
														<div className="space-y-3">
															{Object.entries(custosPorCategoria)
																.sort(([, a], [, b]) => b - a)
																.map(([categoria, valor]) => (
																	<div
																		key={categoria}
																		className="flex justify-between items-center py-3 border-b last:border-none"
																	>
																		<span className="font-medium capitalize">
																			{categoria.replace(/-/g, ' ')}
																		</span>
																		<div className="text-right">
																			<div className="font-mono font-bold">
																				R$ {valor.toFixed(2)}
																			</div>
																			<div className="text-xs text-muted-foreground">
																				{totalCustos > 0
																					? (
																							(valor / totalCustos) *
																							100
																						).toFixed(1)
																					: 0}
																				% do total
																			</div>
																		</div>
																	</div>
																))}
															<div className="pt-3 border-t-2 flex justify-between items-center font-bold">
																<span>Total de Custos</span>
																<span className="font-mono text-lg">
																	R$ {totalCustos.toFixed(2)}
																</span>
															</div>
														</div>
													) : (
														<div className="text-center py-8">
															<p className="text-muted-foreground">
																Nenhum custo registrado no período.
															</p>
														</div>
													)}
												</CardContent>
											</Card>

											<Card>
												<CardHeader>
													<CardTitle className="text-lg">
														Perdas por Motivo
													</CardTitle>
													<CardDescription>
														Causas do prejuízo com produtos no período
													</CardDescription>
												</CardHeader>
												<CardContent>
													{Object.keys(perdasPorMotivo).length > 0 ? (
														<div className="space-y-3">
															{Object.entries(perdasPorMotivo)
																.sort(([, a], [, b]) => b - a)
																.map(([motivo, valor]) => (
																	<div
																		key={motivo}
																		className="flex justify-between items-center py-3 border-b last:border-none"
																	>
																		<span className="font-medium capitalize">
																			{motivo}
																		</span>
																		<div className="text-right">
																			<div className="font-mono font-bold">
																				R$ {valor.toFixed(2)}
																			</div>
																			<div className="text-xs text-muted-foreground">
																				{totalPerdas > 0
																					? (
																							(valor / totalPerdas) *
																							100
																						).toFixed(1)
																					: 0}
																				% do total
																			</div>
																		</div>
																	</div>
																))}
															<div className="pt-3 border-t-2 flex justify-between items-center font-bold">
																<span>Total de Perdas</span>
																<span className="font-mono text-lg">
																	R$ {totalPerdas.toFixed(2)}
																</span>
															</div>
														</div>
													) : (
														<div className="text-center py-8">
															<p className="text-muted-foreground">
																Nenhuma perda registrada no período.
															</p>
														</div>
													)}
												</CardContent>
											</Card>
										</div>
									</TabsContent>
								</Tabs>
							</CardContent>
						</Card>

						{/* DEMONSTRATIVO DE RESULTADOS DETALHADO */}
						<Card className="bg-card shadow-sm">
							<CardHeader className="border-b border-border bg-muted/50">
								<CardTitle className="text-xl font-bold flex items-center gap-2">
									<Landmark className="h-5 w-5 text-blue-600 dark:text-blue-400" />
									Demonstrativo de Resultados (DRE)
								</CardTitle>
								<CardDescription>
									Análise financeira completa do período
								</CardDescription>
							</CardHeader>
							<CardContent className="p-6">
								<div className="bg-muted rounded-lg p-6">
									<Table>
										<TableBody>
											<TableRow className="border-b-2">
												<TableCell className="font-bold text-lg">
													Receita Bruta
												</TableCell>
												<TableCell className="text-right font-mono text-lg font-bold text-green-600 dark:text-green-400">
													R$ {receitaBruta.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm font-medium">
													100.0%
												</TableCell>
											</TableRow>
											<TableRow>
												<TableCell className="font-medium pl-4">
													(-) Taxas e Comissões
												</TableCell>
												<TableCell className="text-right font-mono text-red-600 dark:text-red-400">
													R$ {(receitaBruta - receitaLiquida).toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm text-muted-foreground">
													{receitaBruta > 0
														? (
																((receitaBruta - receitaLiquida) /
																	receitaBruta) *
																100
															).toFixed(1)
														: 0}
													%
												</TableCell>
											</TableRow>
											<TableRow className="border-t border-b-2">
												<TableCell className="font-bold">
													= Receita Líquida
												</TableCell>
												<TableCell className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
													R$ {receitaLiquida.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm font-medium">
													{receitaBruta > 0
														? ((receitaLiquida / receitaBruta) * 100).toFixed(1)
														: 0}
													%
												</TableCell>
											</TableRow>
											<TableRow>
												<TableCell className="font-medium pl-4">
													(-) Custo dos Produtos Vendidos
												</TableCell>
												<TableCell className="text-right font-mono text-red-600 dark:text-red-400">
													R$ {custoProdutosVendidos.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm text-muted-foreground">
													{receitaBruta > 0
														? (
																(custoProdutosVendidos / receitaBruta) *
																100
															).toFixed(1)
														: 0}
													%
												</TableCell>
											</TableRow>
											<TableRow className="border-t-2 bg-cyan-50 dark:bg-cyan-950/30">
												<TableCell className="font-bold text-lg">
													= Lucro Bruto
												</TableCell>
												<TableCell
													className={`text-right font-mono font-bold text-lg ${lucrobruto >= 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-red-600 dark:text-red-400'}`}
												>
													R$ {lucrobruto.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm font-bold">
													{margemBrutaPercentual.toFixed(1)}%
												</TableCell>
											</TableRow>
											<TableRow>
												<TableCell className="font-medium pl-4">
													(-) Custos Operacionais
												</TableCell>
												<TableCell className="text-right font-mono text-red-600 dark:text-red-400">
													R$ {totalCustos.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm text-muted-foreground">
													{receitaBruta > 0
														? ((totalCustos / receitaBruta) * 100).toFixed(1)
														: 0}
													%
												</TableCell>
											</TableRow>
											<TableRow>
												<TableCell className="font-medium pl-4">
													(-) Perdas
												</TableCell>
												<TableCell className="text-right font-mono text-red-600 dark:text-red-400">
													R$ {totalPerdas.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm text-muted-foreground">
													{receitaBruta > 0
														? ((totalPerdas / receitaBruta) * 100).toFixed(1)
														: 0}
													%
												</TableCell>
											</TableRow>
											<TableRow className="border-t-2 bg-emerald-50 dark:bg-emerald-950/30">
												<TableCell className="font-bold text-xl">
													= Lucro Líquido
												</TableCell>
												<TableCell
													className={`text-right font-mono font-bold text-xl ${lucroLiquido >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
												>
													R$ {lucroLiquido.toFixed(2)}
												</TableCell>
												<TableCell className="text-right text-sm font-bold">
													{margemLucroPercentual.toFixed(1)}%
												</TableCell>
											</TableRow>
										</TableBody>
									</Table>
								</div>

								{/* Indicadores Adicionais */}
								<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
									<div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
										<h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
											Indicadores de Vendas
										</h4>
										<div className="space-y-2 text-sm text-foreground">
											<div className="flex justify-between">
												<span>Pedidos concluídos:</span>
												<span className="font-medium">{pedidosNoPeriodo}</span>
											</div>
											<div className="flex justify-between">
												<span>Itens vendidos:</span>
												<span className="font-medium">{itensVendidos}</span>
											</div>
											<div className="flex justify-between">
												<span>Ticket médio:</span>
												<span className="font-medium">
													R$ {ticketMedio.toFixed(2)}
												</span>
											</div>
										</div>
									</div>

									<div className="bg-green-50 dark:bg-green-950 rounded-lg p-4 border border-green-200 dark:border-green-800">
										<h4 className="font-semibold text-green-800 dark:text-green-200 mb-3">
											Indicadores de Estoque
										</h4>
										<div className="space-y-2 text-sm text-foreground">
											<div className="flex justify-between">
												<span>Produtos únicos:</span>
												<span className="font-medium">{produtos.length}</span>
											</div>
											<div className="flex justify-between">
												<span>Itens em estoque:</span>
												<span className="font-medium">{totalItensEstoque}</span>
											</div>
											<div className="flex justify-between">
												<span>Valor em estoque:</span>
												<span className="font-medium">
													R$ {valorTotalEstoque.toFixed(2)}
												</span>
											</div>
										</div>
									</div>

									<div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
										<h4 className="font-semibold text-amber-800 dark:text-amber-200 mb-3">
											Alertas e Controles
										</h4>
										<div className="space-y-2 text-sm text-foreground">
											<div className="flex justify-between">
												<span>Produtos baixo estoque:</span>
												<span className="font-medium text-red-600 dark:text-red-400">
													{produtosBaixoEstoque.length}
												</span>
											</div>
											<div className="flex justify-between">
												<span>Custo matéria-prima:</span>
												<span className="font-medium">
													R$ {valorTotalMateriaPrima.toFixed(2)}
												</span>
											</div>
											<div className="flex justify-between">
												<span>Giro de estoque:</span>
												<span className="font-medium">
													{valorTotalEstoque > 0
														? (
																custoProdutosVendidos / valorTotalEstoque
															).toFixed(2)
														: 0}
													x
												</span>
											</div>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* RODAPÉ DO RELATÓRIO */}
						<div className="bg-card rounded-lg border border-border shadow-sm p-6 text-center text-sm text-muted-foreground">
							<Separator className="mb-4" />
							<p>
								Relatório Gerencial Completo gerado automaticamente pelo sistema{' '}
								{process.env.NEXT_PUBLIC_COMPANY_SYSTEM} em{' '}
								{format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
							</p>
							<p className="mt-1">
								Este documento contém informações confidenciais e deve ser
								tratado com sigilo.
							</p>
						</div>
					</TabsContent>

					<TabsContent value="individual" className="space-y-6">
						{/* Análise Individual de Produto/Variante */}
						<Card>
							<CardHeader>
								<CardTitle className="text-xl flex items-center gap-2">
									<Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
									Análise Individual de Produto/Variante
								</CardTitle>
								<CardDescription>
									Selecione um produto e opcionalmente uma variante para ver
									estatísticas detalhadas de vendas
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								{/* Campo de Pesquisa */}
								<div>
									<Label
										htmlFor="busca-produto"
										className="text-sm font-medium mb-2 block"
									>
										Pesquisar Produto
									</Label>
									<div className="relative">
										<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
										<Input
											id="busca-produto"
											type="text"
											placeholder="Digite o nome ou categoria do produto..."
											value={buscaProduto}
											onChange={(e) => setBuscaProduto(e.target.value)}
											className="pl-10"
										/>
									</div>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div>
										<Label
											htmlFor="produto-select-individual"
											className="text-sm font-medium mb-2 block"
										>
											Produto
										</Label>
										<Select
											value={produtoSelecionado}
											onValueChange={(value) => {
												setProdutoSelecionado(value);
												setVarianteSelecionada(''); // Reset variante ao trocar produto
												setBuscaProduto(''); // Limpar busca ao selecionar
											}}
										>
											<SelectTrigger id="produto-select-individual">
												<SelectValue placeholder="Selecione um produto" />
											</SelectTrigger>
											<SelectContent className="max-h-[300px]">
												<SelectItem value="todos">Todos os produtos</SelectItem>
												{produtosFiltrados.length > 0 ? (
													produtosFiltrados.map((produto) => (
														<SelectItem key={produto.id} value={produto.id}>
															{produto.nome} - {produto.categoria}
														</SelectItem>
													))
												) : (
													<div className="px-2 py-6 text-center text-sm text-muted-foreground">
														Nenhum produto encontrado
													</div>
												)}
											</SelectContent>
										</Select>
										{buscaProduto.trim() && (
											<p className="text-xs text-muted-foreground mt-1">
												{produtosFiltrados.length} produto(s) encontrado(s)
											</p>
										)}
									</div>

									<div>
										<Label
											htmlFor="variante-select-individual"
											className="text-sm font-medium mb-2 block"
										>
											Variante (Opcional)
										</Label>
										<Select
											value={varianteSelecionada || 'todas'}
											onValueChange={(value) =>
												setVarianteSelecionada(value === 'todas' ? '' : value)
											}
											disabled={
												!produtoSelecionado || produtoSelecionado === 'todos'
											}
										>
											<SelectTrigger id="variante-select-individual">
												<SelectValue
													placeholder={
														produtoSelecionado === 'todos'
															? 'Não disponível para todos os produtos'
															: produtoSelecionado
																? 'Todas as variantes'
																: 'Selecione um produto primeiro'
													}
												/>
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="todas">
													Todas as variantes
												</SelectItem>
												{variantesDisponiveis.map((variante) => (
													<SelectItem
														key={variante.value}
														value={variante.value}
													>
														{variante.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
									{/* Filtro de Tipo de Pedido */}
									<div>
										<Label
											htmlFor="tipo-pedido-filtro"
											className="text-sm font-medium mb-2 block"
										>
											Filtrar por Tipo de Pedido
										</Label>
										<Select
											value={tipoFiltroPedido}
											onValueChange={(value) =>
												setTipoFiltroPedido(
													value as
														| 'digitados'
														| 'concluidos'
														| 'digitados-nao-concluidos',
												)
											}
										>
											<SelectTrigger id="tipo-pedido-filtro" className="w-full">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="digitados">
													Pedidos Digitados
												</SelectItem>
												<SelectItem value="digitados-nao-concluidos">
													Pendentes
												</SelectItem>
												<SelectItem value="concluidos">
													Pedidos Concluídos
												</SelectItem>
											</SelectContent>
										</Select>
									</div>

									{/* Filtro de Agrupamento */}
									<div>
										<Label
											htmlFor="agrupamento-filtro"
											className="text-sm font-medium mb-2 block"
										>
											Agrupar por
										</Label>
										<Select
											value={agrupamento}
											onValueChange={(value) =>
												setAgrupamento(value as 'produto-variante' | 'pedido')
											}
										>
											<SelectTrigger id="agrupamento-filtro" className="w-full">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="produto-variante">
													Produto/Variante
												</SelectItem>
												<SelectItem value="pedido">Pedido</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Indicador de Filtro de Tipo de Pedido Ativo */}
						{tipoFiltroPedido !== 'digitados' && (
							<div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
								{tipoFiltroPedido === 'digitados-nao-concluidos' ? (
									<CalendarDays className="h-4 w-4 text-blue-600 dark:text-blue-400" />
								) : (
									<Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
								)}
								<span className="text-sm text-blue-700 dark:text-blue-300">
									Filtrando por:{' '}
									<span className="font-medium">
										{tipoFiltroPedido === 'digitados-nao-concluidos' &&
											'Pendentes'}
										{tipoFiltroPedido === 'concluidos' && 'Pedidos Concluídos'}
									</span>
								</span>
							</div>
						)}

						{analiseIndividual ? (
							<>
								{/* Cards de Resumo */}
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
									<Card className="border-l-4 border-l-blue-500 dark:border-l-blue-400">
										<CardHeader className="pb-3">
											<CardTitle className="text-sm font-medium text-muted-foreground">
												Quantidade Vendida
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="text-3xl font-bold">
												{analiseIndividual.quantidadeTotal}
											</div>
											<p className="text-xs text-muted-foreground mt-1">
												Unidades no período
											</p>
										</CardContent>
									</Card>

									<Card className="border-l-4 border-l-green-500 dark:border-l-green-400">
										<CardHeader className="pb-3">
											<CardTitle className="text-sm font-medium text-muted-foreground">
												Receita Total
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="text-3xl font-bold text-green-600 dark:text-green-400">
												R$ {analiseIndividual.receitaTotal.toFixed(2)}
											</div>
											<p className="text-xs text-muted-foreground mt-1">
												Valor total vendido
											</p>
										</CardContent>
									</Card>

									<Card className="border-l-4 border-l-emerald-500 dark:border-l-emerald-400">
										<CardHeader className="pb-3">
											<CardTitle className="text-sm font-medium text-muted-foreground">
												Número de Pedidos
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="text-3xl font-bold">
												{analiseIndividual.numeroPedidos}
											</div>
											<p className="text-xs text-muted-foreground mt-1">
												{produtoSelecionado === 'todos'
													? 'Total de pedidos'
													: 'Pedidos com este item'}
											</p>
										</CardContent>
									</Card>

									<Card className="border-l-4 border-l-amber-500 dark:border-l-amber-400">
										<CardHeader className="pb-3">
											<CardTitle className="text-sm font-medium text-muted-foreground">
												Preço Médio
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="text-3xl font-bold">
												R$ {analiseIndividual.precoMedio.toFixed(2)}
											</div>
											<p className="text-xs text-muted-foreground mt-1">
												Por unidade
											</p>
										</CardContent>
									</Card>
								</div>

								{/* Informações do Produto/Variante */}
								{produtoSelecionado !== 'todos' && (
									<Card>
										<CardHeader>
											<CardTitle className="text-lg">
												Informações do Produto
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
												<div>
													<Label className="text-sm font-medium text-muted-foreground">
														Nome do Produto
													</Label>
													<p className="text-lg font-semibold">
														{analiseIndividual.produtoInfo?.nome}
													</p>
												</div>
												<div>
													<Label className="text-sm font-medium text-muted-foreground">
														Categoria
													</Label>
													<p className="text-lg font-semibold">
														{analiseIndividual.produtoInfo?.categoria}
													</p>
												</div>
												{analiseIndividual.varianteInfo && (
													<>
														<div>
															<Label className="text-sm font-medium text-muted-foreground">
																Cor/Variação
															</Label>
															<p className="text-lg font-semibold">
																{analiseIndividual.varianteInfo.cor}
															</p>
														</div>
														<div>
															<Label className="text-sm font-medium text-muted-foreground">
																Estoque Atual
															</Label>
															<p className="text-lg font-semibold">
																{analiseIndividual.varianteInfo.quantidade}{' '}
																unidades
															</p>
														</div>
														{analiseIndividual.varianteInfo.sku && (
															<div>
																<Label className="text-sm font-medium text-muted-foreground">
																	SKU
																</Label>
																<p className="text-lg font-semibold">
																	{analiseIndividual.varianteInfo.sku}
																</p>
															</div>
														)}
													</>
												)}
												<div>
													<Label className="text-sm font-medium text-muted-foreground">
														Ticket Médio
													</Label>
													<p className="text-lg font-semibold">
														R$ {analiseIndividual.ticketMedio.toFixed(2)}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								)}

								{/* Informações Gerais quando "Todos os produtos" está selecionado */}
								{produtoSelecionado === 'todos' && (
									<Card>
										<CardHeader>
											<CardTitle className="text-lg">
												Análise de Todos os Produtos
											</CardTitle>
										</CardHeader>
										<CardContent>
											<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
												<div>
													<Label className="text-sm font-medium text-muted-foreground">
														Total de Produtos Únicos
													</Label>
													<p className="text-lg font-semibold">
														{
															new Set(
																analiseIndividual.itensVendidos.map(
																	(item) => item.produtoId,
																),
															).size
														}{' '}
														produtos
													</p>
												</div>
												<div>
													<Label className="text-sm font-medium text-muted-foreground">
														Ticket Médio
													</Label>
													<p className="text-lg font-semibold">
														R$ {analiseIndividual.ticketMedio.toFixed(2)}
													</p>
												</div>
											</div>
										</CardContent>
									</Card>
								)}

								{/* Vendas por Local */}
								{analiseIndividual.vendasPorLocal.length > 0 && (
									<Card>
										<CardHeader>
											<CardTitle className="text-lg flex items-center gap-2">
												<MapPin className="h-5 w-5 text-blue-600 dark:text-blue-400" />
												Vendas por Canal de Venda
											</CardTitle>
											<CardDescription>
												Distribuição de vendas por canal no período selecionado
											</CardDescription>
										</CardHeader>
										<CardContent>
											<div className="space-y-3">
												{analiseIndividual.vendasPorLocal
													.sort((a, b) => b.receita - a.receita)
													.map((venda) => (
														<div
															key={venda.local}
															className="flex justify-between items-center py-3 border-b last:border-none"
														>
															<div className="flex-1">
																<div className="flex items-center gap-2">
																	<span className="font-semibold">
																		{venda.local}
																	</span>
																	<Badge
																		variant="secondary"
																		className="text-xs"
																	>
																		{venda.pedidos} pedido
																		{venda.pedidos !== 1 ? 's' : ''}
																	</Badge>
																</div>
																<div className="text-xs text-muted-foreground mt-1">
																	{venda.quantidade} unidades vendidas
																</div>
															</div>
															<div className="text-right">
																<div className="font-mono font-bold text-lg">
																	R$ {venda.receita.toFixed(2)}
																</div>
																<div className="text-xs text-muted-foreground">
																	{analiseIndividual.receitaTotal > 0
																		? (
																				(venda.receita /
																					analiseIndividual.receitaTotal) *
																				100
																			).toFixed(1)
																		: 0}
																	% do total
																</div>
															</div>
														</div>
													))}
											</div>
										</CardContent>
									</Card>
								)}

								{/* Tendência de Vendas por Data */}
								{analiseIndividual.vendasPorData.length > 0 && (
									<Card>
										<CardHeader>
											<CardTitle className="text-lg flex items-center gap-2">
												<TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
												Tendência de Vendas
											</CardTitle>
											<CardDescription>
												Evolução das vendas ao longo do período
											</CardDescription>
										</CardHeader>
										<CardContent>
											<div className="space-y-2 max-h-96 overflow-y-auto">
												{analiseIndividual.vendasPorData.map((venda) => (
													<div
														key={venda.data}
														className="flex justify-between items-center py-2 border-b last:border-none"
													>
														<div className="flex-1">
															<div className="font-medium">
																{format(new Date(venda.data), 'dd/MM/yyyy', {
																	locale: ptBR,
																})}
															</div>
															<div className="text-xs text-muted-foreground">
																{venda.quantidade} unidades • {venda.pedidos}{' '}
																pedido{venda.pedidos !== 1 ? 's' : ''}
															</div>
														</div>
														<div className="text-right font-mono font-semibold">
															R$ {venda.receita.toFixed(2)}
														</div>
													</div>
												))}
											</div>
										</CardContent>
									</Card>
								)}

								{/* Histórico de Vendas Recentes - Agrupado por Pedido */}
								{agrupamento === 'pedido' &&
									analiseIndividual.pedidosAgrupados &&
									analiseIndividual.pedidosAgrupados.length > 0 && (
										<Card>
											<CardHeader>
												<CardTitle className="text-lg flex items-center gap-2">
													<ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
													Histórico de Pedidos
												</CardTitle>
												<CardDescription>
													{produtoSelecionado === 'todos'
														? 'Todos os pedidos do período'
														: 'Pedidos contendo este produto/variante'}
												</CardDescription>
											</CardHeader>
											<CardContent>
												<div className="space-y-4">
													{analiseIndividual.pedidosAgrupados.map((pedido) => {
														const dataParaExibir =
															tipoDataFiltro === 'data_conclusao'
																? pedido.dataConclusao
																: tipoDataFiltro === 'data_entrega'
																	? pedido.dataEntrega
																	: pedido.dataPedido;
														const dataFormatada = dataParaExibir
															? format(
																	new Date(dataParaExibir),
																	'dd/MM/yyyy HH:mm',
																	{ locale: ptBR },
																)
															: '—';
														return (
															<div
																key={pedido.pedidoId}
																className="border rounded-lg p-4 space-y-3"
															>
																<div className="flex justify-between items-start">
																	<div className="flex-1">
																		<div className="flex items-center gap-2 mb-2">
																			<span className="font-semibold text-lg">
																				Pedido #{pedido.pedidoId.slice(0, 8)}
																			</span>
																			<Badge
																				variant={
																					pedido.status === 'concluido'
																						? 'default'
																						: 'secondary'
																				}
																			>
																				{pedido.status}
																			</Badge>
																		</div>
																		<div className="text-sm text-muted-foreground space-y-1">
																			<div>Cliente: {pedido.cliente}</div>
																			<div>Data: {dataFormatada}</div>
																			<div>
																				Canal:{' '}
																				<Badge
																					variant="outline"
																					className="ml-1"
																				>
																					{pedido.localVenda}
																				</Badge>
																			</div>
																		</div>
																	</div>
																	<div className="text-right">
																		<div className="text-sm text-muted-foreground">
																			Total do Pedido
																		</div>
																		<div className="font-mono font-bold text-lg">
																			R$ {pedido.totalPedido.toFixed(2)}
																		</div>
																		<div className="text-xs text-muted-foreground mt-1">
																			{produtoSelecionado === 'todos'
																				? `${pedido.quantidade} unidade${pedido.quantidade !== 1 ? 's' : ''} no pedido`
																				: `${pedido.quantidade} unidade${pedido.quantidade !== 1 ? 's' : ''} deste produto`}
																		</div>
																	</div>
																</div>
																<div className="border-t pt-3">
																	<div className="text-sm font-medium mb-2">
																		{produtoSelecionado === 'todos'
																			? 'Itens do pedido:'
																			: 'Itens deste produto no pedido:'}
																	</div>
																	<div className="space-y-2">
																		{pedido.itens.map((item, idx) => (
																			<div
																				key={`${pedido.pedidoId}-${item.produtoId}-${item.variationId || item.cor || idx}`}
																				className="flex justify-between items-center text-sm bg-muted/50 p-2 rounded"
																			>
																				<div className="flex-1">
																					<span className="font-medium">
																						{item.nome}
																					</span>
																					{item.cor && (
																						<span className="text-muted-foreground ml-2">
																							({item.cor})
																						</span>
																					)}
																				</div>
																				<div className="flex items-center gap-4">
																					<span className="text-muted-foreground">
																						Qtd: {item.quantidade}
																					</span>
																					<span className="font-mono">
																						R$ {item.preco.toFixed(2)}
																					</span>
																					<span className="font-mono font-semibold">
																						R${' '}
																						{(
																							item.quantidade * item.preco
																						).toFixed(2)}
																					</span>
																				</div>
																			</div>
																		))}
																	</div>
																</div>
															</div>
														);
													})}
												</div>
											</CardContent>
										</Card>
									)}

								{/* Agrupamento por Produto/Variante quando "Todos os produtos" está selecionado */}
								{agrupamento === 'produto-variante' &&
									produtoSelecionado === 'todos' &&
									analiseIndividual.produtosVariantesAgrupados &&
									analiseIndividual.produtosVariantesAgrupados.length > 0 && (
										<Card>
											<CardHeader>
												<CardTitle className="text-lg flex items-center gap-2">
													<Package className="h-5 w-5 text-blue-600 dark:text-blue-400" />
													Vendas por Produto/Variante
												</CardTitle>
												<CardDescription>
													Resumo de vendas agrupadas por produto e variante
												</CardDescription>
											</CardHeader>
											<CardContent>
												<div className="overflow-x-auto -mx-6 px-6">
													<div className="inline-block min-w-full align-middle">
														<Table>
															<TableHeader>
																<TableRow>
																	<TableHead className="font-semibold min-w-[200px]">
																		Produto
																	</TableHead>
																	<TableHead className="font-semibold min-w-[120px]">
																		Variante
																	</TableHead>
																	<TableHead className="font-semibold text-center min-w-[100px]">
																		Qtd. Total
																	</TableHead>
																	<TableHead className="font-semibold text-right min-w-[130px]">
																		Receita Total
																	</TableHead>
																	<TableHead className="font-semibold text-center min-w-[110px]">
																		Qtd. Concluída
																	</TableHead>
																	<TableHead className="font-semibold text-right min-w-[140px]">
																		Receita Concluída
																	</TableHead>
																	<TableHead className="font-semibold text-center min-w-[110px]">
																		Qtd. Pendente
																	</TableHead>
																	<TableHead className="font-semibold text-right min-w-[140px]">
																		Receita Pendente
																	</TableHead>
																	<TableHead className="font-semibold text-center min-w-[120px]">
																		Pedidos
																	</TableHead>
																</TableRow>
															</TableHeader>
															<TableBody>
																{analiseIndividual.produtosVariantesAgrupados
																	.sort(
																		(a, b) => b.receitaTotal - a.receitaTotal,
																	)
																	.map((pv, _index) => (
																		<TableRow
																			key={`${pv.produtoId}-${pv.variationId || pv.cor}`}
																		>
																			<TableCell className="font-medium whitespace-nowrap">
																				{pv.nome}
																			</TableCell>
																			<TableCell className="whitespace-nowrap">
																				<div className="flex items-center gap-2">
																					{pv.cor !== 'Não informado' && (
																						<span
																							className="w-4 h-4 rounded-full border border-border flex-shrink-0"
																							style={{
																								backgroundColor: getCorHex(
																									pv.cor,
																								),
																							}}
																							title={pv.cor}
																						/>
																					)}
																					<span className="truncate max-w-[100px]">
																						{pv.cor}
																					</span>
																				</div>
																			</TableCell>
																			<TableCell className="text-center font-semibold whitespace-nowrap">
																				{pv.quantidadeTotal}
																			</TableCell>
																			<TableCell className="text-right font-mono font-bold text-green-600 dark:text-green-400 whitespace-nowrap">
																				R$ {pv.receitaTotal.toFixed(2)}
																			</TableCell>
																			<TableCell className="text-center whitespace-nowrap">
																				<span className="text-green-600 dark:text-green-400">
																					{pv.quantidadeConcluida}
																				</span>
																			</TableCell>
																			<TableCell className="text-right font-mono text-green-600 dark:text-green-400 whitespace-nowrap">
																				R$ {pv.receitaConcluida.toFixed(2)}
																			</TableCell>
																			<TableCell className="text-center whitespace-nowrap">
																				{pv.quantidadePendente > 0 ? (
																					<Badge variant="destructive">
																						{pv.quantidadePendente}
																					</Badge>
																				) : (
																					<span className="text-muted-foreground">
																						0
																					</span>
																				)}
																			</TableCell>
																			<TableCell className="text-right font-mono whitespace-nowrap">
																				{pv.receitaPendente > 0 ? (
																					<span className="text-red-600 dark:text-red-400">
																						R$ {pv.receitaPendente.toFixed(2)}
																					</span>
																				) : (
																					<span className="text-muted-foreground">
																						R$ 0.00
																					</span>
																				)}
																			</TableCell>
																			<TableCell className="text-center whitespace-nowrap">
																				<div className="flex flex-col gap-1 items-center">
																					<Badge
																						variant="default"
																						className="text-xs whitespace-nowrap"
																					>
																						{pv.pedidosConcluidos} concluído
																						{pv.pedidosConcluidos !== 1
																							? 's'
																							: ''}
																					</Badge>
																					{pv.pedidosPendentes > 0 && (
																						<Badge
																							variant="destructive"
																							className="text-xs whitespace-nowrap"
																						>
																							{pv.pedidosPendentes} pendente
																							{pv.pedidosPendentes !== 1
																								? 's'
																								: ''}
																						</Badge>
																					)}
																				</div>
																			</TableCell>
																		</TableRow>
																	))}
															</TableBody>
														</Table>
													</div>
												</div>
											</CardContent>
										</Card>
									)}

								{/* Histórico de Vendas Recentes - Agrupado por Produto/Variante (produto específico) */}
								{agrupamento === 'produto-variante' &&
									produtoSelecionado !== 'todos' &&
									analiseIndividual.historicoVendas.length > 0 && (
										<Card>
											<CardHeader>
												<CardTitle className="text-lg flex items-center gap-2">
													<ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
													Histórico de Vendas Recentes
												</CardTitle>
												<CardDescription>
													Últimas 50 vendas deste produto/variante
												</CardDescription>
											</CardHeader>
											<CardContent>
												<div className="overflow-x-auto">
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead className="font-semibold">
																	Data
																</TableHead>
																<TableHead className="font-semibold">
																	Canal
																</TableHead>
																<TableHead className="font-semibold text-center">
																	Quantidade
																</TableHead>
																<TableHead className="font-semibold text-right">
																	Preço Unitário
																</TableHead>
																<TableHead className="font-semibold text-right">
																	Subtotal
																</TableHead>
																<TableHead className="font-semibold text-right">
																	Total do Pedido
																</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{analiseIndividual.historicoVendas.map(
																(item, index) => {
																	const dataParaExibir =
																		tipoDataFiltro === 'data_conclusao'
																			? item.dataConclusao
																			: tipoDataFiltro === 'data_entrega'
																				? item.dataEntrega
																				: item.dataPedido;
																	const dataFormatadaItem = dataParaExibir
																		? format(
																				new Date(dataParaExibir),
																				'dd/MM/yyyy HH:mm',
																				{ locale: ptBR },
																			)
																		: '—';
																	return (
																		<TableRow key={`${item.pedidoId}-${index}`}>
																			<TableCell>{dataFormatadaItem}</TableCell>
																			<TableCell>
																				<Badge variant="outline">
																					{item.localVenda}
																				</Badge>
																			</TableCell>
																			<TableCell className="text-center font-semibold">
																				{item.quantidade}
																			</TableCell>
																			<TableCell className="text-right font-mono">
																				R$ {item.preco.toFixed(2)}
																			</TableCell>
																			<TableCell className="text-right font-mono font-semibold">
																				R${' '}
																				{(item.quantidade * item.preco).toFixed(
																					2,
																				)}
																			</TableCell>
																			<TableCell className="text-right font-mono text-muted-foreground">
																				R$ {item.totalPedido.toFixed(2)}
																			</TableCell>
																		</TableRow>
																	);
																},
															)}
														</TableBody>
													</Table>
												</div>
											</CardContent>
										</Card>
									)}
							</>
						) : (
							<Card>
								<CardContent className="py-12">
									<div className="text-center">
										<Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
										<p className="text-lg font-semibold text-muted-foreground">
											Selecione um produto para ver as estatísticas
										</p>
										<p className="text-sm text-muted-foreground mt-2">
											Escolha um produto acima e opcionalmente uma variante
											específica para visualizar análises detalhadas.
										</p>
									</div>
								</CardContent>
							</Card>
						)}
					</TabsContent>
				</Tabs>
			</div>
		</div>
	);
}
