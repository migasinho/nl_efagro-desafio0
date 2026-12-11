/**
 * Dados de showcase por módulo: ações, próximos passos e tipo de demo.
 * Usado no modal de detalhe de módulos bloqueados.
 */

export type ModuleDemoType = 'preview' | 'walkthrough' | 'video';

export interface ModuleAction {
	label: string;
	description: string;
	iconKey: string;
}

export interface ModuleShowcaseData {
	actions: ModuleAction[];
	nextSteps: string[];
	demoType: ModuleDemoType;
}

const DEFAULT_NEXT_STEPS = [
	'Entre em contato para ativar o módulo no seu plano',
	'Configure as preferências no painel do sistema',
	'Comece a usar no dia a dia da operação',
];

/** Dados de showcase por módulo (ações, próximos passos, tipo de demo). */
export const MODULE_SHOWCASE: Record<string, ModuleShowcaseData> = {
	dashboard: {
		actions: [
			{
				label: 'Ver pedidos do dia',
				description: 'Acompanhe em tempo real',
				iconKey: 'ShoppingCart',
			},
			{
				label: 'Consultar faturamento',
				description: 'Métricas e tendências',
				iconKey: 'TrendingUp',
			},
			{
				label: 'Ver alertas de estoque',
				description: 'Evite rupturas',
				iconKey: 'Package',
			},
			{
				label: 'Acessar módulos',
				description: 'Navegação rápida',
				iconKey: 'Zap',
			},
		],
		nextSteps: [
			'Acesse o dashboard após o login',
			'Personalize os widgets se desejar',
			'Use diariamente para decisões rápidas',
		],
		demoType: 'walkthrough',
	},
	estoque: {
		actions: [
			{
				label: 'Cadastrar produto',
				description: 'Nome, código, variantes',
				iconKey: 'Package',
			},
			{
				label: 'Registrar entrada/saída',
				description: 'Movimentações com histórico',
				iconKey: 'TrendingUp',
			},
			{
				label: 'Definir nível mínimo',
				description: 'Alertas de estoque baixo',
				iconKey: 'Calculator',
			},
			{
				label: 'Ver relatório de movimentações',
				description: 'Auditoria e análise',
				iconKey: 'BarChart3',
			},
		],
		nextSteps: [
			'Cadastre seus produtos e variantes',
			'Defina níveis mínimos de alerta',
			'Integre com pedidos para baixa automática',
		],
		demoType: 'walkthrough',
	},
	'estoque-loja': {
		actions: [
			{
				label: 'Ver estoque por loja',
				description: 'Saldo por unidade',
				iconKey: 'Store',
			},
			{
				label: 'Movimentar entre lojas',
				description: 'Transferências',
				iconKey: 'Package',
			},
			{
				label: 'Alertas por loja',
				description: 'Nível mínimo por unidade',
				iconKey: 'Calculator',
			},
		],
		nextSteps: [
			'Cadastre as lojas ou pontos de venda',
			'Configure o estoque inicial por loja',
			'Use transferências quando necessário',
		],
		demoType: 'walkthrough',
	},
	vendas: {
		actions: [
			{
				label: 'Criar orçamento',
				description: 'Itens e valores',
				iconKey: 'FileText',
			},
			{
				label: 'Converter em pedido',
				description: 'Um clique',
				iconKey: 'ShoppingCart',
			},
			{
				label: 'Acompanhar status',
				description: 'Pendente, processando, concluído',
				iconKey: 'TrendingUp',
			},
			{
				label: 'Gerar prévia e etiquetas',
				description: 'Produção e envio',
				iconKey: 'Package',
			},
		],
		nextSteps: [
			'Cadastre clientes e produtos',
			'Crie orçamentos e converta em pedidos',
			'Use bipagem e etiquetas na produção',
		],
		demoType: 'walkthrough',
	},
	perdas: {
		actions: [
			{
				label: 'Registrar perda',
				description: 'Motivo, responsável, valor',
				iconKey: 'Calculator',
			},
			{
				label: 'Anexar imagens',
				description: 'Comprovação',
				iconKey: 'Upload',
			},
			{
				label: 'Ver relatório por período',
				description: 'Análise de desperdícios',
				iconKey: 'BarChart3',
			},
		],
		nextSteps: [
			'Registre perdas com motivo e valor',
			'Acompanhe relatórios para reduzir desperdícios',
			'Categorize (quebra, vencimento, avaria)',
		],
		demoType: 'walkthrough',
	},
	custos: {
		actions: [
			{
				label: 'Cadastrar custo',
				description: 'Categoria, vencimento, fornecedor',
				iconKey: 'CircleDollarSign',
			},
			{
				label: 'Marcar como pago',
				description: 'Controle de status',
				iconKey: 'Check',
			},
			{
				label: 'Filtrar por período',
				description: 'Relatórios',
				iconKey: 'BarChart3',
			},
		],
		nextSteps: [
			'Cadastre custos operacionais e administrativos',
			'Acompanhe vencimentos e centros de custo',
			'Use relatórios para planejamento',
		],
		demoType: 'walkthrough',
	},
	financeiro: {
		actions: [
			{
				label: 'Ver saldo das contas',
				description: 'Múltiplas contas bancárias',
				iconKey: 'Wallet',
			},
			{
				label: 'Lançar entrada/saída',
				description: 'Transações categorizadas',
				iconKey: 'TrendingUp',
			},
			{
				label: 'Agenda de pagamentos',
				description: 'Vencimentos e fornecedores',
				iconKey: 'Calendar',
			},
		],
		nextSteps: [
			'Cadastre suas contas bancárias',
			'Configure categorias de lançamento',
			'Use a agenda para não perder vencimentos',
		],
		demoType: 'walkthrough',
	},
	relatorios: {
		actions: [
			{
				label: 'Relatório de vendas',
				description: 'Por período',
				iconKey: 'ShoppingCart',
			},
			{
				label: 'Relatório financeiro',
				description: 'Fluxo de caixa',
				iconKey: 'Wallet',
			},
			{
				label: 'Exportar PDF',
				description: 'Apresentações',
				iconKey: 'FileText',
			},
		],
		nextSteps: [
			'Escolha o tipo de relatório',
			'Defina o período e filtros',
			'Exporte em PDF ou planilha',
		],
		demoType: 'walkthrough',
	},
	rh: {
		actions: [
			{
				label: 'Cadastrar usuário',
				description: 'Cargo, email, permissões',
				iconKey: 'Users',
			},
			{
				label: 'Definir permissões por módulo',
				description: 'Visualizar, editar, administrar',
				iconKey: 'Settings',
			},
			{
				label: 'Definir horário de acesso',
				description: 'Janela de uso',
				iconKey: 'Clock',
			},
		],
		nextSteps: [
			'Cadastre colaboradores',
			'Atribua permissões por módulo',
			'Configure janela de acesso se necessário',
		],
		demoType: 'walkthrough',
	},
	gerenciamento: {
		actions: [
			{
				label: 'Configurações gerais',
				description: 'Segurança e preferências',
				iconKey: 'Settings',
			},
			{
				label: 'Gestão de usuários',
				description: 'Integração com RH',
				iconKey: 'Users',
			},
			{
				label: 'Backup e manutenção',
				description: 'Dados e integrações',
				iconKey: 'Shield',
			},
		],
		nextSteps: [
			'Ajuste configurações centrais',
			'Mantenha usuários e permissões alinhados',
			'Revise integrações periodicamente',
		],
		demoType: 'walkthrough',
	},
	'personalizacao-loja': {
		actions: [
			{
				label: 'Personalizar cores e logo',
				description: 'Identidade da loja',
				iconKey: 'Paintbrush',
			},
			{
				label: 'Configurar banners',
				description: 'Promoções e destaques',
				iconKey: 'Image',
			},
			{
				label: 'Conectar vendas e pedidos',
				description: 'Fluxo integrado',
				iconKey: 'ShoppingCart',
			},
		],
		nextSteps: [
			'Personalize tema, logo e textos',
			'Configure banners e SEO',
			'Publique e comece a vender com prévias em tempo real',
		],
		demoType: 'walkthrough',
	},
	'editor-canva': {
		actions: [
			{
				label: 'Criar arte',
				description: 'Texto, formas, logos',
				iconKey: 'PenTool',
			},
			{
				label: 'Exportar em alta qualidade',
				description: 'Para gravação/impressão',
				iconKey: 'Upload',
			},
			{
				label: 'Usar em pedidos e prévias',
				description: 'Integração direta',
				iconKey: 'Package',
			},
		],
		nextSteps: [
			'Abra o editor a partir de um pedido ou arquivo',
			'Crie ou edite a arte',
			'Exporte e use no fluxo de produção',
		],
		demoType: 'walkthrough',
	},
	arquivos: {
		actions: [
			{
				label: 'Upload de arquivos',
				description: 'Imagens e documentos',
				iconKey: 'Upload',
			},
			{
				label: 'Organizar em pastas',
				description: 'Logos e artes',
				iconKey: 'Folder',
			},
			{
				label: 'Usar em pedidos',
				description: 'Acesso rápido',
				iconKey: 'ShoppingCart',
			},
		],
		nextSteps: [
			'Crie pastas e faça upload dos arquivos',
			'Use nos pedidos e no editor',
			'Mantenha organizado para agilizar o dia a dia',
		],
		demoType: 'walkthrough',
	},
	'ia-completa': {
		actions: [
			{
				label: 'Conversar com a IA',
				description: 'Chat especializado em personalização',
				iconKey: 'MessageSquare',
			},
			{
				label: 'Gerar imagens e vetores',
				description: 'Criação automática',
				iconKey: 'Wand2',
			},
			{
				label: 'Análise de arte',
				description: 'Sugestões de melhoria',
				iconKey: 'Sparkles',
			},
		],
		nextSteps: [
			'Ative o módulo no plano Ouro',
			'Use o chat para prévias e vetores',
			'Integre as gerações aos pedidos',
		],
		demoType: 'walkthrough',
	},
	'ia-previsoes': {
		actions: [
			{
				label: 'Gerar prévia na hora da venda',
				description: 'Upload de logo ou texto',
				iconKey: 'Sparkles',
			},
			{
				label: 'Ajustar tamanho e posição',
				description: 'No produto',
				iconKey: 'PenTool',
			},
			{
				label: 'Exportar para aprovação',
				description: 'Cliente aprova antes da produção',
				iconKey: 'Check',
			},
		],
		nextSteps: [
			'Ative no plano Ouro',
			'Use no fluxo de vendas para prévias instantâneas',
			'Reduza retrabalho e devoluções',
		],
		demoType: 'walkthrough',
	},
	omni: {
		actions: [
			{
				label: 'Ver conversas',
				description: 'Painel de atendimento',
				iconKey: 'MessageSquare',
			},
			{
				label: 'Configurar IA',
				description: 'Tom de voz e regras',
				iconKey: 'Bot',
			},
			{
				label: 'Acompanhar métricas',
				description: 'Conversões e desempenho',
				iconKey: 'BarChart3',
			},
		],
		nextSteps: [
			'Ative no plano Platina',
			'Configure personalidade e regras da IA',
			'Conecte WhatsApp e comece o atendimento 24/7',
		],
		demoType: 'walkthrough',
	},
	contratos: {
		actions: [
			{
				label: 'Criar contrato',
				description: 'A partir de template ou do zero',
				iconKey: 'FileText',
			},
			{
				label: 'Gerenciar templates',
				description: 'Reutilize modelos prontos',
				iconKey: 'Copy',
			},
			{
				label: 'Exportar PDF',
				description: 'Para assinatura e envio',
				iconKey: 'Download',
			},
		],
		nextSteps: [
			'Crie templates para seus contratos mais comuns',
			'Gere contratos a partir dos dados de clientes',
			'Exporte e envie para assinatura',
		],
		demoType: 'walkthrough',
	},
	'nfes-emitidas': {
		actions: [
			{
				label: 'Emitir NF-e',
				description: 'Integrada com pedidos',
				iconKey: 'Receipt',
			},
			{
				label: 'Consultar notas',
				description: 'Histórico e status',
				iconKey: 'Search',
			},
			{
				label: 'Configurar fiscal',
				description: 'Certificado e padrões',
				iconKey: 'Settings',
			},
		],
		nextSteps: [
			'Configure o certificado digital e dados da empresa',
			'Defina padrões de CFOP e natureza da operação',
			'Emita notas vinculadas aos pedidos',
		],
		demoType: 'walkthrough',
	},
	'controle-plano': {
		actions: [
			{
				label: 'Ver resumo do plano',
				description: 'Módulos incluídos',
				iconKey: 'CreditCard',
			},
			{
				label: 'Comparar planos',
				description: 'Prata, Ouro, Platina',
				iconKey: 'BarChart3',
			},
			{
				label: 'Solicitar upgrade',
				description: 'Contato para mudança',
				iconKey: 'MessageSquare',
			},
		],
		nextSteps: [
			'Visualize seu plano atual',
			'Compare módulos por plano',
			'Entre em contato para upgrade',
		],
		demoType: 'walkthrough',
	},
};

const SHOWCASE_BY_MODULE = new Map<string, ModuleShowcaseData>(
	Object.entries(MODULE_SHOWCASE),
);

export function getModuleShowcase(
	moduleId: string,
): ModuleShowcaseData | undefined {
	return SHOWCASE_BY_MODULE.get(moduleId);
}

export function getModuleShowcaseOrDefault(
	moduleId: string,
): ModuleShowcaseData {
	const data = SHOWCASE_BY_MODULE.get(moduleId);
	if (data) return data;
	return {
		actions: [],
		nextSteps: DEFAULT_NEXT_STEPS,
		demoType: 'walkthrough',
	};
}
