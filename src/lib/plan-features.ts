/**
 * Mapeamento de módulos do sidebar para plano necessário e textos "conheça o módulo".
 * Hierarquia: PRATA (base) < OURO < PLATINA.
 */

export type PlanType = 'PRATA' | 'OURO' | 'PLATINA';

const PLAN_ORDER: Record<PlanType, number> = {
	PRATA: 1,
	OURO: 2,
	PLATINA: 3,
};

export function planLevel(plan: PlanType): number {
	return PLAN_ORDER[plan] ?? 0;
}

export function hasPlanOrAbove(
	current: PlanType | null | undefined,
	required: PlanType,
): boolean {
	if (!current) return false;
	const normalized = (current as string).toUpperCase() as PlanType;
	return planLevel(normalized) >= planLevel(required);
}

export interface ModulePlanInfo {
	component: string;
	requiredPlan: PlanType;
	description: string;
	planLabel: string;
}

export const PLAN_LABELS: Record<PlanType, string> = {
	PRATA: 'Prata',
	OURO: 'Ouro',
	PLATINA: 'Platina',
};

/** Preços mensais por plano (exibição e marketing). */
export const PLAN_PRICING: Record<PlanType, number> = {
	PRATA: 260,
	OURO: 499,
	PLATINA: 899,
};

/** Descrição curta por plano (cards de comparação). */
export const PLAN_TAGLINES: Record<PlanType, string> = {
	PRATA: 'O essencial para sua empresa',
	OURO: 'Gestão completa para crescer',
	PLATINA: 'Tudo + IA WhatsApp 24/7',
};

/** Benefícios por plano para cards de marketing. */
export const PLAN_BENEFITS: Record<PlanType, string[]> = {
	PRATA: [
		'Vetorizações ilimitadas',
		'Sistema completo de gestão empresarial',
		'Focado no ramo de personalização',
		'Módulos de organização, vendas, produção e acompanhamento',
	],
	OURO: [
		'Tudo do plano Prata',
		'IA de Prévias Instantâneas (prévias na hora das vendas)',
		'IA para criação automática de imagens e vetores',
		'Ideal para agilizar atendimento e aumentar conversão',
	],
	PLATINA: [
		'Tudo dos planos anteriores',
		'Omni IA de Atendimento 24/7, personalizada para sua empresa',
		'Conversão automática de leads',
		'Comunicação integrada entre IA de prévias, vendas e sistema',
		'Atendimento inteligente focado em eficiência e resultados',
	],
};

/** Títulos legíveis dos módulos para exibição na página de plano. */
export const MODULE_TITLES: Record<string, string> = {
	guia: 'Guia do Sistema',
	dashboard: 'Dashboard',
	estoque: 'Gestão de Estoque',
	'estoque-loja': 'Estoque por Loja',
	vendas: 'Vendas e Pedidos',
	perdas: 'Gestão de Perdas',
	custos: 'Gestão de Custos',
	financeiro: 'Financeiro',
	relatorios: 'Relatórios',
	rh: 'Controle do Sistema',
	gerenciamento: 'Gerenciamento do Sistema',
	'personalizacao-loja': 'Personalizar Loja',
	'editor-canva': 'Editor Canva',
	arquivos: 'Drive Imagens',
	'ia-completa': 'IA Completa',
	'ia-previsoes': 'IA Prévias',
	omni: 'Omni Chat',
	'controle-plano': 'Controle do Plano',
	'nfes-emitidas': 'NFes Emitidas',
	'profissao-laser': 'Profissão Laser',
	ecommerce: 'E-commerce',
};

export interface ModuleDetail {
	longDescription: string;
	features: string[];
}

/** Detalhes completos por módulo para o painel "Ver módulo" (descrição longa + funcionalidades). */
export const MODULE_DETAILS: Record<string, ModuleDetail> = {
	dashboard: {
		longDescription:
			'O Dashboard é o centro de controle do seu negócio. Visualize em tempo real os principais indicadores: pedidos do dia, faturamento, produtos mais vendidos e alertas de estoque. Tudo em uma única tela para você tomar decisões rápidas e acompanhar a saúde da sua operação.',
		features: [
			'Visão geral de pedidos e faturamento em tempo real',
			'Gráficos de vendas e tendências',
			'Alertas de estoque baixo e pendências',
			'Acesso rápido aos módulos principais',
			'Métricas customizáveis por período',
		],
	},
	estoque: {
		longDescription:
			'Controle completo do seu estoque de produtos: cadastro de itens, variantes (cores, tamanhos), quantidades e custos. Faça entradas e saídas, acompanhe níveis mínimos e evite rupturas. Ideal para empresas de personalização que trabalham com múltiplos SKUs.',
		features: [
			'Cadastro de produtos com variantes (cor, quantidade)',
			'Controle de quantidade e nível mínimo de alerta',
			'Histórico de movimentações',
			'Custo por item e por variante',
			'Integração com pedidos e baixa automática',
			'Upload de imagens por produto',
		],
	},
	'estoque-loja': {
		longDescription:
			'Gerencie o estoque separado por loja ou ponto de venda. Cada unidade mantém seu próprio saldo, com movimentações, arquivos e alertas independentes. Perfeito para quem tem mais de um endereço ou departamento.',
		features: [
			'Estoque individual por loja',
			'Movimentações (entrada, saída, ajuste) por loja',
			'Alertas de nível baixo por unidade',
			'Arquivos e relatórios por loja',
			'Transferência e visão consolidada',
		],
	},
	vendas: {
		longDescription:
			'Módulo completo de vendas e pedidos: do orçamento ao fechamento. Registre pedidos, acompanhe status, gerencie clientes e prazos. Inclui gestão de prévias, etiquetas e integração com produção para empresas de personalização.',
		features: [
			'Cadastro e listagem de pedidos com filtros',
			'Informações do cliente (nome, endereço, contato, empresa)',
			'Itens do pedido com quantidades e preços',
			'Status: pendente, processando, concluído, cancelado',
			'Prévias e logos por pedido',
			'Etiquetas e impressão',
			'Bipagem por código de barras',
			'Relatório de vendas por período',
		],
	},
	perdas: {
		longDescription:
			'Registre e acompanhe perdas de produtos (quebras, vencimentos, avarias). Controle responsável, motivo, valor e imagens para análise e redução de desperdícios.',
		features: [
			'Registro de perdas com motivo e responsável',
			'Cálculo de valor total da perda',
			'Anexo de imagens',
			'Histórico e relatórios por período',
			'Categorização (danificado, perdido, vencido, etc.)',
		],
	},
	custos: {
		longDescription:
			'Centralize todos os custos da empresa: operacionais, administrativos, marketing e fornecedores. Acompanhe vencimentos, status de pagamento e centros de custo para ter clareza financeira.',
		features: [
			'Cadastro de custos por categoria e subcategoria',
			'Data de vencimento e pagamento',
			'Status: pendente, pago, vencido',
			'Fornecedor e observações',
			'Custos recorrentes e centro de custo',
			'Filtros e relatórios',
		],
	},
	financeiro: {
		longDescription:
			'Gestão financeira completa: contas bancárias, transações, agenda de pagamentos e pagamentos a fornecedores. Acompanhe saldos, fluxo de caixa e mantenha as contas em dia.',
		features: [
			'Múltiplas contas bancárias com saldo',
			'Lançamento de entradas e saídas',
			'Agenda de pagamentos com vencimento',
			'Pagamentos a fornecedores com comprovante',
			'Categorização e métodos de pagamento',
			'Relatórios e visão consolidada',
		],
	},
	relatorios: {
		longDescription:
			'Relatórios e análises para entender o desempenho do negócio. Exporte dados de vendas, estoque e financeiro em PDF ou planilha para apresentações e planejamento.',
		features: [
			'Relatório de vendas por período',
			'Relatório financeiro e fluxo de caixa',
			'Exportação em PDF',
			'Filtros por data e categoria',
			'Métricas e indicadores resumidos',
		],
	},
	rh: {
		longDescription:
			'Controle de usuários e acessos ao sistema: cadastre colaboradores, defina cargos e permissões por módulo (visualizar, editar, administrar). Restrinja horários de acesso e bloqueie usuários quando necessário.',
		features: [
			'Cadastro de usuários com cargo e email',
			'Permissões por módulo (dashboard, estoque, vendas, etc.)',
			'Janela de acesso (horário início/fim)',
			'Bloqueio temporário e forçar logout',
			'Notificações por email configuráveis',
		],
	},
	gerenciamento: {
		longDescription:
			'Configurações gerais do sistema e gerenciamento de usuários em um só lugar. Ajustes de segurança, perfis e integrações essenciais para a operação.',
		features: [
			'Configurações centrais do sistema',
			'Gestão de usuários e permissões',
			'Integração e preferências',
			'Backup e manutenção',
		],
	},
	'personalizacao-loja': {
		longDescription:
			'Sua loja virtual completa funcionando em conjunto com o sistema, 100% integrada. Vendas, geração de prévia e pedidos fluem em um só lugar: o cliente navega na loja, personaliza o produto com prévia em tempo real e o pedido vai direto para o seu sistema. A loja é 100% personalizável (cores, logo, banners, textos) e totalmente conectada ao estoque, vendas e produção.',
		features: [
			'Loja completa integrada ao sistema (vendas, prévias e pedidos)',
			'Geração de prévia em tempo real na loja para o cliente',
			'Pedidos da loja entram direto no sistema de vendas',
			'Personalização total: cores, logo, banners e textos',
			'Conectada ao estoque, produção e fluxo de pedidos',
			'Redes sociais, contato e SEO configuráveis',
		],
	},
	'editor-canva': {
		longDescription:
			'Editor de imagens integrado para criar e editar artes, etiquetas e prévias. Ferramentas de texto, formas e upload para preparar arquivos para gravação ou impressão.',
		features: [
			'Edição de imagens no navegador',
			'Inserção de texto e formas',
			'Upload e posicionamento de logos',
			'Exportação em alta qualidade',
			'Integração com pedidos e prévias',
		],
	},
	arquivos: {
		longDescription:
			'Drive central de imagens e arquivos: organize logos, artes e documentos por pasta. Acesso rápido nos pedidos e no editor, sem depender de links externos.',
		features: [
			'Upload e organização em pastas',
			'Suporte a imagens e documentos',
			'Busca e filtros',
			'Uso em pedidos e prévias',
			'Compatível com vetores e PNG',
		],
	},
	'ia-completa': {
		longDescription:
			'Assistente com IA para chat, geração de imagens e análise. Crie prévias na hora, gere vetores e obtenha sugestões inteligentes. Ideal para agilizar atendimento e aumentar conversão com impacto visual imediato.',
		features: [
			'Chat com IA especializada em personalização',
			'Geração automática de imagens e vetores',
			'Análise de arte e sugestões de melhoria',
			'Integração com fluxo de vendas',
			'Histórico de conversas e gerações',
		],
	},
	'ia-previsoes': {
		longDescription:
			'IA de Prévias Instantâneas: o cliente vê como ficará o produto personalizado na hora da venda. Gera prévias realistas a partir do logo ou texto, aumentando confiança e fechamento.',
		features: [
			'Prévias fotorealísticas na hora do pedido',
			'Upload de logo ou texto personalizado',
			'Ajustes de tamanho e posição',
			'Múltiplos produtos e ângulos',
			'Exportação para aprovação do cliente',
			'Redução de retrabalho e devoluções',
		],
	},
	omni: {
		longDescription:
			'Omni IA de Atendimento 24/7 via WhatsApp. Atendimento automático e inteligente, conversão de leads e comunicação integrada entre prévias, vendas e sistema. A IA responde dúvidas, qualifica leads e encaminha para o time quando necessário.',
		features: [
			'Atendimento por WhatsApp 24 horas',
			'IA personalizada para sua empresa',
			'Conversão automática de leads',
			'Memória de conversa e contexto',
			'Integração com prévias e pedidos',
			'Cadastro e cobrança automáticos',
			'Painel de conversas e métricas',
		],
	},
	'controle-plano': {
		longDescription:
			'Visualize seu plano atual, os módulos disponíveis e compare opções de upgrade.',
		features: [
			'Resumo do plano',
			'Lista de módulos por categoria',
			'Compare os planos e preços',
		],
	},
	'nfes-emitidas': {
		longDescription:
			'Histórico completo de notas fiscais eletrônicas emitidas. Visualize número, série, tipo (saída/entrada), data e chave de acesso. Acesso restrito a administradores.',
		features: [
			'Listagem de todas as NFes emitidas',
			'Filtro por tipo (saída/entrada)',
			'Chave de acesso e link para XML',
			'Referência ao pedido quando aplicável',
			'Cadastro fiscal integrado quando necessário',
		],
	},
	'profissao-laser': {
		longDescription:
			'Plataforma completa de cursos e educação digital Profissão Laser. Gerencie produtos, cursos, alunos, vendas e relatórios. Ofereça videoaulas, quizzes, materiais e comunidade integrada.',
		features: [
			'Gestão de produtos e cursos digitais',
			'Player de aulas com vídeo, quiz e materiais',
			'Gestão de vendas e relatórios analíticos',
			'Comunidade integrada para alunos',
			'Sistema de classes e tiers (Prata, Ouro, Platina)',
			'Vetorização de imagens',
		],
	},
	ecommerce: {
		longDescription:
			'Integração completa com marketplaces como Mercado Livre. Conecte suas lojas, sincronize estoque automaticamente, importe pedidos e gerencie tudo em um só lugar. Quando uma venda é feita no marketplace, o estoque local é descontado automaticamente.',
		features: [
			'Conexão com Mercado Livre via OAuth',
			'Sincronização automática de estoque bidirecional',
			'Importação automática de pedidos do marketplace',
			'Vinculação de produtos locais com anúncios do ML',
			'Recebimento de webhooks em tempo real',
			'Logs de auditoria de todas as sincronizações',
			'Configuração completa via interface',
			'Suporte a múltiplas lojas e marketplaces',
		],
	},
};

/**
 * Lista de todos os componentes do menu e o plano mínimo necessário.
 * PRATA: gestão base (dashboard, estoque, vendas, financeiro, etc.)
 * OURO: + IA Prévias, IA Completa (prévias instantâneas, criação de imagens/vetores)
 * PLATINA: + Omni Chat, Gerenciamento de IA (atendimento 24/7, conversão de leads)
 */
export const MODULE_PLAN_MAP: ModulePlanInfo[] = [
	{
		component: 'dashboard',
		requiredPlan: 'PRATA',
		description: 'Visão geral do sistema',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'estoque',
		requiredPlan: 'PRATA',
		description: 'Controle de produtos',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'estoque-loja',
		requiredPlan: 'PRATA',
		description: 'Controle por loja',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'vendas',
		requiredPlan: 'PRATA',
		description: 'Gestão comercial',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'perdas',
		requiredPlan: 'PRATA',
		description: 'Controle de perdas',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'custos',
		requiredPlan: 'PRATA',
		description: 'Análise de custos',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'financeiro',
		requiredPlan: 'PRATA',
		description: 'Gestão financeira',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'relatorios',
		requiredPlan: 'PRATA',
		description: 'Relatórios e análises',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'rh',
		requiredPlan: 'PRATA',
		description: 'Usuários e acessos',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'gerenciamento',
		requiredPlan: 'PRATA',
		description: 'Configurações e usuários',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'nfes-emitidas',
		requiredPlan: 'PRATA',
		description: 'Histórico de notas fiscais emitidas',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'personalizacao-loja',
		requiredPlan: 'PLATINA',
		description:
			'Loja completa 100% integrada ao sistema: vendas, geração de prévia e pedidos. Totalmente personalizável e conectada. Plano Platina.',
		planLabel: PLAN_LABELS.PLATINA,
	},
	{
		component: 'editor-canva',
		requiredPlan: 'PLATINA',
		description:
			'Editor de imagens integrado. Plano Platina + Profissão Laser.',
		planLabel: PLAN_LABELS.PLATINA,
	},
	{
		component: 'arquivos',
		requiredPlan: 'PRATA',
		description: 'Gerenciador de arquivos',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'ia-completa',
		requiredPlan: 'OURO',
		description:
			'Chat, geração e análise com IA. IA de prévias instantâneas e criação automática de imagens e vetores.',
		planLabel: PLAN_LABELS.OURO,
	},
	{
		component: 'ia-previsoes',
		requiredPlan: 'OURO',
		description:
			'IA de Prévias Instantâneas na hora das vendas. Ideal para agilizar atendimento e conversão.',
		planLabel: PLAN_LABELS.OURO,
	},
	{
		component: 'omni',
		requiredPlan: 'PLATINA',
		description:
			'Omni IA de Atendimento 24/7, conversão automática de leads, comunicação integrada.',
		planLabel: PLAN_LABELS.PLATINA,
	},
	{
		component: 'controle-plano',
		requiredPlan: 'PRATA',
		description: 'Visualize seu plano e módulos disponíveis.',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'profissao-laser',
		requiredPlan: 'PRATA',
		description: 'Plataforma de cursos digitais Profissão Laser.',
		planLabel: PLAN_LABELS.PRATA,
	},
	{
		component: 'ecommerce',
		requiredPlan: 'PRATA',
		description:
			'Integração com marketplaces: Mercado Livre, sincronização de estoque e pedidos.',
		planLabel: PLAN_LABELS.PRATA,
	},
];

/** Módulos permitidos quando company.only_profissao === true */
export const ONLY_PROFISSAO_ALLOWED_MODULES = new Set([
	'profissao-laser',
	'editor-canva',
	'controle-plano',
]);

/** Verifica se o módulo é permitido no modo only_profissao */
export function canAccessOnlyProfissao(component: string): boolean {
	return ONLY_PROFISSAO_ALLOWED_MODULES.has(component);
}

const BY_COMPONENT = new Map(MODULE_PLAN_MAP.map((m) => [m.component, m]));

export function getRequiredPlanFor(
	component: string,
): ModulePlanInfo | undefined {
	return BY_COMPONENT.get(component);
}

export function canAccessByPlan(
	component: string,
	currentPlan: PlanType | null | undefined,
): boolean {
	const info = BY_COMPONENT.get(component);
	if (!info) return true; // módulo não mapeado: liberado
	return hasPlanOrAbove(currentPlan, info.requiredPlan);
}

export function getTooltipForLockedModule(component: string): string {
	const info = BY_COMPONENT.get(component);
	if (!info) return 'Módulo indisponível.';
	return `Conheça o módulo: ${info.description} Disponível no plano ${info.planLabel}.`;
}

/** URL de contato/compra por plano (usa NEXT_PUBLIC_PLAN_CONTACT_URL ou NEXT_PUBLIC_CONTATO_WHATSAPP; {plan} substituído pelo nome do plano). */
export function getPlanContactUrl(plan: PlanType): string {
	const base =
		process.env.NEXT_PUBLIC_PLAN_CONTACT_URL ||
		process.env.NEXT_PUBLIC_CONTATO_WHATSAPP ||
		'';
	if (!base) return '#';
	const label = PLAN_LABELS[plan];
	return base.replace(/{plan}/gi, encodeURIComponent(label));
}
