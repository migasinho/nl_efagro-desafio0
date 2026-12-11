'use client';

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import { useSocket } from '@/hooks/use-socket';
import {
	canAccessByPlan as canAccessByPlanLib,
	canAccessOnlyProfissao as canAccessOnlyProfissaoLib,
	getTooltipForLockedModule as getTooltipForLockedModuleLib,
	type PlanType,
} from '@/lib/plan-features';

export interface Permissoes {
	canView: boolean;
	canEdit: boolean;
	canAdmin: boolean;
	canPrice: boolean;
	description: string;
}

export interface ModeloPermissoes {
	rh: Permissoes;
	custos: Permissoes;
	perdas: Permissoes;
	financeiro: Permissoes;
	estoque: Permissoes;
	vendas: Permissoes;
	relatorios: Permissoes;
	configuracoes: Permissoes;
	omni: Permissoes;
	dashboard: Permissoes;
	aiprevias: Permissoes;
	iaCompleta: Permissoes; // IA Completa - Chat, geração e análise
	estoqueLoja: Permissoes; // Controle de estoque por loja
	arquivos: Permissoes; // Drive de imagens e arquivos
	editorCanva: Permissoes; // Editor de imagens integrado
	nfesEmitidas: Permissoes; // Histórico de NFes emitidas
	personalizacaoLoja: Permissoes; // Personalização da loja virtual
	gerenciamentoIa: Permissoes; // Configuração e gerenciamento das IAs
	profissaoLaser: Permissoes; // Plataforma de cursos Profissão Laser
	ecommerce: Permissoes; // Gestão de e-commerce e marketplaces
}

export interface UserSystem {
	id: string;
	nome: string;
	email: string;
	cargo: string;
	ativo: boolean;
	data_criacao: string;
	data_edicao: string;
	permissoes: ModeloPermissoes;
}

export interface ProductVariante {
	id: string;
	cor: string;
	quantidade: number;
	image?: string | null;
	imageUrl?: string;
	sku?: string;
	custo_materia?: number;
}

export interface PrecoPorQuantidade {
	id: string;
	produtoId: string;
	quantidadeMin: number;
	quantidadeMax: number | null;
	preco: number;
	createdAt?: string;
	updatedAt?: string;
}

export interface EcommerceLink {
	externalItemId: string;
	externalVariationId: string | null;
	externalTitle: string | null;
	syncStatus: string;
	storeName: string;
	platform: string;
}

export interface Produto {
	id: string;
	nome: string;
	categoria: string;
	preco: string;
	basePrice: number;
	fornecedor: string;
	data_entrada: string;
	variations: ProductVariante[];
	precosQuantidade?: PrecoPorQuantidade[];
	ecommerceLinks?: EcommerceLink[];
}

export interface Pedido {
	id: string;
	identificador?: string | null;
	cliente: string;
	endereco: string;
	cliente_telefone: string;
	cliente_email: string;
	empresa?: string;
	cep?: string;
	cnpjCpf?: string;
	// Campos fiscais opcionais (extensão de cliente_infos para NFe)
	tipoPessoa?: string;
	inscricaoEstadual?: string;
	enderecoUf?: string;
	enderecoCidade?: string;
	enderecoLogradouro?: string;
	enderecoNumero?: string;
	enderecoComplemento?: string;
	enderecoBairro?: string;
	cliente_infos?: Record<string, unknown>;
	logo: string[];
	logo_raw?: string[];
	etiqueta?: string;
	descricao?: string;
	nomesLista?: string[];
	previas?: string[];
	arquivos?: string[];
	svgs?: string[];
	svgs_legacy?: string[];
	producao_checklist?: Record<string, boolean>;
	statusPagamento?: string;
	externalReference?: string;
	ParametroVenda?: string;
	impressao_etiqueta?: boolean;
	produtos: Array<{
		produtoId: string;
		variationId?: string;
		nome: string;
		cor?: string;
		quantidade: number;
		logotype: string;
		preco: number;
		custo_materia?: number;
	}>;
	total: number;
	total_custo: number;
	status: 'pendente' | 'processando' | 'concluido' | 'cancelado';
	dataPedido: string;
	criadoPor?: string;
	vendidoPor?: string;
	realizado_por?: string;
	total_bruto?: number;
	tipo_maquina?: string;
	custo_dtf_UV?: number;
	pedido_futuro?: boolean;
	pedido_anotacao?: boolean;
	resumo_atendimento?: string;
	status_atendimento?: string;
	link_conversa?: string;
	metricas?: Array<{
		frete: number;
		imposto: number;
		reembolso: number;
		taxaLinkPagamento: number;
		comissaoPlataforma: number;
		taxaMaquininhaCartao: number;
	}>;
	data_conclusao?: string;
	data_edicao?: string;
	editado_por?: string;
	editado_acao?: string;
	data_entrega?: string;
	// Campos de bipagem
	codigo_barras?: string;
	bipado?: boolean;
	data_bipagem?: string;
	bipado_por?: string;
}

export interface Perda {
	id: string;
	produtoId: string;
	variationId?: string;
	produtoNome: string;
	cor?: string;
	quantidade: number;
	valorUnitario: number;
	valorTotal: number;
	motivo:
		| 'danificado'
		| 'perdido'
		| 'vencido'
		| 'defeito'
		| 'outros'
		| 'estorno';
	descricao: string;
	dataPerda: string;
	responsavel: string;
	imagens: File[];
	imagensExistentes: string[];
	image?: string | null;
}

export interface Custo {
	id: string;
	categoria:
		| 'operacional'
		| 'administrativo'
		| 'marketing'
		| 'financeiro'
		| 'outros';
	subcategoria: string;
	descricao: string;
	valor: number;
	dataVencimento: string;
	dataPagamento?: string;
	status: 'pendente' | 'pago' | 'vencido';
	fornecedor?: string;
	observacoes?: string;
	recorrente?: boolean;
	centroCusto?: string;
}

export interface TransacaoFinanceira {
	id: string;
	tipo: number; // 1 = entrada, 2 = saida
	categoria: number;
	descricao: string | null;
	valor: number | string;
	criado: string;
	status: number; // 1 = pago, 2 = pendente, 3 = atrasado
	metodo: number;
	bancoId: string | null;
	banco?: {
		id: string;
		nome: string;
		agencia: string;
		conta: string;
		tipo: string;
	} | null;
}

export interface ContaBancaria {
	id: string;
	nome: string;
	agencia: string;
	conta: string;
	saldo: number; // Saldo calculado dinamicamente
	saldoInicial: number | string;
	tipo: 'corrente' | 'poupanca';
	ativo: boolean;
}

export interface PagamentoAgendado {
	id: string;
	descricao: string;
	favorecido: string;
	valor: number | string;
	dataVencimento: string;
	metodo: string;
	bancoId: string | null;
	status: 'agendado' | 'pago' | 'cancelado';
	banco?: {
		id: string;
		nome: string;
		agencia: string;
		conta: string;
		tipo: string;
	} | null;
}

export interface PagamentoFornecedor {
	id: string;
	fornecedor: string;
	descricao: string | null;
	valor: number | string;
	dataPagamento: string;
	metodo: string;
	bancoId: string | null;
	comprovante?: string | null;
	banco?: {
		id: string;
		nome: string;
		agencia: string;
		conta: string;
		tipo: string;
	} | null;
}

// ============== INTERFACES PARA CONTROLE DE ESTOQUE POR LOJA ==============

export interface Loja {
	id: string;
	nome: string;
	codigo: string;
	endereco?: string;
	responsavel?: string;
	telefone?: string;
	ativo: boolean;
	nivelAlertaBaixo: number;
	createdAt: string;
	updatedAt: string;
}

export interface EstoqueLoja {
	id: string;
	lojaId: string;
	produtoId: string; // ID do produto pai (obrigatório)
	produtoNome: string;
	produtoCodigo?: string;
	categoria?: string;
	quantidade: number;
	quantidadeMin: number;
	unidade: string;
	observacoes?: string;
	createdAt: string;
	updatedAt: string;
	loja?: Loja;
	produto?: Produto; // Dados do produto pai
}

export interface ArquivoEstoqueLoja {
	id: string;
	lojaId: string;
	nome: string;
	url: string;
	tipo: string;
	tamanho?: number;
	descricao?: string;
	uploadedBy?: string;
	createdAt: string;
	loja?: Loja;
}

export interface MovimentacaoEstoqueLoja {
	id: string;
	lojaId: string;
	produtoId?: string; // ID do produto pai (opcional para compatibilidade)
	produtoNome: string;
	tipo: 'entrada' | 'saida' | 'ajuste' | 'pedido';
	quantidade: number;
	quantidadeAntes: number;
	quantidadeDepois: number;
	motivo?: string;
	pedidoId?: string;
	responsavel?: string;
	createdAt: string;
	loja?: Loja;
}

export interface AlertaEstoqueLoja {
	lojaId: string;
	lojaNome: string;
	produtoNome: string;
	quantidade: number;
	quantidadeMin: number;
	nivel: 'critico' | 'baixo' | 'alerta';
}

export interface CarrinhoAbandonado {
	id: string;
	item: any;
	cliente_infos: any;
	total: number;
	total_custo: number | null;
	metricas: any;
	status: string;
	data_criacao: string;
	data_abandonado: string | null;
}

interface EstoqueContextType {
	produtos: Produto[];
	pedidos: Pedido[];
	carrinhosAbandonados: CarrinhoAbandonado[];
	perdas: Perda[];
	custos: Custo[];
	usuarios: UserSystem[];
	permissoesUsuario: ModeloPermissoes | null;
	passwordActionAtiva: boolean;
	transacoes: TransacaoFinanceira[];
	contasBancarias: ContaBancaria[];
	pagamentosAgendados: PagamentoAgendado[];
	pagamentosFornecedores: PagamentoFornecedor[];
	// Estados para controle de estoque por loja
	lojas: Loja[];
	estoquesLoja: EstoqueLoja[];
	arquivosEstoqueLoja: ArquivoEstoqueLoja[];
	movimentacoesEstoqueLoja: MovimentacaoEstoqueLoja[];
	alertasEstoqueLoja: AlertaEstoqueLoja[];
	isLoading: boolean;
	error: string | null;
	// WebSocket status
	isSocketConnected: boolean;
	adicionarProduto: (produto: {
		name: string;
		description?: string;
		category: string;
		basePrice: number;
		provider: string;
		variations: Array<{
			color: string;
			quantity: number;
			custo_materia: number;
			imageUrl?: string;
		}>;
	}) => Promise<void>;
	removerProduto: (id: string) => Promise<void>;
	removerPedido: (id: string) => Promise<void>;
	atualizarQuantidadeVariacao: (
		variationId: string,
		quantidade: number,
		custo_materia: number,
		silent?: boolean,
	) => Promise<void>;
	adicionarVariacao: (
		productId: string,
		variation: {
			color: string;
			quantity: number;
			custo_materia: number;
			imageUrl?: string;
		},
	) => Promise<void>;
	removerVariacao: (variationId: string) => Promise<void>;
	criarPedido: (pedido: Omit<Pedido, 'id'>) => Promise<void>;
	atualizarPedido: (id: string, pedidoData: FormData) => Promise<void>;
	atualizarStatusPedido: (
		id: string,
		status: Pedido['status'],
		password?: string,
	) => Promise<void>;
	darBaixaPedido: (pedidoId: string) => Promise<void>;
	refreshData: () => Promise<void>;
	recarregarPedidos: () => Promise<void>;
	recarregarProdutos: () => Promise<void>;
	// 🚀 Funções otimizadas para atualização direta do estado (sem fetch)
	adicionarPedidoNoEstado: (pedidoData: any) => void;
	atualizarPedidoNoEstado: (pedidoData: any) => void;
	removerPedidoDoEstado: (pedidoId: string) => void;
	adicionarVariacaoNoEstado: (
		produtoId: string,
		variation: ProductVariante,
	) => void;
	atualizarVariacaoNoEstado: (
		variation: Partial<ProductVariante> & { id: string },
	) => void;
	atualizarProdutoNoEstado: (
		produtoUpdate: Partial<Produto> & { id: string },
	) => void;
	removerVariacaoDoEstado: (variationId: string) => void;
	adicionarPerda: (perda: Omit<Perda, 'id'>) => Promise<void>;
	removerPerda: (id: string) => Promise<void>;
	atualizarPerda: (id: string, perda: Partial<Perda>) => Promise<void>;
	adicionarCusto: (custo: Omit<Custo, 'id'>) => Promise<void>;
	removerCusto: (id: string) => Promise<void>;
	atualizarCusto: (id: string, custo: Partial<Custo>) => Promise<void>;
	marcarCustoPago: (id: string, dataPagamento: string) => Promise<void>;
	atualizarStatusPagamento: (
		order_nsu: string,
		statusPagamento: string,
	) => Promise<void>;
	criarUsuario: (usuario: Omit<UserSystem, 'id'>) => Promise<void>;
	removerUsuario: (id: string) => Promise<void>;
	atualizarUsuario: (id: string, usuario: Partial<UserSystem>) => Promise<void>;
	getPermissoesUsuario: (id: string) => Promise<ModeloPermissoes>;
	// Funções financeiras
	recarregarFinanceiro: () => Promise<void>;
	adicionarTransacao: (
		transacao: Omit<TransacaoFinanceira, 'id' | 'criado'>,
	) => Promise<void>;
	atualizarTransacao: (
		id: string,
		transacao: Partial<TransacaoFinanceira>,
	) => Promise<void>;
	removerTransacao: (id: string) => Promise<void>;
	adicionarContaBancaria: (
		conta: Omit<ContaBancaria, 'id' | 'saldo'>,
	) => Promise<void>;
	atualizarContaBancaria: (
		id: string,
		conta: Partial<ContaBancaria>,
	) => Promise<void>;
	removerContaBancaria: (id: string) => Promise<void>;
	adicionarPagamentoAgendado: (
		pagamento: Omit<PagamentoAgendado, 'id'>,
	) => Promise<void>;
	atualizarPagamentoAgendado: (
		id: string,
		pagamento: Partial<PagamentoAgendado>,
	) => Promise<void>;
	removerPagamentoAgendado: (id: string) => Promise<void>;
	adicionarPagamentoFornecedor: (
		pagamento: Omit<PagamentoFornecedor, 'id'>,
	) => Promise<void>;
	removerPagamentoFornecedor: (id: string) => Promise<void>;
	// Funções de preços por quantidade
	buscarPrecosQuantidade: (produtoId: string) => Promise<PrecoPorQuantidade[]>;
	adicionarPrecoQuantidade: (
		precoData: Omit<PrecoPorQuantidade, 'id' | 'createdAt' | 'updatedAt'>,
	) => Promise<void>;
	atualizarPrecoQuantidade: (
		id: string,
		precoData: Partial<
			Omit<PrecoPorQuantidade, 'id' | 'produtoId' | 'createdAt' | 'updatedAt'>
		>,
	) => Promise<void>;
	removerPrecoQuantidade: (id: string) => Promise<void>;

	// Funções de controle de estoque por loja
	recarregarEstoqueLoja: () => Promise<void>;
	adicionarLoja: (
		loja: Omit<Loja, 'id' | 'createdAt' | 'updatedAt'>,
	) => Promise<void>;
	atualizarLoja: (id: string, loja: Partial<Loja>) => Promise<void>;
	removerLoja: (id: string) => Promise<void>;
	adicionarEstoqueLoja: (
		estoque: Omit<EstoqueLoja, 'id' | 'createdAt' | 'updatedAt'>,
	) => Promise<void>;
	atualizarEstoqueLoja: (
		id: string,
		estoque: Partial<EstoqueLoja>,
	) => Promise<void>;
	removerEstoqueLoja: (id: string) => Promise<void>;
	registrarMovimentacaoEstoqueLoja: (
		movimentacao: Omit<
			MovimentacaoEstoqueLoja,
			'id' | 'createdAt' | 'quantidadeAntes' | 'quantidadeDepois'
		>,
	) => Promise<void>;
	uploadArquivoEstoqueLoja: (
		arquivo: Omit<ArquivoEstoqueLoja, 'id' | 'createdAt'>,
	) => Promise<void>;
	removerArquivoEstoqueLoja: (id: string) => Promise<void>;
	darBaixaEstoqueLojaPorPedido: (
		lojaId: string,
		pedidoId: string,
		produtos: Array<{
			produtoNome: string;
			quantidade: number;
			produtoId?: string;
		}>,
	) => Promise<void>;

	usuarioLogadoNome: string | null;

	// Company e controle de acesso por plano (Prata/Ouro/Platina)
	company: {
		id: string;
		name: string;
		status: string;
		plan: string;
		payment_status: string | null;
		start_plan: string | null;
		end_plan: string | null;
		method_payment: string | null;
		profissao_laser?: boolean;
		only_profissao?: boolean;
		accessEcommerce?: boolean;
		segmento?: string | null;
		onboarding_data?: Record<string, unknown> | null;
	} | null;
	canAccessByPlan: (componentId: string) => boolean;
	getTooltipForLockedModule: (componentId: string) => string;
	isOnlyProfissao: boolean;
}

const EstoqueContext = createContext<EstoqueContextType | undefined>(undefined);

interface EstoqueProviderProps {
	children: ReactNode;
	initialProdutos?: Produto[];
	initialPedidos?: Pedido[];
	initialCarrinhosAbandonados?: CarrinhoAbandonado[];
	initialPerdas?: Perda[];
	initialCustos?: Custo[];
	initialUsuarios?: UserSystem[];
	initialPermissoes?: ModeloPermissoes | null;
	initialPasswordActionAtiva?: boolean;
	initialTransacoes?: TransacaoFinanceira[];
	initialContasBancarias?: ContaBancaria[];
	initialPagamentosAgendados?: PagamentoAgendado[];
	initialPagamentosFornecedores?: PagamentoFornecedor[];
	// Props para controle de estoque por loja
	initialLojas?: Loja[];
	initialEstoquesLoja?: EstoqueLoja[];
	initialArquivosEstoqueLoja?: ArquivoEstoqueLoja[];
	initialMovimentacoesEstoqueLoja?: MovimentacaoEstoqueLoja[];
	initialCompany?: {
		id: string;
		name: string;
		status: string;
		plan: string;
		payment_status: string | null;
		start_plan: string | null;
		end_plan: string | null;
		method_payment: string | null;
		profissao_laser: boolean;
		only_profissao: boolean;
		segmento?: string | null;
		onboarding_data?: Record<string, unknown> | null;
	} | null;
	// Indica que os dados iniciais já foram hidratados no servidor (layout),
	// evitando um refetch client redundante que liga o spinner full-screen.
	initialDataLoaded?: boolean;
}

export function EstoqueProvider({
	children,
	initialDataLoaded = false,
	initialProdutos,
	initialPedidos,
	initialCarrinhosAbandonados,
	initialPerdas,
	initialCustos,
	initialUsuarios,
	initialPermissoes,
	initialPasswordActionAtiva = false,
	initialTransacoes,
	initialContasBancarias,
	initialPagamentosAgendados,
	initialPagamentosFornecedores,
	initialLojas,
	initialEstoquesLoja,
	initialArquivosEstoqueLoja,
	initialMovimentacoesEstoqueLoja,
	initialCompany = null,
}: EstoqueProviderProps) {
	const [produtos, setProdutos] = useState<Produto[]>(initialProdutos || []);
	const [pedidos, setPedidos] = useState<Pedido[]>(initialPedidos || []);
	const [carrinhosAbandonados, setCarrinhosAbandonados] = useState<
		CarrinhoAbandonado[]
	>(initialCarrinhosAbandonados || []);
	const [perdas, setPerdas] = useState<Perda[]>(initialPerdas || []);
	const [custos, setCustos] = useState<Custo[]>(initialCustos || []);
	const [usuarios, setUsuarios] = useState<UserSystem[]>(initialUsuarios || []);
	const [permissoesUsuario, setPermissoesUsuario] =
		useState<ModeloPermissoes | null>(initialPermissoes || null);
	const [passwordActionAtiva, setPasswordActionAtiva] = useState<boolean>(
		initialPasswordActionAtiva,
	);
	const [transacoes, setTransacoes] = useState<TransacaoFinanceira[]>(
		initialTransacoes || [],
	);
	const [contasBancarias, setContasBancarias] = useState<ContaBancaria[]>(
		initialContasBancarias || [],
	);
	const [pagamentosAgendados, setPagamentosAgendados] = useState<
		PagamentoAgendado[]
	>(initialPagamentosAgendados || []);
	const [pagamentosFornecedores, setPagamentosFornecedores] = useState<
		PagamentoFornecedor[]
	>(initialPagamentosFornecedores || []);
	// Estados para controle de estoque por loja
	const [lojas, setLojas] = useState<Loja[]>(initialLojas || []);
	const [estoquesLoja, setEstoquesLoja] = useState<EstoqueLoja[]>(
		initialEstoquesLoja || [],
	);
	const [arquivosEstoqueLoja, setArquivosEstoqueLoja] = useState<
		ArquivoEstoqueLoja[]
	>(initialArquivosEstoqueLoja || []);
	const [movimentacoesEstoqueLoja, setMovimentacoesEstoqueLoja] = useState<
		MovimentacaoEstoqueLoja[]
	>(initialMovimentacoesEstoqueLoja || []);
	const [alertasEstoqueLoja, setAlertasEstoqueLoja] = useState<
		AlertaEstoqueLoja[]
	>([]);
	const company = initialCompany ?? null;
	const isOnlyProfissao = company?.only_profissao === true;
	// Helpers de plano: sem company = acesso total (legado)
	// only_profissao: só PL, editor-canva e controle-plano permitidos
	const canAccessByPlan = useCallback(
		(componentId: string) => {
			if (isOnlyProfissao) return canAccessOnlyProfissaoLib(componentId);
			return company?.plan
				? canAccessByPlanLib(componentId, company.plan as PlanType)
				: true;
		},
		[company?.plan, isOnlyProfissao],
	);
	const getTooltipForLockedModule = useCallback(
		(componentId: string) => getTooltipForLockedModuleLib(componentId),
		[],
	);
	// 🚀 Se os dados iniciais foram hidratados no servidor, não precisa carregar
	const [isLoading, setIsLoading] = useState(!initialDataLoaded);
	const [error, setError] = useState<string | null>(null);
	const [usuarioLogadoNome, setUsuarioLogadoNome] = useState<string | null>('');
	const shouldSkipInitialFetch = useRef(Boolean(initialDataLoaded));

	// 🔥 Controle para evitar múltiplas chamadas simultâneas de recarregarPedidos
	const isRecarregandoPedidosRef = useRef(false);

	// 🚀 Proteção contra "echo" do WebSocket: rastreia updates otimistas em andamento
	// Impede que o WebSocket sobrescreva o status que acabou de ser alterado otimisticamente
	const optimisticStatusUpdatesRef = useRef<
		Map<string, { status: string; timestamp: number }>
	>(new Map());

	const API_BASE_URL = '/api';

	const { user } = useAuth();

	// Função auxiliar para converter número de forma segura (trata Decimal do Prisma, strings, objetos, etc)
	const safeNumber = (value: any, fallback: number = 0): number => {
		if (value === null || value === undefined) return fallback;
		// Se for objeto Decimal do Prisma (tem método toNumber)
		if (typeof value === 'object' && typeof value.toNumber === 'function') {
			try {
				return value.toNumber();
			} catch {
				return fallback;
			}
		}
		// Se já for número
		if (typeof value === 'number') {
			return Number.isNaN(value) ? fallback : value;
		}
		// Se for string, tentar converter
		if (typeof value === 'string') {
			if (value.trim() === '') return fallback;
			const parsed = parseFloat(value);
			return Number.isNaN(parsed) ? fallback : parsed;
		}
		// Se for objeto com toString (ex: Decimal), tentar converter
		if (typeof value === 'object' && typeof value.toString === 'function') {
			const str = value.toString();
			if (str && str !== '[object Object]') {
				const parsed = parseFloat(str);
				if (!Number.isNaN(parsed)) return parsed;
			}
		}
		// Tentativa final de conversão
		const num = Number(value);
		return Number.isNaN(num) ? fallback : num;
	};

	// Função auxiliar para converter data de forma segura (preserva timezone)
	const safeDateToISO = (dateValue: any): string | undefined => {
		if (!dateValue) return undefined;
		// Se já for uma string ISO válida, retornar diretamente
		if (typeof dateValue === 'string') {
			// Verificar se é uma string de data válida
			const testDate = new Date(dateValue);
			if (!Number.isNaN(testDate.getTime())) {
				// Se já termina com Z ou tem timezone, é ISO - retorna como está
				if (dateValue.includes('T') || dateValue.includes('Z')) {
					return dateValue;
				}
				// Caso contrário, adiciona o horário para preservar o dia
				return `${dateValue}T12:00:00.000Z`;
			}
			return undefined;
		}
		try {
			const date = new Date(dateValue);
			if (Number.isNaN(date.getTime())) {
				return undefined;
			}
			return date.toISOString();
		} catch (_error) {
			return undefined;
		}
	};

	// Função auxiliar para converter data com fallback para data atual (preserva timezone)
	const safeDateToISOWithFallback = (dateValue: any): string => {
		if (!dateValue) return new Date().toISOString();
		// Se já for uma string ISO válida, retornar diretamente
		if (typeof dateValue === 'string') {
			const testDate = new Date(dateValue);
			if (!Number.isNaN(testDate.getTime())) {
				// Se já termina com Z ou tem timezone, é ISO - retorna como está
				if (dateValue.includes('T') || dateValue.includes('Z')) {
					return dateValue;
				}
				// Caso contrário, adiciona o horário para preservar o dia
				return `${dateValue}T12:00:00.000Z`;
			}
			return new Date().toISOString();
		}
		try {
			const date = new Date(dateValue);
			if (Number.isNaN(date.getTime())) {
				return new Date().toISOString();
			}
			return date.toISOString();
		} catch (_error) {
			return new Date().toISOString();
		}
	};

	// WebSocket para atualizações em tempo real de pedidos
	const { socket, isConnected, on, off, emit } = useSocket(user?.id);

	// Função para extrair domínio do email (identificador de empresa)
	const empresaDomain = useMemo(() => {
		let base = process.env.NEXT_PUBLIC_COMPANY_SYSTEM?.replace(
			/\s+/g,
			'',
		).toLowerCase();

		if (base && !base.endsWith('.com')) {
			base += '.com';
		}

		return base;
	}, []);

	useEffect(() => {
		if (user) {
			setUsuarioLogadoNome(user.nome);
			// As permissões já são carregadas no fetchData inicial, não precisa buscar novamente
		} else {
			setUsuarioLogadoNome(null);
		}
	}, [user]);

	const fetchData = useCallback(
		async (force = false) => {
			if (!force && shouldSkipInitialFetch.current) {
				setIsLoading(false);
				shouldSkipInitialFetch.current = false;
				return;
			}

			setIsLoading(true);
			setError(null);
			try {
				// 🚀 OTIMIZAÇÃO: Uma única requisição para buscar todos os dados (fallback para client-side)
				const response = await fetch(`${API_BASE_URL}/dashboard/initial-data`);

				if (!response.ok) {
					throw new Error('Falha ao buscar dados iniciais');
				}

				const data = await response.json();

				// Mapear pedidos para garantir que todos os campos estejam presentes
				const pedidosMapeados: Pedido[] = (data.pedidos || []).map(
					(apiPedido: any) => ({
						id: apiPedido.id,
						identificador: apiPedido.identificador ?? undefined,
						cliente: apiPedido.cliente || 'N/A',
						endereco: apiPedido.endereco || 'N/A',
						cliente_telefone: apiPedido.cliente_telefone || 'N/A',
						cliente_email: apiPedido.cliente_email || 'N/A',
						empresa: apiPedido.empresa,
						cep: apiPedido.cep,
						cnpjCpf: apiPedido.cnpjCpf,
						logo: apiPedido.logo || [],
						logo_raw: apiPedido.logo_raw || [],
						etiqueta: apiPedido.etiqueta,
						descricao: apiPedido.descricao,
						nomesLista: apiPedido.nomesLista || [],
						previas: apiPedido.previas || [],
						arquivos: apiPedido.arquivos || [],
						svgs: apiPedido.svgs || [],
						svgs_legacy: apiPedido.svgs_legacy || [],
						producao_checklist: apiPedido.producao_checklist || undefined,
						statusPagamento: apiPedido.statusPagamento || undefined,
						externalReference: apiPedido.externalReference || undefined,
						ParametroVenda: apiPedido.ParametroVenda || undefined,
						impressao_etiqueta: apiPedido.impressao_etiqueta ?? false,
						produtos: apiPedido.produtos || [],
						total: safeNumber(apiPedido.total),
						status: apiPedido.status || 'pendente',
						dataPedido: safeDateToISOWithFallback(
							apiPedido.dataPedido || apiPedido.data_pedido,
						),
						total_custo: safeNumber(apiPedido.total_custo),
						criadoPor: apiPedido.criadoPor || null,
						vendidoPor: apiPedido.vendidoPor || null,
						realizado_por: apiPedido.realizado_por || null,
						total_bruto: safeNumber(apiPedido.total_bruto),
						tipo_maquina: apiPedido.tipo_maquina || undefined,
						custo_dtf_UV:
							apiPedido.custo_dtf_UV != null
								? safeNumber(apiPedido.custo_dtf_UV)
								: undefined,
						metricas: apiPedido.metricas
							? Array.isArray(apiPedido.metricas)
								? apiPedido.metricas
								: [apiPedido.metricas]
							: undefined,
						pedido_futuro: apiPedido.pedido_futuro ?? false,
						pedido_anotacao: apiPedido.pedido_anotacao ?? false,
						resumo_atendimento: apiPedido.resumo_atendimento || undefined,
						status_atendimento: apiPedido.status_atendimento || undefined,
						link_conversa: apiPedido.link_conversa || undefined,
						data_conclusao: safeDateToISO(apiPedido.data_conclusao),
						data_edicao: safeDateToISO(apiPedido.data_edicao),
						editado_por: apiPedido.editado_por || undefined,
						editado_acao: apiPedido.editado_acao || undefined,
						data_entrega: safeDateToISO(apiPedido.data_entrega),
						// Campos de bipagem
						codigo_barras: apiPedido.codigo_barras || undefined,
						bipado: apiPedido.bipado ?? false,
						data_bipagem: safeDateToISO(apiPedido.data_bipagem),
						bipado_por: apiPedido.bipado_por || undefined,
					}),
				);

				// Atualizar todos os estados com os dados recebidos
				setProdutos(data.produtos || []);
				setPedidos(pedidosMapeados);
				setCarrinhosAbandonados(data.carrinhosAbandonados || []);
				setPerdas(data.perdas || []);
				setCustos(data.custos || []);
				setUsuarios(data.usuarios || []);
				setPermissoesUsuario(data.permissoes || null);
				setPasswordActionAtiva(data.passwordActionAtiva ?? false);
				setTransacoes(data.transacoes || []);
				setContasBancarias(data.contasBancarias || []);
				setPagamentosAgendados(data.pagamentosAgendados || []);
				setPagamentosFornecedores(data.pagamentosFornecedores || []);
				// Dados de estoque por loja
				setLojas(data.lojas || []);
				setEstoquesLoja(data.estoquesLoja || []);
				setArquivosEstoqueLoja(data.arquivosEstoqueLoja || []);
				setMovimentacoesEstoqueLoja(data.movimentacoesEstoqueLoja || []);
			} catch (err) {
				console.error('CTX Error ao carregar dados:', err);
				setError(
					err instanceof Error
						? err.message
						: 'Erro desconhecido ao carregar dados',
				);
			} finally {
				setIsLoading(false);
				shouldSkipInitialFetch.current = false;
			}
		},
		[safeDateToISO, safeDateToISOWithFallback, safeNumber],
	);

	// Armazenar referência estável da função
	const fetchDataRef = useRef(fetchData);
	useEffect(() => {
		fetchDataRef.current = fetchData;
	}, [fetchData]);

	useEffect(() => {
		// Caminho feliz: dados já hidratados no servidor -> não refaz o fetch
		// (evita o spinner full-screen redundante do DashboardShell).
		if (!shouldSkipInitialFetch.current) {
			fetchDataRef.current();
			return;
		}
		// Fallback de segurança: se a hidratação vier claramente vazia por erro
		// do servidor (sem contas/custos/usuários, mas a empresa existe e não é
		// só-Profissão Laser), tenta carregar uma vez no client.
		if (
			initialDataLoaded &&
			!initialContasBancarias?.length &&
			!initialCustos?.length &&
			!initialUsuarios?.length &&
			initialCompany != null &&
			!initialCompany.only_profissao
		) {
			fetchDataRef.current();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []); // Executa apenas uma vez no mount

	const recarregarPedidos = useCallback(async () => {
		// 🔥 Evitar múltiplas chamadas simultâneas
		if (isRecarregandoPedidosRef.current) return;
		isRecarregandoPedidosRef.current = true;

		try {
			const pedidosResponse = await fetch(`${API_BASE_URL}/pedido`);
			if (!pedidosResponse.ok) throw new Error('Falha ao buscar pedidos');

			const rawPedidosFromApi = await pedidosResponse.json();
			if (!Array.isArray(rawPedidosFromApi))
				throw new Error('Resposta de pedidos não é um array.');

			const mappedPedidos: Pedido[] = rawPedidosFromApi.map(
				(apiPedido: any) => {
					let clienteNome = 'N/A';
					let clienteEndereco = 'N/A';
					let clienteTelefone = 'N/A';
					let clienteEmail = 'N/A';
					let clienteEmpresa = 'N/A';
					let clienteCep = 'N/A';
					let clienteCnpjCpf = 'N/A';

					if (
						apiPedido.cliente_infos &&
						typeof apiPedido.cliente_infos === 'object'
					) {
						clienteNome = apiPedido.cliente_infos.name || 'Nome não informado';
						clienteEndereco =
							apiPedido.cliente_infos.address || 'Endereço não informado';
						clienteTelefone =
							apiPedido.cliente_infos.phone || 'Telefone não informado';
						clienteEmail =
							apiPedido.cliente_infos.email || 'Email não informado';
						clienteEmpresa =
							apiPedido.cliente_infos.company || 'Empresa não informada';
						clienteCep = apiPedido.cliente_infos.cep || 'CEP não informado';
						clienteCnpjCpf =
							apiPedido.cliente_infos.cnpjCpf || 'CNPJ/CPF não informado';
					}

					let produtosPedido: Pedido['produtos'] = [];
					if (Array.isArray(apiPedido.item)) {
						produtosPedido = apiPedido.item.map((orderItem: any) => ({
							produtoId: orderItem.product?.id || orderItem.custom?.id || 'N/A',
							variationId: orderItem.variationId,
							nome:
								orderItem.product?.name ||
								orderItem.custom?.productName ||
								'Produto Desconhecido',
							cor: orderItem.color,
							quantidade: orderItem.quantity || 0,
							logotype: orderItem.logoType || 'text',
							preco: orderItem.unitPrice || 0,
						}));
					}

					let statusPedido: Pedido['status'] = 'pendente';
					const validStatuses: Pedido['status'][] = [
						'pendente',
						'processando',
						'concluido',
						'cancelado',
					];
					if (
						typeof apiPedido.status === 'string' &&
						validStatuses.includes(apiPedido.status)
					) {
						statusPedido = apiPedido.status;
					}

					return {
						id: apiPedido.id,
						identificador: apiPedido.identificador ?? undefined,
						cliente: clienteNome,
						endereco: clienteEndereco,
						cliente_telefone: clienteTelefone,
						cliente_email: clienteEmail,
						empresa: clienteEmpresa,
						cep: clienteCep,
						cnpjCpf: clienteCnpjCpf,
						tipoPessoa: apiPedido.cliente_infos?.tipoPessoa,
						inscricaoEstadual: apiPedido.cliente_infos?.inscricaoEstadual,
						enderecoUf: apiPedido.cliente_infos?.enderecoUf,
						enderecoCidade: apiPedido.cliente_infos?.enderecoCidade,
						enderecoLogradouro: apiPedido.cliente_infos?.enderecoLogradouro,
						enderecoNumero: apiPedido.cliente_infos?.enderecoNumero,
						enderecoComplemento: apiPedido.cliente_infos?.enderecoComplemento,
						enderecoBairro: apiPedido.cliente_infos?.enderecoBairro,
						cliente_infos: apiPedido.cliente_infos,
						logo: apiPedido.logo || '',
						logo_raw: apiPedido.logo_raw || '',
						produtos: produtosPedido,
						total: safeNumber(apiPedido.total),
						status: statusPedido,
						statusPagamento: apiPedido.statusPagamento || undefined,
						etiqueta: apiPedido.etiqueta || undefined,
						descricao: apiPedido.descricao || undefined,
						nomesLista: apiPedido.nomesLista || [],
						previas: apiPedido.previas || [],
						arquivos: apiPedido.arquivos || [],
						svgs: apiPedido.svgs || [],
						svgs_legacy: apiPedido.svgs_legacy || [],
						producao_checklist: apiPedido.producao_checklist || undefined,
						ParametroVenda: apiPedido.ParametroVenda || undefined,
						impressao_etiqueta: apiPedido.impressao_etiqueta ?? false,
						dataPedido: safeDateToISOWithFallback(apiPedido.data_pedido),
						total_custo: safeNumber(apiPedido.total_custo),
						criadoPor: apiPedido.criadoPor || null,
						vendidoPor: apiPedido.vendidoPor || null,
						realizado_por: apiPedido.realizado_por || null,
						total_bruto: safeNumber(apiPedido.total_bruto),
						tipo_maquina: apiPedido.tipo_maquina || undefined,
						custo_dtf_UV:
							apiPedido.custo_dtf_UV != null
								? safeNumber(apiPedido.custo_dtf_UV)
								: undefined,
						metricas: apiPedido.metricas
							? Array.isArray(apiPedido.metricas)
								? apiPedido.metricas
								: [apiPedido.metricas]
							: undefined,
						pedido_futuro: apiPedido.pedido_futuro ?? false,
						pedido_anotacao: apiPedido.pedido_anotacao ?? false,
						resumo_atendimento: apiPedido.resumo_atendimento || undefined,
						status_atendimento: apiPedido.status_atendimento || undefined,
						link_conversa: apiPedido.link_conversa || undefined,
						data_conclusao: safeDateToISO(apiPedido.data_conclusao),
						data_edicao: safeDateToISO(apiPedido.data_edicao),
						editado_por: apiPedido.editado_por || undefined,
						editado_acao: apiPedido.editado_acao || undefined,
						data_entrega: safeDateToISO(apiPedido.data_entrega),
						codigo_barras: apiPedido.codigo_barras || undefined,
						bipado: apiPedido.bipado ?? false,
						data_bipagem: safeDateToISO(apiPedido.data_bipagem),
						bipado_por: apiPedido.bipado_por || undefined,
					};
				},
			);

			setPedidos(mappedPedidos);
		} catch (err) {
			console.error('❌ [CTX] Error ao recarregar pedidos:', err);
		} finally {
			isRecarregandoPedidosRef.current = false;
		}
	}, [safeDateToISO, safeDateToISOWithFallback, safeNumber]);

	const refreshData = useCallback(async () => {
		// Já carregamos pedidos dentro de fetchData, então evitar chamada extra à API
		await fetchData(true);
	}, [fetchData]);

	// 🚀 Função para recarregar apenas os produtos (estoque) - otimização para WebSocket
	const recarregarProdutos = useCallback(async () => {
		try {
			const produtosResponse = await fetch(`${API_BASE_URL}/produto`);
			if (!produtosResponse.ok) throw new Error('Falha ao buscar produtos');

			const produtosData = await produtosResponse.json();
			if (!Array.isArray(produtosData))
				throw new Error('Resposta de produtos não é um array.');

			setProdutos(produtosData);
			console.log(
				`[CTX] Produtos recarregados: ${produtosData.length} produtos`,
			);
		} catch (err) {
			console.error('CTX Error ao recarregar produtos:', err);
		}
	}, []);

	// 🚀 Função para recarregar apenas as perdas - evita refreshData() completo
	const recarregarPerdas = useCallback(async () => {
		try {
			const response = await fetch(`${API_BASE_URL}/perdas`);
			if (!response.ok) throw new Error('Falha ao buscar perdas');
			const perdasRaw = await response.json();
			if (!Array.isArray(perdasRaw))
				throw new Error('Resposta de perdas não é um array.');

			const perdasMapeadas: Perda[] = perdasRaw.map((perda: any) => ({
				id: perda.id,
				produtoId: perda.produtoId,
				variationId: undefined,
				produtoNome: '',
				cor: undefined,
				quantidade: perda.quantidade,
				valorUnitario: 0,
				valorTotal: safeNumber(perda.valorTotal),
				motivo: perda.motivo,
				descricao: perda.descricao,
				dataPerda: perda.dataPerda,
				responsavel: perda.responsavel,
				imagens: [],
				imagensExistentes: perda.image ? [perda.image] : [],
				image: perda.image || undefined,
			}));
			setPerdas(perdasMapeadas);
			console.log(`[CTX] Perdas recarregadas: ${perdasMapeadas.length} perdas`);
		} catch (err) {
			console.error('[CTX] Erro ao recarregar perdas:', err);
		}
	}, [safeNumber]);

	// 🚀 Função para recarregar apenas os custos - evita refreshData() completo
	const recarregarCustos = useCallback(async () => {
		try {
			const response = await fetch(`${API_BASE_URL}/custos`);
			if (!response.ok) throw new Error('Falha ao buscar custos');
			const custosRaw = await response.json();
			if (!Array.isArray(custosRaw))
				throw new Error('Resposta de custos não é um array.');

			const custosMapeados: Custo[] = custosRaw.map((custo: any) => ({
				id: custo.id,
				categoria: custo.categoria,
				subcategoria: custo.subcategoria,
				descricao: custo.descricao,
				valor: safeNumber(custo.valor),
				dataVencimento: custo.dataVencimento,
				dataPagamento: custo.dataPagamento || undefined,
				status: custo.status,
				fornecedor: custo.fornecedor || undefined,
				observacoes: custo.observacoes || undefined,
				recorrente: custo.recorrente || undefined,
				centroCusto: custo.centroCusto || undefined,
			}));
			setCustos(custosMapeados);
			console.log(`[CTX] Custos recarregados: ${custosMapeados.length} custos`);
		} catch (err) {
			console.error('[CTX] Erro ao recarregar custos:', err);
		}
	}, [safeNumber]);

	// 🚀 OTIMIZAÇÃO: Funções para atualização direta do estado (sem fetch)
	// Adicionar um novo pedido diretamente no estado
	const adicionarPedidoNoEstado = useCallback(
		(pedidoData: any) => {
			if (!pedidoData?.id) return;

			// Mapear dados do pedido para o formato do estado
			let clienteNome = 'N/A';
			if (
				pedidoData.cliente_infos &&
				typeof pedidoData.cliente_infos === 'object'
			) {
				clienteNome = pedidoData.cliente_infos.name || 'Nome não informado';
			} else if (pedidoData.cliente) {
				clienteNome = pedidoData.cliente;
			}

			// Mapear produtos corretamente (campo 'item' do Prisma para 'produtos' do estado)
			let produtosMapeados: Pedido['produtos'] = [];
			const itensOrigem = pedidoData.item || pedidoData.produtos || [];
			if (Array.isArray(itensOrigem)) {
				produtosMapeados = itensOrigem.map((orderItem: any) => ({
					produtoId:
						orderItem.produtoId ||
						orderItem.product?.id ||
						orderItem.custom?.id ||
						'N/A',
					variationId: orderItem.variationId,
					nome:
						orderItem.nome ||
						orderItem.name ||
						orderItem.product?.name ||
						orderItem.custom?.productName ||
						'Produto',
					cor: orderItem.cor || orderItem.color,
					quantidade: orderItem.quantidade || orderItem.quantity || 0,
					logotype: orderItem.logotype || orderItem.logoType || 'text',
					preco: orderItem.preco || orderItem.unitPrice || 0,
				}));
			}

			const novoPedido: Pedido = {
				id: pedidoData.id,
				identificador: pedidoData.identificador ?? undefined,
				cliente: clienteNome,
				endereco:
					pedidoData.cliente_infos?.address || pedidoData.endereco || 'N/A',
				cliente_telefone:
					pedidoData.cliente_infos?.phone ||
					pedidoData.cliente_telefone ||
					'N/A',
				cliente_email:
					pedidoData.cliente_infos?.email || pedidoData.cliente_email || 'N/A',
				empresa:
					pedidoData.cliente_infos?.company || pedidoData.empresa || 'N/A',
				cep: pedidoData.cliente_infos?.cep || pedidoData.cep || 'N/A',
				cnpjCpf:
					pedidoData.cliente_infos?.cnpjCpf || pedidoData.cnpjCpf || 'N/A',
				tipoPessoa: (pedidoData.cliente_infos as any)?.tipoPessoa,
				inscricaoEstadual: (pedidoData.cliente_infos as any)?.inscricaoEstadual,
				enderecoUf: (pedidoData.cliente_infos as any)?.enderecoUf,
				enderecoCidade: (pedidoData.cliente_infos as any)?.enderecoCidade,
				enderecoLogradouro: (pedidoData.cliente_infos as any)
					?.enderecoLogradouro,
				enderecoNumero: (pedidoData.cliente_infos as any)?.enderecoNumero,
				enderecoComplemento: (pedidoData.cliente_infos as any)
					?.enderecoComplemento,
				enderecoBairro: (pedidoData.cliente_infos as any)?.enderecoBairro,
				cliente_infos: pedidoData.cliente_infos,
				logo: pedidoData.logo || '',
				logo_raw: pedidoData.logo_raw || '',
				produtos: produtosMapeados,
				total: safeNumber(pedidoData.total),
				status: pedidoData.status || 'pendente',
				statusPagamento: pedidoData.statusPagamento || undefined,
				etiqueta: pedidoData.etiqueta || undefined,
				descricao: pedidoData.descricao || undefined,
				nomesLista: pedidoData.nomesLista || [],
				previas: pedidoData.previas || [],
				arquivos: pedidoData.arquivos || [],
				svgs: pedidoData.svgs || [],
				svgs_legacy: pedidoData.svgs_legacy || [],
				ParametroVenda: pedidoData.ParametroVenda || undefined,
				impressao_etiqueta: pedidoData.impressao_etiqueta ?? false,
				dataPedido: safeDateToISOWithFallback(
					pedidoData.data_pedido || pedidoData.dataPedido,
				),
				total_custo: safeNumber(pedidoData.total_custo),
				criadoPor: pedidoData.criadoPor || null,
				vendidoPor: pedidoData.vendidoPor || null,
				realizado_por: pedidoData.realizado_por || null,
				total_bruto: safeNumber(pedidoData.total_bruto),
				tipo_maquina: pedidoData.tipo_maquina || undefined,
				custo_dtf_UV:
					pedidoData.custo_dtf_UV != null
						? safeNumber(pedidoData.custo_dtf_UV)
						: undefined,
				metricas: pedidoData.metricas
					? Array.isArray(pedidoData.metricas)
						? pedidoData.metricas
						: [pedidoData.metricas]
					: undefined,
				pedido_futuro: pedidoData.pedido_futuro ?? false,
				pedido_anotacao: pedidoData.pedido_anotacao ?? false,
				resumo_atendimento: pedidoData.resumo_atendimento || undefined,
				status_atendimento: pedidoData.status_atendimento || undefined,
				link_conversa: pedidoData.link_conversa || undefined,
				data_conclusao: safeDateToISO(pedidoData.data_conclusao),
				data_edicao: safeDateToISO(pedidoData.data_edicao),
				editado_por: pedidoData.editado_por || undefined,
				editado_acao: pedidoData.editado_acao || undefined,
				data_entrega: safeDateToISO(pedidoData.data_entrega),
				codigo_barras: pedidoData.codigo_barras || undefined,
				bipado: pedidoData.bipado ?? false,
				data_bipagem: safeDateToISO(pedidoData.data_bipagem),
				bipado_por: pedidoData.bipado_por || undefined,
			};

			setPedidos((prev) => {
				// Evitar duplicatas
				if (prev.some((p) => p.id === novoPedido.id)) return prev;
				return [novoPedido, ...prev];
			});
		},
		[safeDateToISO, safeDateToISOWithFallback, safeNumber],
	);

	// Atualizar um pedido existente diretamente no estado
	const atualizarPedidoNoEstado = useCallback(
		(pedidoData: any) => {
			if (!pedidoData?.id) return;

			setPedidos((prev) =>
				prev.map((p) => {
					if (p.id !== pedidoData.id) return p;

					// 🚀 PROTEÇÃO: Se há um update otimista pendente para este pedido,
					// preservar o status otimista e não deixar o WebSocket sobrescrever.
					// Isso evita o "echo" do WebSocket revertendo a mudança de status.
					const optimistic = optimisticStatusUpdatesRef.current.get(
						pedidoData.id,
					);
					const useOptimisticStatus =
						optimistic && Date.now() - optimistic.timestamp < 5000;
					const effectiveStatus = useOptimisticStatus
						? optimistic.status
						: (pedidoData.status ?? p.status);

					// Mesclar dados existentes com novos dados (TODOS os campos)
					return {
						...p,
						status: effectiveStatus,
						total:
							pedidoData.total != null ? safeNumber(pedidoData.total) : p.total,
						total_custo:
							pedidoData.total_custo != null
								? safeNumber(pedidoData.total_custo)
								: p.total_custo,
						total_bruto:
							pedidoData.total_bruto != null
								? safeNumber(pedidoData.total_bruto)
								: p.total_bruto,
						statusPagamento: pedidoData.statusPagamento ?? p.statusPagamento,
						etiqueta: pedidoData.etiqueta ?? p.etiqueta,
						descricao: pedidoData.descricao ?? p.descricao,
						impressao_etiqueta:
							pedidoData.impressao_etiqueta ?? p.impressao_etiqueta,
						data_conclusao: pedidoData.data_conclusao
							? safeDateToISO(pedidoData.data_conclusao)
							: p.data_conclusao,
						data_edicao: pedidoData.data_edicao
							? safeDateToISO(pedidoData.data_edicao)
							: p.data_edicao,
						editado_por: pedidoData.editado_por ?? p.editado_por,
						editado_acao: pedidoData.editado_acao ?? p.editado_acao,
						data_entrega:
							pedidoData.data_entrega !== undefined
								? pedidoData.data_entrega
									? safeDateToISO(pedidoData.data_entrega)
									: undefined
								: p.data_entrega,
						codigo_barras:
							pedidoData.codigo_barras ??
							pedidoData.codigoBarras ??
							p.codigo_barras,
						bipado: pedidoData.bipado ?? p.bipado,
						data_bipagem: pedidoData.data_bipagem
							? safeDateToISO(pedidoData.data_bipagem)
							: p.data_bipagem,
						bipado_por: pedidoData.bipado_por ?? p.bipado_por,
						nomesLista: pedidoData.nomesLista ?? p.nomesLista,
						previas: pedidoData.previas ?? p.previas,
						arquivos: pedidoData.arquivos ?? p.arquivos,
						svgs: pedidoData.svgs ?? p.svgs,
						svgs_legacy: pedidoData.svgs_legacy ?? p.svgs_legacy,
						producao_checklist:
							pedidoData.producao_checklist !== undefined
								? pedidoData.producao_checklist
								: p.producao_checklist,
						// Campos que estavam faltando - causavam bugs no realtime
						realizado_por: pedidoData.realizado_por ?? p.realizado_por,
						criadoPor: pedidoData.criadoPor ?? p.criadoPor,
						vendidoPor: pedidoData.vendidoPor ?? p.vendidoPor,
						ParametroVenda: pedidoData.ParametroVenda ?? p.ParametroVenda,
						tipo_maquina: pedidoData.tipo_maquina ?? p.tipo_maquina,
						custo_dtf_UV:
							pedidoData.custo_dtf_UV != null
								? safeNumber(pedidoData.custo_dtf_UV)
								: p.custo_dtf_UV,
						pedido_futuro: pedidoData.pedido_futuro ?? p.pedido_futuro,
						pedido_anotacao: pedidoData.pedido_anotacao ?? p.pedido_anotacao,
						resumo_atendimento:
							pedidoData.resumo_atendimento ?? p.resumo_atendimento,
						status_atendimento:
							pedidoData.status_atendimento ?? p.status_atendimento,
						link_conversa: pedidoData.link_conversa ?? p.link_conversa,
						metricas: pedidoData.metricas ?? p.metricas,
						identificador: pedidoData.identificador ?? p.identificador,
						logo: pedidoData.logo ?? p.logo,
						logo_raw: pedidoData.logo_raw ?? p.logo_raw,
						cliente:
							pedidoData.cliente ||
							(pedidoData.cliente_infos as any)?.name ||
							p.cliente,
						endereco: (pedidoData.cliente_infos as any)?.address ?? p.endereco,
						cliente_telefone:
							(pedidoData.cliente_infos as any)?.phone ?? p.cliente_telefone,
						cliente_email:
							(pedidoData.cliente_infos as any)?.email ?? p.cliente_email,
						empresa: (pedidoData.cliente_infos as any)?.company ?? p.empresa,
						cep: (pedidoData.cliente_infos as any)?.cep ?? p.cep,
						cnpjCpf: (pedidoData.cliente_infos as any)?.cnpjCpf ?? p.cnpjCpf,
						tipoPessoa:
							(pedidoData.cliente_infos as any)?.tipoPessoa ?? p.tipoPessoa,
						inscricaoEstadual:
							(pedidoData.cliente_infos as any)?.inscricaoEstadual ??
							p.inscricaoEstadual,
						enderecoUf:
							(pedidoData.cliente_infos as any)?.enderecoUf ?? p.enderecoUf,
						enderecoCidade:
							(pedidoData.cliente_infos as any)?.enderecoCidade ??
							p.enderecoCidade,
						enderecoLogradouro:
							(pedidoData.cliente_infos as any)?.enderecoLogradouro ??
							p.enderecoLogradouro,
						enderecoNumero:
							(pedidoData.cliente_infos as any)?.enderecoNumero ??
							p.enderecoNumero,
						enderecoComplemento:
							(pedidoData.cliente_infos as any)?.enderecoComplemento ??
							p.enderecoComplemento,
						enderecoBairro:
							(pedidoData.cliente_infos as any)?.enderecoBairro ??
							p.enderecoBairro,
						cliente_infos: pedidoData.cliente_infos ?? p.cliente_infos,
						dataPedido: pedidoData.data_pedido
							? safeDateToISOWithFallback(pedidoData.data_pedido)
							: p.dataPedido,
						produtos: (() => {
							const itensOrigem = pedidoData.item || pedidoData.produtos;
							if (!itensOrigem || !Array.isArray(itensOrigem))
								return p.produtos;
							return itensOrigem.map((orderItem: any) => ({
								produtoId:
									orderItem.produtoId ||
									orderItem.product?.id ||
									orderItem.custom?.id ||
									'N/A',
								variationId: orderItem.variationId,
								nome:
									orderItem.nome ||
									orderItem.name ||
									orderItem.product?.name ||
									orderItem.custom?.productName ||
									'Produto',
								cor: orderItem.cor || orderItem.color,
								quantidade: orderItem.quantidade || orderItem.quantity || 0,
								logotype: orderItem.logotype || orderItem.logoType || 'text',
								preco: orderItem.preco || orderItem.unitPrice || 0,
								custo_materia: orderItem.custo_materia ?? 0,
							}));
						})(),
					};
				}),
			);
		},
		[safeDateToISO, safeDateToISOWithFallback, safeNumber],
	);

	// Remover um pedido do estado
	const removerPedidoDoEstado = useCallback((pedidoId: string) => {
		if (!pedidoId) return;
		setPedidos((prev) => prev.filter((p) => p.id !== pedidoId));
	}, []);

	// 🚀 Adicionar uma variação diretamente no estado (sem fetch). Idempotente por id.
	const adicionarVariacaoNoEstado = useCallback(
		(produtoId: string, variation: ProductVariante) => {
			if (!produtoId || !variation?.id) return;
			setProdutos((prev) =>
				prev.map((p) => {
					if (p.id !== produtoId) return p;
					if (p.variations.some((v) => v.id === variation.id)) return p;
					return { ...p, variations: [...p.variations, variation] };
				}),
			);
		},
		[],
	);

	// 🚀 Atualizar uma variação no estado (sem fetch). Faz merge dos campos enviados.
	const atualizarVariacaoNoEstado = useCallback(
		(variation: Partial<ProductVariante> & { id: string }) => {
			if (!variation?.id) return;
			setProdutos((prev) =>
				prev.map((p) => ({
					...p,
					variations: p.variations.map((v) =>
						v.id === variation.id ? { ...v, ...variation } : v,
					),
				})),
			);
		},
		[],
	);

	// 🚀 Atualizar campos de um produto no estado (sem fetch). Faz merge dos campos enviados.
	const atualizarProdutoNoEstado = useCallback(
		(produtoUpdate: Partial<Produto> & { id: string }) => {
			if (!produtoUpdate?.id) return;
			setProdutos((prev) =>
				prev.map((p) =>
					p.id === produtoUpdate.id ? { ...p, ...produtoUpdate } : p,
				),
			);
		},
		[],
	);

	// 🚀 Remover uma variação do estado (sem fetch).
	const removerVariacaoDoEstado = useCallback((variationId: string) => {
		if (!variationId) return;
		setProdutos((prev) =>
			prev.map((p) => ({
				...p,
				variations: p.variations.filter((v) => v.id !== variationId),
			})),
		);
	}, []);

	// Escutar eventos de pedidos via WebSocket para atualizar em tempo real
	// IMPORTANTE: Este useEffect deve estar DEPOIS da definição de recarregarPedidos
	useEffect(() => {
		if (!socket || !user || !isConnected || !empresaDomain) {
			console.log(
				`[CTX WebSocket] ⏸️ Aguardando conexão - socket: ${!!socket}, user: ${!!user}, isConnected: ${isConnected}, empresaDomain: ${empresaDomain}`,
			);
			return;
		}

		console.log(
			`[CTX WebSocket] 🔌 Conectado! Entrando na sala de estoque para usuário ${user.id} (empresa: ${empresaDomain})`,
		);

		// Entrar na sala de estoque para receber atualizações em tempo real
		emit('estoque:join', { userId: user.id });

		const handlePedidoCreated = (pedido: any) => {
			// 🔥 FILTRO POR EMPRESA: só processar notificações da mesma empresa
			const payloadEmpresaDomain = pedido.empresaDomain;
			if (!payloadEmpresaDomain || payloadEmpresaDomain !== empresaDomain) {
				return;
			}
			// 🚀 OTIMIZAÇÃO: Adicionar pedido diretamente no estado (sem fetch)
			adicionarPedidoNoEstado(pedido);
		};

		const handlePedidoUpdated = (pedido: any) => {
			// 🔥 FILTRO POR EMPRESA: só processar notificações da mesma empresa
			const payloadEmpresaDomain = pedido.empresaDomain;
			if (!payloadEmpresaDomain || payloadEmpresaDomain !== empresaDomain) {
				return;
			}
			// 🚀 OTIMIZAÇÃO: Atualizar pedido diretamente no estado (sem fetch)
			atualizarPedidoNoEstado(pedido);
		};

		const handlePedidoDeleted = (payload: {
			id: string;
			empresaDomain?: string;
		}) => {
			// 🔥 FILTRO POR EMPRESA: só processar notificações da mesma empresa
			const payloadEmpresaDomain = payload.empresaDomain;
			if (!payloadEmpresaDomain || payloadEmpresaDomain !== empresaDomain) {
				return;
			}
			// 🚀 OTIMIZAÇÃO: Remover pedido diretamente do estado (sem fetch)
			removerPedidoDoEstado(payload.id);
		};

		// 🔥 Handler para atualizações de estoque em tempo real
		const handleEstoqueUpdated = async (payload: {
			empresaDomain?: string;
			action?: string;
			variationId?: string;
			variationIds?: string[];
			produtoId?: string;
			pedidoId?: string;
			variation?: ProductVariante & { productId?: string };
			produto?: Partial<Produto> & { id: string };
		}) => {
			// 🔥 FILTRO POR EMPRESA: só processar notificações da mesma empresa
			const payloadEmpresaDomain = payload.empresaDomain;
			if (!payloadEmpresaDomain || payloadEmpresaDomain !== empresaDomain) {
				console.log(
					`[CTX WebSocket] ⚠️ Ignorando evento de estoque de outra empresa: ${payloadEmpresaDomain} (esperado: ${empresaDomain})`,
				);
				return; // Ignorar notificações de outras empresas
			}

			console.log(
				`[CTX WebSocket] 📦 Estoque atualizado (${payload.action || 'update'}) - Pedido: ${payload.pedidoId || 'N/A'} - Variações: ${payload.variationIds?.length || 0}`,
			);

			try {
				switch (payload.action) {
					case 'variacao_criada': {
						const produtoId = payload.produtoId || payload.variation?.productId;
						if (payload.variation && produtoId) {
							adicionarVariacaoNoEstado(produtoId, payload.variation);
						}
						break;
					}
					case 'variacao_imagem_atualizada':
					case 'variacao_cor_atualizada':
					case 'variacao_custo_atualizado':
					case 'variacao_atualizada_manual': {
						if (payload.variation) {
							atualizarVariacaoNoEstado(payload.variation);
						}
						break;
					}
					case 'variacao_removida': {
						if (payload.variationId) {
							removerVariacaoDoEstado(payload.variationId);
						}
						break;
					}
					case 'produto_atualizado': {
						if (payload.produto) {
							atualizarProdutoNoEstado(payload.produto);
						}
						break;
					}
					default: {
						// pedido_*, import_ml, publish_ml, etc — fallback seguro
						await recarregarProdutos();
						break;
					}
				}
			} catch (error) {
				console.error(
					`[CTX WebSocket] ❌ Erro ao tratar estoque:updated:`,
					error,
				);
			}
		};

		// Registrar listeners
		on('pedido:created', handlePedidoCreated);
		on('pedido:updated', handlePedidoUpdated);
		on('pedido:deleted', handlePedidoDeleted);
		on('estoque:updated', handleEstoqueUpdated);

		return () => {
			// Sair da sala de estoque
			emit('estoque:leave', { userId: user.id });
			// Limpar listeners ao desmontar
			off('pedido:created', handlePedidoCreated);
			off('pedido:updated', handlePedidoUpdated);
			off('pedido:deleted', handlePedidoDeleted);
			off('estoque:updated', handleEstoqueUpdated);
		};
	}, [
		socket,
		user?.id,
		isConnected,
		empresaDomain,
		on,
		off,
		emit,
		adicionarPedidoNoEstado,
		atualizarPedidoNoEstado,
		removerPedidoDoEstado,
		adicionarVariacaoNoEstado,
		atualizarVariacaoNoEstado,
		atualizarProdutoNoEstado,
		removerVariacaoDoEstado,
		recarregarProdutos,
		user,
	]);

	const criarUsuario = async (usuario: Omit<UserSystem, 'id'>) => {
		setIsLoading(true);
		setError(null);
		try {
			const _response = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(usuario),
				},
			);
		} catch (err) {
			console.error('Erro ao criar usuário:', err);
			setError(
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao criar usuário',
			);
		}
	};

	const getPermissoesUsuario = async (
		id: string,
	): Promise<ModeloPermissoes> => {
		// Se as permissões já estão carregadas e são do usuário atual, retorna do cache
		if (permissoesUsuario && user?.id === id) {
			return permissoesUsuario;
		}

		setIsLoading(true);
		setError(null);
		try {
			const response = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios/${id}/permissoes`,
			);
			if (!response.ok)
				throw new Error('Falha ao buscar permissões do usuário');
			const data = await response.json();

			// Só atualiza o estado se for o usuário logado
			if (id === user?.id) {
				setPermissoesUsuario(data);
			}

			return data;
		} catch (err) {
			console.error('Erro ao buscar permissões do usuário:', err);
			setError(
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao buscar permissões do usuário',
			);
			// Adicionar um return com valor padrão
			return {} as ModeloPermissoes; // ou throw err para propagar o erro
		} finally {
			setIsLoading(false);
		}
	};

	const atualizarUsuario = async (id: string, usuario: Partial<UserSystem>) => {
		setIsLoading(true);
		setError(null);
		try {
			const response = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios/${id}`,
				{
					method: 'PUT',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(usuario),
				},
			);

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Erro ao atualizar usuário');
			}

			// Recarregar lista de usuários
			const usuariosResponse = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios`,
			);
			if (usuariosResponse.ok) {
				const usuariosData = await usuariosResponse.json();
				setUsuarios(usuariosData);
			}
		} catch (err) {
			console.error('Erro ao atualizar usuário:', err);
			setError(
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar usuário',
			);
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	const removerUsuario = async (id: string) => {
		setIsLoading(true);
		setError(null);
		try {
			const response = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios/${id}`,
				{
					method: 'DELETE',
				},
			);

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Erro ao remover usuário');
			}

			// Recarregar lista de usuários
			const usuariosResponse = await fetch(
				`${API_BASE_URL}/gerencia-system/usuarios`,
			);
			if (usuariosResponse.ok) {
				const usuariosData = await usuariosResponse.json();
				setUsuarios(usuariosData);
			}
		} catch (err) {
			console.error('Erro ao remover usuário:', err);
			setError(
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao remover usuário',
			);
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	// ✅ NOVA FUNÇÃO adicionarProduto - Envia JSON em vez de FormData
	const adicionarProduto = async (produtoData: {
		name: string;
		description?: string;
		category: string;
		basePrice: number;
		provider: string;
		variations: Array<{
			color: string;
			quantity: number;
			custo_materia: number;
			imageUrl?: string; // ✅ Recebe imageUrl em vez de image (File)
		}>;
	}) => {
		setError(null);
		try {
			// ✅ NÃO usamos mais FormData. O objeto 'produtoData' já está pronto.
			const response = await fetch(`${API_BASE_URL}/produto`, {
				method: 'POST',
				// ✅ 1. Definir o cabeçalho como JSON
				headers: {
					'Content-Type': 'application/json',
				},
				// ✅ 2. Enviar o objeto de dados convertido para string JSON
				body: JSON.stringify(produtoData),
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({
					error: `Erro ${response.status}: ${response.statusText}`,
				}));
				throw new Error(
					errorData.details || errorData.error || 'Erro desconhecido',
				);
			}

			// 🚀 Recarregar apenas produtos (não o sistema inteiro)
			await recarregarProdutos();

			// toast.success já está no seu componente `GestaoEstoque`, então não precisa duplicar aqui.
		} catch (err: unknown) {
			console.error('Erro ao adicionar produto:', err);
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao adicionar produto.';
			setError(message);
			toast.error(message);
		}
	};

	const removerPedido = async (id: string): Promise<void> => {
		try {
			const apiUrl = `${API_BASE_URL}/pedido/${id}`;
			const response = await fetch(apiUrl, { method: 'DELETE' });
			if (!response.ok) {
				let errorMessage = `Erro HTTP: ${response.status} ${response.statusText}`;
				try {
					const errorData = await response.json();
					errorMessage = errorData.error || errorData.message || errorMessage;
				} catch (_e) {
					/* ignora erro de parse */
				}
				throw new Error(`Erro ao remover pedido: ${errorMessage}`);
			}
			toast.success('Pedido removido com sucesso!');
			// 🚀 OTIMIZAÇÃO: Remover do estado local imediatamente (sem refreshData)
			// O WebSocket também vai chegar e remover (idempotente)
			removerPedidoDoEstado(id);
		} catch (err: unknown) {
			console.error('Erro na função removerPedido:', err);
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao remover pedido.';
			setError(message);
			toast.error(message);
		}
	};

	const removerProduto = async (id: string): Promise<void> => {
		try {
			const apiUrl = `${API_BASE_URL}/produto/delete/${id}`;
			const response = await fetch(apiUrl, { method: 'DELETE' });
			if (!response.ok) {
				let errorMessage = `Erro HTTP: ${response.status} ${response.statusText}`;
				try {
					const errorData = await response.json();
					errorMessage = errorData.error || errorData.message || errorMessage;
				} catch (_e) {
					/* ignora erro de parse */
				}
				throw new Error(`Erro ao remover produto: ${errorMessage}`);
			}
			toast.success('Produto Removido com Sucesso!');
			// 🚀 Remover do estado local (sem recarregar tudo)
			setProdutos((prev) => prev.filter((p) => p.id !== id));
		} catch (err: unknown) {
			console.error('Erro na função removerProduto:', err);
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao remover produto.';
			setError(message);
			toast.error(message);
		}
	};

	const atualizarQuantidadeVariacao = async (
		variationId: string,
		quantidade: number,
		custo_materia: number,
		silent?: boolean,
	) => {
		try {
			const apiUrl = `${API_BASE_URL}/produtoVariante/${variationId}`;
			const response = await fetch(apiUrl, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ quantidade, custo_materia }),
			});
			if (!response.ok) {
				let errorMessage = `Erro HTTP: ${response.status} ${response.statusText}`;
				try {
					const errorData = await response.json();
					errorMessage = errorData.error || errorData.message || errorMessage;
				} catch (_e) {}
				throw new Error(`Erro ao atualizar quantidade: ${errorMessage}`);
			}
			// Otimização: atualizar estado local diretamente em vez de recarregar tudo
			setProdutos((prev) =>
				prev.map((produto) => ({
					...produto,
					variations: produto.variations.map((v) =>
						v.id === variationId ? { ...v, quantidade, custo_materia } : v,
					),
				})),
			);
			if (!silent) {
				toast.success('Quantidade e custo atualizados com Sucesso!');
			}
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar quantidade.';
			setError(message);
			toast.error(message);
		}
	};

	const adicionarVariacao = async (
		productId: string,
		variation: {
			color: string;
			quantity: number;
			custo_materia: number;
			imageUrl?: string;
		},
	) => {
		setError(null);
		try {
			const response = await fetch(`${API_BASE_URL}/produtoVariante`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					productId: productId,
					...variation,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				throw new Error(errorData.details || 'Erro ao adicionar variação');
			}

			// 🚀 Atualizar estado local com a variação criada (sem recarregar tudo)
			const novaVariante = await response.json();
			adicionarVariacaoNoEstado(productId, novaVariante);

			toast.success('Variação adicionada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao adicionar variação.';
			setError(message);
			toast.error(message);
		}
	};

	const removerVariacao = async (variationId: string) => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/produtoVariante/${variationId}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				throw new Error('Erro ao remover variação');
			}
			toast.success('Variação removida com sucesso!');
			// 🚀 Remover do estado local (sem recarregar tudo)
			removerVariacaoDoEstado(variationId);
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao remover variação.';
			setError(message);
			toast.error(message);
		}
	};

	const criarPedido = async (pedidoDataPayload: Omit<Pedido, 'id'>) => {
		setError(null);
		const formData = new FormData();
		formData.append('customerData', JSON.stringify(pedidoDataPayload));
		formData.append('quoteItems', JSON.stringify(pedidoDataPayload.produtos));

		if (usuarioLogadoNome) {
			formData.append('criadoPor', usuarioLogadoNome);
		} else {
			console.warn(
				"Nome do usuário não disponível ao criar o pedido. Usando 'Desconhecido'.",
			);
			formData.append('criadoPor', 'Desconhecido');
		}

		try {
			const response = await fetch('/api/pedido', {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				const errorResult = await response.json().catch(() => ({
					error: 'Erro desconhecido',
					details: response.statusText,
				}));
				alert(
					`Ocorreu um erro ao enviar o orçamento: ${
						errorResult.details || errorResult.error || response.statusText
					}. Por favor, tente novamente mais tarde.`,
				);
				return;
			}

			toast.success(
				'Orçamento enviado com sucesso! Entraremos em contato em breve.',
			);
			// 🚀 OTIMIZAÇÃO: Removido refreshData() que recarregava TUDO.
			// O WebSocket já adiciona o novo pedido via adicionarPedidoNoEstado.
		} catch (err: unknown) {
			console.error('Erro ao criar pedido:', err);
		}
	};

	const atualizarPedido = async (id: string, pedidoData: FormData) => {
		setError(null);
		try {
			const response = await fetch(`${API_BASE_URL}/pedido/${id}`, {
				method: 'PUT',
				body: pedidoData,
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({
					error: `Erro ${response.status} ao atualizar pedido.`,
				}));
				throw new Error(
					errorData.error || errorData.message || `Erro ao atualizar o pedido.`,
				);
			}

			const result = await response.json();
			// 🚀 OTIMIZAÇÃO: Atualizar estado diretamente com a resposta da API (sem refreshData)
			// O WebSocket também vai chegar e atualizar (idempotente)
			if (result.updatedPedido) {
				atualizarPedidoNoEstado(result.updatedPedido);
			}
			toast.success('Pedido atualizado com sucesso!');
		} catch (err: unknown) {
			console.error('Erro ao atualizar pedido:', err);
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar pedido.';
			setError(message);
			toast.error(message);
		}
	};

	const atualizarStatusPedido = async (
		id: string,
		status: Pedido['status'],
		password?: string,
	) => {
		// 🚀 OTIMIZAÇÃO: Update otimista ANTES da API call (UI atualiza instantaneamente)
		let statusAnterior: Pedido['status'] | null = null;
		setPedidos((prev) =>
			prev.map((p) => {
				if (p.id === id) {
					statusAnterior = p.status;
					return { ...p, status };
				}
				return p;
			}),
		);

		// 🛡️ Registrar update otimista para proteger contra echo do WebSocket
		optimisticStatusUpdatesRef.current.set(id, {
			status,
			timestamp: Date.now(),
		});

		try {
			const body: { status: string; password_action?: string } = { status };
			if (status === 'cancelado' && password) {
				body.password_action = password;
			}
			// Usa PUT /api/pedido/${id} (JSON) que comprovadamente emite WebSocket corretamente
			const response = await fetch(`${API_BASE_URL}/pedido/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body),
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({
					error: `Erro ${response.status} ao atualizar status: ${response.statusText}`,
				}));
				throw new Error(
					errorData.error ||
						errorData.message ||
						`Erro ao atualizar status: ${response.statusText}`,
				);
			}

			toast.success(`Status do pedido atualizado para ${status}!`);

			// Se o status foi alterado para "cancelado", o estoque foi devolvido no backend
			// Recarregar apenas produtos (não tudo) para refletir mudanças de estoque
			if (status === 'cancelado') {
				await recarregarProdutos();
			}

			// 🛡️ Remover proteção otimista após confirmação da API (com delay para cobrir WebSocket)
			setTimeout(() => {
				optimisticStatusUpdatesRef.current.delete(id);
			}, 5000);
		} catch (err: unknown) {
			console.error('Erro ao atualizar status do pedido:', err);
			// 🔄 ROLLBACK: Reverter para o status anterior em caso de erro
			optimisticStatusUpdatesRef.current.delete(id);
			if (statusAnterior !== null) {
				setPedidos((prev) =>
					prev.map((p) =>
						p.id === id ? { ...p, status: statusAnterior! } : p,
					),
				);
			}
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar status.';
			setError(message);
			toast.error(message);
			throw err;
		}
	};

	const darBaixaPedido = async (
		id: string,
		status: Pedido['status'] = 'concluido',
	) => {
		// 🚀 OTIMIZAÇÃO: Update otimista ANTES da API call
		let statusAnterior: Pedido['status'] | null = null;
		setPedidos((prev) =>
			prev.map((p) => {
				if (p.id === id) {
					statusAnterior = p.status;
					return { ...p, status };
				}
				return p;
			}),
		);

		// 🛡️ Registrar update otimista para proteger contra echo do WebSocket
		optimisticStatusUpdatesRef.current.set(id, {
			status,
			timestamp: Date.now(),
		});

		try {
			const apiUrl = `${API_BASE_URL}/pedido/status/${id}`;
			const response = await fetch(apiUrl, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status }),
			});

			if (!response.ok) {
				let errorMessage = `Erro HTTP: ${response.status} ${response.statusText}`;
				try {
					const errorData = await response.json();
					errorMessage = errorData.error || errorData.message || errorMessage;
				} catch (_e) {
					/* ignora erro de parse */
				}
				throw new Error(`Erro ao atualizar quantidade: ${errorMessage}`);
			}

			toast.success('Pedido Atualizado com Sucesso!');

			// 🛡️ Remover proteção otimista após confirmação da API (com delay para cobrir WebSocket)
			setTimeout(() => {
				optimisticStatusUpdatesRef.current.delete(id);
			}, 5000);
		} catch (err: unknown) {
			console.error('Erro na função darBaixaPedido:', err);
			// 🔄 ROLLBACK: Reverter para o status anterior em caso de erro
			optimisticStatusUpdatesRef.current.delete(id);
			if (statusAnterior !== null) {
				setPedidos((prev) =>
					prev.map((p) =>
						p.id === id ? { ...p, status: statusAnterior! } : p,
					),
				);
			}
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar pedido.';
			setError(message);
			toast.error(message);
		}
	};

	const adicionarPerda = async (perdaData: Omit<Perda, 'id'>) => {
		setError(null);
		const formData = new FormData();
		formData.append('produtoId', perdaData.produtoId);
		if (perdaData.variationId)
			formData.append('variationId', perdaData.variationId);
		formData.append('quantidade', perdaData.quantidade.toString());
		formData.append('motivo', perdaData.motivo);
		formData.append('descricao', perdaData.descricao);
		formData.append('dataPerda', perdaData.dataPerda);
		formData.append('responsavel', perdaData.responsavel);
		formData.append('valorTotal', perdaData.valorTotal.toString());

		if (perdaData.imagens && perdaData.imagens.length > 0) {
			formData.append('images', perdaData.imagens[0]);
		}

		try {
			const response = await fetch(`${API_BASE_URL}/perdas`, {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				throw new Error(`Erro ao registrar perda`);
			}

			// Atualizar quantidade da variação se especificada
			if (perdaData.variationId) {
				const produto = produtos.find((p) => p.id === perdaData.produtoId);
				const variation = produto?.variations.find(
					(v) => v.id === perdaData.variationId,
				);
				if (variation) {
					const novaQuantidade = variation.quantidade - perdaData.quantidade;
					const custoMateriaAtual = variation.custo_materia || 0;
					await atualizarQuantidadeVariacao(
						perdaData.variationId,
						novaQuantidade,
						custoMateriaAtual,
					);
				}
			}

			toast.success('Perda registrada com sucesso!');
			// 🚀 Recarregar apenas perdas (não o sistema inteiro)
			await recarregarPerdas();
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao registrar perda.';
			setError(message);
			toast.error(message);
		}
	};

	const removerPerda = async (id: string) => {
		try {
			const response = await fetch(`${API_BASE_URL}/perdas/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Erro ao remover perda`);
			}
			toast.success('Perda removida com sucesso!');
			// 🚀 Remover do estado local (sem recarregar tudo)
			setPerdas((prev) => prev.filter((p) => p.id !== id));
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao remover perda.';
			setError(message);
			toast.error(message);
		}
	};

	const atualizarPerda = async (id: string, perdaData: Partial<Perda>) => {
		try {
			const response = await fetch(`${API_BASE_URL}/perdas/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(perdaData),
			});
			if (!response.ok) {
				throw new Error(`Erro ao atualizar perda`);
			}
			toast.success('Perda atualizada com sucesso!');
			// 🚀 Recarregar apenas perdas (não o sistema inteiro)
			await recarregarPerdas();
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar perda.';
			setError(message);
			toast.error(message);
		}
	};

	const adicionarCusto = async (custoData: Omit<Custo, 'id'>) => {
		setError(null);
		try {
			const formData = new FormData();
			Object.entries(custoData).forEach(([key, value]) => {
				if (value !== null && value !== undefined) {
					formData.append(key, String(value));
				}
			});

			const response = await fetch(`${API_BASE_URL}/custos`, {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || `Erro ao adicionar custo`);
			}

			toast.success('Custo adicionado com sucesso!');
			// 🚀 Recarregar apenas custos (não o sistema inteiro)
			await recarregarCustos();
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao adicionar custo.';
			setError(message);
			toast.error(message);
		}
	};

	const removerCusto = async (id: string) => {
		try {
			const response = await fetch(`${API_BASE_URL}/custos/${id}`, {
				method: 'DELETE',
			});
			if (!response.ok) {
				throw new Error(`Erro ao remover custo`);
			}
			toast.success('Custo removido com sucesso!');
			// 🚀 Remover do estado local (sem recarregar tudo)
			setCustos((prev) => prev.filter((c) => c.id !== id));
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao remover custo.';
			setError(message);
			toast.error(message);
		}
	};

	const atualizarCusto = async (id: string, custoData: Partial<Custo>) => {
		try {
			const response = await fetch(`${API_BASE_URL}/custos/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(custoData),
			});
			if (!response.ok) {
				throw new Error(`Erro ao atualizar custo`);
			}
			toast.success('Custo atualizado com sucesso!');
			// 🚀 Recarregar apenas custos (não o sistema inteiro)
			await recarregarCustos();
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar custo.';
			setError(message);
			toast.error(message);
		}
	};

	const marcarCustoPago = async (id: string, dataPagamento: string) => {
		await atualizarCusto(id, {
			status: 'pago',
			dataPagamento,
		});
	};

	const atualizarStatusPagamento = async (
		order_nsu: string,
		statusPagamento: string,
	) => {
		setIsLoading(true);
		setError(null);
		try {
			const response = await fetch(
				`${API_BASE_URL}/pedido/order_nsu/${order_nsu}`,
				{
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ statusPagamento }),
				},
			);
			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(
					errorData.error ||
						`Erro ao atualizar status de pagamento: ${response.statusText}`,
				);
			}
			toast.success(
				`Status de pagamento do pedido (NSU: ${order_nsu}) atualizado para ${statusPagamento}!`,
			);
			// 🚀 OTIMIZAÇÃO: Removido refreshData() que recarregava TUDO.
			// O WebSocket já atualiza via atualizarPedidoNoEstado.
		} catch (err: unknown) {
			console.error('Erro ao atualizar status de pagamento:', err);
			const message =
				err instanceof Error
					? err.message
					: 'Erro desconhecido ao atualizar status de pagamento.';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// ==================== FUNÇÕES FINANCEIRAS ====================

	const recarregarFinanceiro = useCallback(async () => {
		try {
			const [resTransacoes, resBancos, resAgenda, resFornecedores] =
				await Promise.all([
					fetch(`${API_BASE_URL}/financeiro/transacoes`),
					fetch(`${API_BASE_URL}/financeiro/bancos`),
					fetch(`${API_BASE_URL}/financeiro/pagamentos/agendar`),
					fetch(`${API_BASE_URL}/financeiro/fornecedores/pagar`),
				]);

			if (resTransacoes.ok) {
				const data = await resTransacoes.json();
				setTransacoes(data);
			}
			if (resBancos.ok) {
				const data = await resBancos.json();
				setContasBancarias(data);
			}
			if (resAgenda.ok) {
				const data = await resAgenda.json();
				setPagamentosAgendados(data);
			}
			if (resFornecedores.ok) {
				const data = await resFornecedores.json();
				setPagamentosFornecedores(data);
			}
		} catch (err) {
			console.error('Erro ao recarregar dados financeiros:', err);
		}
	}, []);

	const adicionarTransacao = async (
		transacaoData: Omit<TransacaoFinanceira, 'id' | 'criado'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/financeiro/transacoes`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					tipo: transacaoData.tipo,
					categoria: transacaoData.categoria,
					descricao: transacaoData.descricao,
					valor: Number(transacaoData.valor),
					metodo: transacaoData.metodo,
					status: transacaoData.status,
					bancoId: transacaoData.bancoId || null,
				}),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao criar transação');
			}
			const nova = await response.json();
			setTransacoes([nova, ...transacoes]);
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Transação criada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao criar transação';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const atualizarTransacao = async (
		id: string,
		transacaoData: Partial<TransacaoFinanceira>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/financeiro/transacoes`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id,
					...transacaoData,
					valor: transacaoData.valor ? Number(transacaoData.valor) : undefined,
				}),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao atualizar transação');
			}
			const atualizada = await response.json();
			setTransacoes(transacoes.map((t) => (t.id === id ? atualizada : t)));
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Transação atualizada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar transação';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const removerTransacao = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/transacoes?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao excluir transação');
			}
			setTransacoes(transacoes.filter((t) => t.id !== id));
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Transação excluída com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao excluir transação';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const adicionarContaBancaria = async (
		contaData: Omit<ContaBancaria, 'id' | 'saldo'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/financeiro/bancos`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome: contaData.nome,
					agencia: contaData.agencia,
					conta: contaData.conta,
					tipo: contaData.tipo,
					saldoInicial: contaData.saldoInicial
						? Number(contaData.saldoInicial)
						: 0,
				}),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao criar conta');
			}
			await recarregarFinanceiro();
			toast.success('Conta bancária criada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao criar conta';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const atualizarContaBancaria = async (
		id: string,
		contaData: Partial<ContaBancaria>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/financeiro/bancos`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id,
					...contaData,
					saldoInicial: contaData.saldoInicial
						? Number(contaData.saldoInicial)
						: undefined,
				}),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao atualizar conta');
			}
			await recarregarFinanceiro();
			toast.success('Conta bancária atualizada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar conta';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const removerContaBancaria = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/bancos?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao excluir conta');
			}
			setContasBancarias(contasBancarias.filter((c) => c.id !== id));
			toast.success('Conta bancária excluída com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao excluir conta';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const adicionarPagamentoAgendado = async (
		pagamentoData: Omit<PagamentoAgendado, 'id'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/pagamentos/agendar`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						descricao: pagamentoData.descricao,
						favorecido: pagamentoData.favorecido,
						valor: Number(pagamentoData.valor),
						dataVencimento: pagamentoData.dataVencimento,
						metodo: pagamentoData.metodo,
						bancoId: pagamentoData.bancoId || null,
					}),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao criar agendamento');
			}
			const novo = await response.json();
			setPagamentosAgendados([...pagamentosAgendados, novo]);
			toast.success('Agendamento criado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao criar agendamento';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const atualizarPagamentoAgendado = async (
		id: string,
		pagamentoData: Partial<PagamentoAgendado>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/pagamentos/agendar`,
				{
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						id,
						...pagamentoData,
						valor: pagamentoData.valor
							? Number(pagamentoData.valor)
							: undefined,
					}),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao atualizar agendamento');
			}
			const atualizado = await response.json();
			setPagamentosAgendados(
				pagamentosAgendados.map((p) => (p.id === id ? atualizado : p)),
			);
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Agendamento atualizado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar agendamento';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const removerPagamentoAgendado = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/pagamentos/agendar?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao excluir agendamento');
			}
			setPagamentosAgendados(pagamentosAgendados.filter((p) => p.id !== id));
			toast.success('Agendamento excluído com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao excluir agendamento';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const adicionarPagamentoFornecedor = async (
		pagamentoData: Omit<PagamentoFornecedor, 'id'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/fornecedores/pagar`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						fornecedor: pagamentoData.fornecedor,
						descricao: pagamentoData.descricao,
						valor: Number(pagamentoData.valor),
						dataPagamento: pagamentoData.dataPagamento,
						metodo: pagamentoData.metodo,
						bancoId: pagamentoData.bancoId || null,
					}),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao registrar pagamento');
			}
			const novo = await response.json();
			setPagamentosFornecedores([novo, ...pagamentosFornecedores]);
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Pagamento registrado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao registrar pagamento';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	const removerPagamentoFornecedor = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/financeiro/fornecedores/pagar?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao excluir pagamento');
			}
			setPagamentosFornecedores(
				pagamentosFornecedores.filter((p) => p.id !== id),
			);
			await recarregarFinanceiro(); // Recarrega bancos para atualizar saldos
			toast.success('Pagamento excluído com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao excluir pagamento';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// ==================== FUNÇÕES DE PREÇOS POR QUANTIDADE ====================

	const buscarPrecosQuantidade = async (
		produtoId: string,
	): Promise<PrecoPorQuantidade[]> => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/produto/precos-quantidade?produtoId=${produtoId}`,
			);
			if (!response.ok) {
				throw new Error('Erro ao buscar preços por quantidade');
			}
			const data = await response.json();
			return data;
		} catch (err) {
			console.error('Erro ao buscar preços por quantidade:', err);
			return [];
		}
	};

	const adicionarPrecoQuantidade = async (
		precoData: Omit<PrecoPorQuantidade, 'id' | 'createdAt' | 'updatedAt'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/produto/precos-quantidade`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(precoData),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao criar preço por quantidade');
			}

			// Atualizar o produto no estado local
			const novoPreco = await response.json();
			setProdutos((prev) =>
				prev.map((produto) => {
					if (produto.id === precoData.produtoId) {
						return {
							...produto,
							precosQuantidade: [
								...(produto.precosQuantidade || []),
								novoPreco,
							],
						};
					}
					return produto;
				}),
			);

			toast.success('Preço por quantidade criado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro ao criar preço por quantidade';
			setError(message);
			toast.error(message);
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	const atualizarPrecoQuantidade = async (
		id: string,
		precoData: Partial<
			Omit<PrecoPorQuantidade, 'id' | 'produtoId' | 'createdAt' | 'updatedAt'>
		>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/produto/precos-quantidade`,
				{
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ id, ...precoData }),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(
					error.error || 'Erro ao atualizar preço por quantidade',
				);
			}

			const precoAtualizado = await response.json();

			// Atualizar o produto no estado local
			setProdutos((prev) =>
				prev.map((produto) => {
					if (produto.precosQuantidade?.some((p) => p.id === id)) {
						return {
							...produto,
							precosQuantidade: produto.precosQuantidade.map((p) =>
								p.id === id ? precoAtualizado : p,
							),
						};
					}
					return produto;
				}),
			);

			toast.success('Preço por quantidade atualizado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro ao atualizar preço por quantidade';
			setError(message);
			toast.error(message);
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	const removerPrecoQuantidade = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/produto/precos-quantidade?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao remover preço por quantidade');
			}

			// Atualizar o produto no estado local
			setProdutos((prev) =>
				prev.map((produto) => {
					if (produto.precosQuantidade?.some((p) => p.id === id)) {
						return {
							...produto,
							precosQuantidade: produto.precosQuantidade.filter(
								(p) => p.id !== id,
							),
						};
					}
					return produto;
				}),
			);

			toast.success('Preço por quantidade removido com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro ao remover preço por quantidade';
			setError(message);
			toast.error(message);
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	// ==================== FUNÇÕES DE CONTROLE DE ESTOQUE POR LOJA ====================

	// Função para calcular alertas de estoque
	const calcularAlertasEstoque = useCallback(
		(estoques: EstoqueLoja[], lojasData: Loja[]) => {
			const alertas: AlertaEstoqueLoja[] = [];
			estoques.forEach((estoque) => {
				const loja = lojasData.find((l) => l.id === estoque.lojaId);
				if (!loja) return;

				const nivelAlerta =
					estoque.quantidadeMin || loja.nivelAlertaBaixo || 10;

				if (estoque.quantidade <= 0) {
					alertas.push({
						lojaId: estoque.lojaId,
						lojaNome: loja.nome,
						produtoNome: estoque.produtoNome,
						quantidade: estoque.quantidade,
						quantidadeMin: nivelAlerta,
						nivel: 'critico',
					});
				} else if (estoque.quantidade <= nivelAlerta / 2) {
					alertas.push({
						lojaId: estoque.lojaId,
						lojaNome: loja.nome,
						produtoNome: estoque.produtoNome,
						quantidade: estoque.quantidade,
						quantidadeMin: nivelAlerta,
						nivel: 'baixo',
					});
				} else if (estoque.quantidade <= nivelAlerta) {
					alertas.push({
						lojaId: estoque.lojaId,
						lojaNome: loja.nome,
						produtoNome: estoque.produtoNome,
						quantidade: estoque.quantidade,
						quantidadeMin: nivelAlerta,
						nivel: 'alerta',
					});
				}
			});
			return alertas;
		},
		[],
	);

	// Calcular alertas sempre que estoques ou lojas mudarem (incluindo dados iniciais do SSR)
	useEffect(() => {
		if (estoquesLoja.length > 0 && lojas.length > 0) {
			const alertas = calcularAlertasEstoque(estoquesLoja, lojas);
			setAlertasEstoqueLoja(alertas);
		}
	}, [estoquesLoja, lojas, calcularAlertasEstoque]);

	// Recarregar dados de estoque por loja
	const recarregarEstoqueLoja = useCallback(async () => {
		try {
			const [resLojas, resEstoques, resArquivos, resMovimentacoes] =
				await Promise.all([
					fetch(`${API_BASE_URL}/estoque-loja/lojas`),
					fetch(`${API_BASE_URL}/estoque-loja/estoques`),
					fetch(`${API_BASE_URL}/estoque-loja/arquivos`),
					fetch(`${API_BASE_URL}/estoque-loja/movimentacoes`),
				]);

			let lojasData: Loja[] = [];
			if (resLojas.ok) {
				lojasData = await resLojas.json();
				setLojas(lojasData);
			}
			if (resEstoques.ok) {
				const data = await resEstoques.json();
				setEstoquesLoja(data);
				// Recalcular alertas com as lojas recém-carregadas
				const alertas = calcularAlertasEstoque(data, lojasData);
				setAlertasEstoqueLoja(alertas);
			}
			if (resArquivos.ok) {
				const data = await resArquivos.json();
				setArquivosEstoqueLoja(data);
			}
			if (resMovimentacoes.ok) {
				const data = await resMovimentacoes.json();
				setMovimentacoesEstoqueLoja(data);
			}
		} catch (err) {
			console.error('Erro ao recarregar dados de estoque por loja:', err);
		}
	}, [calcularAlertasEstoque]);

	// Adicionar nova loja
	const adicionarLoja = async (
		lojaData: Omit<Loja, 'id' | 'createdAt' | 'updatedAt'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/estoque-loja/lojas`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(lojaData),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao criar loja');
			}
			const novaLoja = await response.json();
			setLojas((prev) => [...prev, novaLoja]);
			toast.success('Loja criada com sucesso!');
		} catch (err: unknown) {
			const message = err instanceof Error ? err.message : 'Erro ao criar loja';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Atualizar loja
	const atualizarLoja = async (id: string, lojaData: Partial<Loja>) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/estoque-loja/lojas`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, ...lojaData }),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao atualizar loja');
			}
			const lojaAtualizada = await response.json();
			setLojas((prev) => prev.map((l) => (l.id === id ? lojaAtualizada : l)));
			toast.success('Loja atualizada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar loja';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Remover loja
	const removerLoja = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/estoque-loja/lojas?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao remover loja');
			}
			setLojas((prev) => prev.filter((l) => l.id !== id));
			setEstoquesLoja((prev) => prev.filter((e) => e.lojaId !== id));
			setArquivosEstoqueLoja((prev) => prev.filter((a) => a.lojaId !== id));
			toast.success('Loja removida com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao remover loja';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Adicionar estoque de produto em loja
	const adicionarEstoqueLoja = async (
		estoqueData: Omit<EstoqueLoja, 'id' | 'createdAt' | 'updatedAt'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/estoque-loja/estoques`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(estoqueData),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao adicionar produto ao estoque');
			}
			const novoEstoque = await response.json();
			setEstoquesLoja((prev) => {
				const novosEstoques = [...prev, novoEstoque];
				const alertas = calcularAlertasEstoque(novosEstoques, lojas);
				setAlertasEstoqueLoja(alertas);
				return novosEstoques;
			});
			toast.success('Produto adicionado ao estoque com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro ao adicionar produto ao estoque';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Atualizar estoque de produto em loja
	const atualizarEstoqueLoja = async (
		id: string,
		estoqueData: Partial<EstoqueLoja>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/estoque-loja/estoques`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, ...estoqueData }),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao atualizar estoque');
			}
			const estoqueAtualizado = await response.json();
			setEstoquesLoja((prev) => {
				const novosEstoques = prev.map((e) =>
					e.id === id ? estoqueAtualizado : e,
				);
				const alertas = calcularAlertasEstoque(novosEstoques, lojas);
				setAlertasEstoqueLoja(alertas);
				return novosEstoques;
			});
			toast.success('Estoque atualizado com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao atualizar estoque';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Remover produto do estoque de loja
	const removerEstoqueLoja = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/estoque-loja/estoques?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao remover produto do estoque');
			}
			setEstoquesLoja((prev) => {
				const novosEstoques = prev.filter((e) => e.id !== id);
				const alertas = calcularAlertasEstoque(novosEstoques, lojas);
				setAlertasEstoqueLoja(alertas);
				return novosEstoques;
			});
			toast.success('Produto removido do estoque com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error
					? err.message
					: 'Erro ao remover produto do estoque';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Registrar movimentação de estoque
	const registrarMovimentacaoEstoqueLoja = async (
		movimentacaoData: Omit<
			MovimentacaoEstoqueLoja,
			'id' | 'createdAt' | 'quantidadeAntes' | 'quantidadeDepois'
		>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/estoque-loja/movimentacoes`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(movimentacaoData),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao registrar movimentação');
			}
			const { movimentacao, estoqueAtualizado } = await response.json();
			setMovimentacoesEstoqueLoja((prev) => [movimentacao, ...prev]);
			if (estoqueAtualizado) {
				setEstoquesLoja((prev) => {
					const novosEstoques = prev.map((e) =>
						e.lojaId === estoqueAtualizado.lojaId &&
						e.produtoId === estoqueAtualizado.produtoId
							? estoqueAtualizado
							: e,
					);
					const alertas = calcularAlertasEstoque(novosEstoques, lojas);
					setAlertasEstoqueLoja(alertas);
					return novosEstoques;
				});
			}
			toast.success('Movimentação registrada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao registrar movimentação';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Upload de arquivo de estoque
	const uploadArquivoEstoqueLoja = async (
		arquivoData: Omit<ArquivoEstoqueLoja, 'id' | 'createdAt'>,
	) => {
		setIsLoading(true);
		try {
			const response = await fetch(`${API_BASE_URL}/estoque-loja/arquivos`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(arquivoData),
			});
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao salvar arquivo');
			}
			const novoArquivo = await response.json();
			setArquivosEstoqueLoja((prev) => [novoArquivo, ...prev]);
			toast.success('Arquivo salvo com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao salvar arquivo';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Remover arquivo de estoque
	const removerArquivoEstoqueLoja = async (id: string) => {
		setIsLoading(true);
		try {
			const response = await fetch(
				`${API_BASE_URL}/estoque-loja/arquivos?id=${id}`,
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao remover arquivo');
			}
			setArquivosEstoqueLoja((prev) => prev.filter((a) => a.id !== id));
			toast.success('Arquivo removido com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao remover arquivo';
			setError(message);
			toast.error(message);
		} finally {
			setIsLoading(false);
		}
	};

	// Dar baixa no estoque por loja ao criar pedido (consolidado por produto pai)
	const darBaixaEstoqueLojaPorPedido = async (
		lojaId: string,
		pedidoId: string,
		produtos: Array<{
			produtoNome: string;
			quantidade: number;
			produtoId?: string;
		}>,
	) => {
		try {
			const response = await fetch(
				`${API_BASE_URL}/estoque-loja/baixa-pedido`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ lojaId, pedidoId, produtos }),
				},
			);
			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Erro ao dar baixa no estoque');
			}
			const { estoquesAtualizados, movimentacoes } = await response.json();

			// Atualizar estoques
			setEstoquesLoja((prev) => {
				let novosEstoques = [...prev];
				for (const estoqueAtualizado of estoquesAtualizados) {
					novosEstoques = novosEstoques.map((e) =>
						e.id === estoqueAtualizado.id ? estoqueAtualizado : e,
					);
				}
				const alertas = calcularAlertasEstoque(novosEstoques, lojas);
				setAlertasEstoqueLoja(alertas);
				return novosEstoques;
			});

			// Adicionar movimentações
			setMovimentacoesEstoqueLoja((prev) => [...movimentacoes, ...prev]);

			toast.success('Baixa no estoque realizada com sucesso!');
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Erro ao dar baixa no estoque';
			setError(message);
			toast.error(message);
			throw err;
		}
	};

	// Memoizar o valor do contexto para evitar re-renderizações desnecessárias
	const contextValue = useMemo(
		() => ({
			produtos,
			pedidos,
			carrinhosAbandonados,
			perdas,
			custos,
			usuarios,
			permissoesUsuario,
			passwordActionAtiva,
			transacoes,
			contasBancarias,
			pagamentosAgendados,
			pagamentosFornecedores,
			// Estados para controle de estoque por loja
			lojas,
			estoquesLoja,
			arquivosEstoqueLoja,
			movimentacoesEstoqueLoja,
			alertasEstoqueLoja,
			isLoading,
			error,
			isSocketConnected: isConnected,
			adicionarProduto,
			removerProduto,
			removerPedido,
			atualizarQuantidadeVariacao,
			adicionarVariacao,
			removerVariacao,
			criarPedido,
			atualizarPedido,
			atualizarStatusPedido,
			darBaixaPedido,
			adicionarPerda,
			removerPerda,
			atualizarPerda,
			adicionarCusto,
			removerCusto,
			atualizarCusto,
			marcarCustoPago,
			refreshData,
			recarregarPedidos,
			recarregarProdutos,
			// 🚀 Funções otimizadas para atualização direta do estado
			adicionarPedidoNoEstado,
			atualizarPedidoNoEstado,
			removerPedidoDoEstado,
			adicionarVariacaoNoEstado,
			atualizarVariacaoNoEstado,
			atualizarProdutoNoEstado,
			removerVariacaoDoEstado,
			atualizarStatusPagamento,
			usuarioLogadoNome,
			criarUsuario,
			removerUsuario,
			atualizarUsuario,
			getPermissoesUsuario,
			recarregarFinanceiro,
			adicionarTransacao,
			atualizarTransacao,
			removerTransacao,
			adicionarContaBancaria,
			atualizarContaBancaria,
			removerContaBancaria,
			adicionarPagamentoAgendado,
			atualizarPagamentoAgendado,
			removerPagamentoAgendado,
			adicionarPagamentoFornecedor,
			removerPagamentoFornecedor,
			buscarPrecosQuantidade,
			adicionarPrecoQuantidade,
			atualizarPrecoQuantidade,
			removerPrecoQuantidade,
			// Funções de controle de estoque por loja
			recarregarEstoqueLoja,
			adicionarLoja,
			atualizarLoja,
			removerLoja,
			adicionarEstoqueLoja,
			atualizarEstoqueLoja,
			removerEstoqueLoja,
			registrarMovimentacaoEstoqueLoja,
			uploadArquivoEstoqueLoja,
			removerArquivoEstoqueLoja,
			darBaixaEstoqueLojaPorPedido,
			company,
			canAccessByPlan,
			getTooltipForLockedModule,
			isOnlyProfissao,
		}),
		[
			produtos,
			pedidos,
			carrinhosAbandonados,
			perdas,
			custos,
			usuarios,
			permissoesUsuario,
			passwordActionAtiva,
			transacoes,
			contasBancarias,
			pagamentosAgendados,
			pagamentosFornecedores,
			lojas,
			estoquesLoja,
			arquivosEstoqueLoja,
			movimentacoesEstoqueLoja,
			alertasEstoqueLoja,
			isLoading,
			error,
			isConnected,
			usuarioLogadoNome,
			adicionarProduto,
			removerProduto,
			removerPedido,
			atualizarQuantidadeVariacao,
			adicionarVariacao,
			removerVariacao,
			criarPedido,
			atualizarPedido,
			atualizarStatusPedido,
			darBaixaPedido,
			adicionarPerda,
			removerPerda,
			atualizarPerda,
			adicionarCusto,
			removerCusto,
			atualizarCusto,
			marcarCustoPago,
			refreshData,
			recarregarPedidos,
			recarregarProdutos,
			adicionarPedidoNoEstado,
			atualizarPedidoNoEstado,
			removerPedidoDoEstado,
			adicionarVariacaoNoEstado,
			atualizarVariacaoNoEstado,
			atualizarProdutoNoEstado,
			removerVariacaoDoEstado,
			atualizarStatusPagamento,
			criarUsuario,
			removerUsuario,
			atualizarUsuario,
			getPermissoesUsuario,
			recarregarFinanceiro,
			adicionarTransacao,
			atualizarTransacao,
			removerTransacao,
			adicionarContaBancaria,
			atualizarContaBancaria,
			removerContaBancaria,
			adicionarPagamentoAgendado,
			atualizarPagamentoAgendado,
			removerPagamentoAgendado,
			adicionarPagamentoFornecedor,
			removerPagamentoFornecedor,
			buscarPrecosQuantidade,
			adicionarPrecoQuantidade,
			atualizarPrecoQuantidade,
			removerPrecoQuantidade,
			recarregarEstoqueLoja,
			adicionarLoja,
			atualizarLoja,
			removerLoja,
			adicionarEstoqueLoja,
			atualizarEstoqueLoja,
			removerEstoqueLoja,
			registrarMovimentacaoEstoqueLoja,
			uploadArquivoEstoqueLoja,
			removerArquivoEstoqueLoja,
			darBaixaEstoqueLojaPorPedido,
			company,
			canAccessByPlan,
			getTooltipForLockedModule,
			isOnlyProfissao,
		],
	);

	return (
		<EstoqueContext.Provider value={contextValue}>
			{children}
		</EstoqueContext.Provider>
	);
}

export function useEstoque() {
	const context = useContext(EstoqueContext);
	if (context === undefined) {
		throw new Error('useEstoque must be used within an EstoqueProvider');
	}
	return context;
}
