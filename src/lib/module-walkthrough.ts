/**
 * Passo a passo (walkthrough) por módulo para o modal de detalhe.
 * Cada passo tem título, descrição e um visual (mock UI ou key-points).
 */

export type WalkthroughVisualType =
	| 'mock-chat'
	| 'mock-form'
	| 'mock-list'
	| 'mock-dashboard'
	| 'key-points'
	| 'mock-preview'
	| 'actions-list'
	| 'next-steps-flow';

export interface WalkthroughStepAction {
	label: string;
	description: string;
	iconKey?: string;
}

export interface WalkthroughStep {
	id: string;
	title: string;
	description: string;
	visualType: WalkthroughVisualType;
	visualPayload?: {
		messages?: { from: 'user' | 'ia'; text: string }[];
		fields?: { label: string; value?: string }[];
		items?: { title: string; subtitle?: string }[];
		cards?: { label: string; value: string }[];
		points?: string[];
		title?: string;
		steps?: string[];
		actions?: WalkthroughStepAction[];
	};
}

export const MODULE_WALKTHROUGH_STEPS: Record<string, WalkthroughStep[]> = {
	dashboard: [
		{
			id: 'visao-geral',
			title: 'Visão geral do seu negócio',
			description:
				'O Dashboard é o centro de controle. Em uma única tela você enxerga o que importa: pedidos do dia, faturamento e tendências para tomar decisões rápidas.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Pedidos e faturamento em tempo real',
					'Gráficos de vendas e tendências',
					'Alertas de estoque e pendências',
					'Acesso rápido a todos os módulos',
				],
			},
		},
		{
			id: 'metricas',
			title: 'Métricas em tempo real',
			description:
				'Acompanhe os principais números do dia e do período escolhido.',
			visualType: 'mock-dashboard',
			visualPayload: {
				cards: [
					{ label: 'Pedidos hoje', value: '12' },
					{ label: 'Faturamento', value: 'R$ 4.280' },
					{ label: 'Alertas estoque', value: '3' },
					{ label: 'Pendências', value: '2' },
				],
			},
		},
		{
			id: 'alertas',
			title: 'Alertas e pendências',
			description:
				'Nunca perca um prazo ou uma ruptura. O sistema avisa o que precisa de atenção.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Estoque abaixo do mínimo',
					'Pedidos em atraso',
					'Contas a vencer',
					'Métricas customizáveis por período',
				],
			},
		},
		{
			id: 'acesso-rapido',
			title: 'Acesso rápido',
			description:
				'Do dashboard você pula direto para Estoque, Vendas, Financeiro e Relatórios.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Navegação intuitiva',
					'Tudo em um só lugar',
					'Menos tempo, mais resultado',
				],
			},
		},
	],

	estoque: [
		{
			id: 'cadastro',
			title: 'Cadastro de produtos',
			description:
				'Cadastre itens com nome, código, variantes (cor, tamanho) e quantidade. Tudo organizado para sua operação.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Nome do produto', value: 'Camiseta Personalizada' },
					{ label: 'Código', value: 'CAM-001' },
					{ label: 'Variantes', value: 'P, M, G / Cores' },
					{ label: 'Quantidade', value: '150' },
					{ label: 'Nível mínimo', value: '20' },
				],
			},
		},
		{
			id: 'variantes',
			title: 'Variantes e quantidades',
			description:
				'Controle cada variante separadamente e receba alertas quando o estoque estiver baixo.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Controle por cor e tamanho',
					'Nível mínimo por item',
					'Histórico de movimentações',
					'Custo por item e variante',
					'Integração com pedidos e baixa automática',
				],
			},
		},
		{
			id: 'movimentacoes',
			title: 'Movimentações',
			description:
				'Registre entradas, saídas e ajustes. Tudo fica registrado para auditoria e relatórios.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{ title: 'Entrada #1245', subtitle: '+50 unidades · 28/02' },
					{ title: 'Saída pedido #892', subtitle: '-12 unidades · 28/02' },
					{ title: 'Ajuste inventário', subtitle: '-2 unidades · 27/02' },
				],
			},
		},
		{
			id: 'alertas-relatorios',
			title: 'Alertas e relatórios',
			description:
				'Evite rupturas e tenha relatórios de movimentação e valor em estoque.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Alerta de estoque baixo',
					'Relatório por período',
					'Upload de imagens por produto',
					'Visão consolidada e por loja',
				],
			},
		},
	],

	vendas: [
		{
			id: 'orcamento-pedido',
			title: 'Do orçamento ao pedido',
			description:
				'Fluxo completo: crie o orçamento, converta em pedido e acompanhe até a entrega.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Orçamento com itens e valores',
					'Conversão em pedido em um clique',
					'Status: pendente, processando, concluído',
					'Prévias e logos por pedido',
				],
			},
		},
		{
			id: 'cliente-itens',
			title: 'Dados do cliente e itens',
			description:
				'Cadastre cliente, endereço, contato e adicione os itens do pedido com quantidades e preços.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Cliente', value: 'João Silva' },
					{ label: 'Contato', value: '(11) 99999-9999' },
					{ label: 'Itens', value: '3 itens · R$ 1.240,00' },
					{ label: 'Status', value: 'Em processamento' },
				],
			},
		},
		{
			id: 'acompanhamento',
			title: 'Status e acompanhamento',
			description:
				'Veja todos os pedidos em lista, filtre por status e data e acompanhe o andamento.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'Pedido #892',
						subtitle: 'João Silva · R$ 1.240 · Processando',
					},
					{
						title: 'Pedido #891',
						subtitle: 'Maria Santos · R$ 890 · Concluído',
					},
					{
						title: 'Pedido #890',
						subtitle: 'Empresa XYZ · R$ 2.100 · Pendente',
					},
				],
			},
		},
		{
			id: 'previas-etiquetas',
			title: 'Prévias e etiquetas',
			description:
				'Gere prévias para o cliente aprovar e imprima etiquetas para produção e envio.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Prévias por pedido',
					'Etiquetas e impressão',
					'Bipagem por código de barras',
					'Relatório de vendas por período',
				],
			},
		},
	],

	'ia-previsoes': [
		{
			id: 'na-hora-venda',
			title: 'Prévias na hora da venda',
			description:
				'O cliente vê como ficará o produto personalizado antes de fechar o pedido. Prévias fotorealísticas a partir do logo ou texto, aumentando confiança e fechamento.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Prévias fotorealísticas na hora do pedido',
					'Upload de logo ou texto personalizado',
					'Múltiplos produtos e ângulos',
					'Redução de retrabalho e devoluções',
				],
			},
		},
		{
			id: 'upload-personalizacao',
			title: 'Upload e personalização',
			description:
				'Envie o logo ou digite o texto. A IA gera a prévia em segundos para o cliente aprovar.',
			visualType: 'mock-preview',
			visualPayload: {
				title: 'Fluxo da prévia',
				steps: [
					'Upload do logo ou digite o texto',
					'Escolha o produto e a posição',
					'IA gera a prévia em segundos',
					'Cliente aprova e pedido é fechado',
				],
			},
		},
		{
			id: 'ajuste-posicao',
			title: 'Ajuste e posição',
			description:
				'Ajuste tamanho e posição da arte no produto. Vários ângulos disponíveis.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Ajustes de tamanho e posição',
					'Múltiplos produtos e ângulos',
					'Exportação para aprovação do cliente',
				],
			},
		},
		{
			id: 'resultado-cta',
			title: 'Menos retrabalho, mais conversão',
			description:
				'Cliente aprova visualmente antes da produção. Menos devoluções e mais vendas fechadas.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Aprovação visual antes da produção',
					'Menos devoluções',
					'Ideal para agilizar atendimento',
					'Disponível no plano Ouro',
				],
			},
		},
	],

	'ia-completa': [
		{
			id: 'chat-geracao',
			title: 'Chat e geração com IA',
			description:
				'Converse com a IA para criar artes, prévias e vetores. Especializada em personalização.',
			visualType: 'mock-chat',
			visualPayload: {
				messages: [
					{
						from: 'user',
						text: 'Gera uma prévia com o texto "Next Layer" para uma caneca',
					},
					{
						from: 'ia',
						text: 'Prévia gerada. Você pode ajustar tamanho e posição. Quer exportar para o pedido?',
					},
				],
			},
		},
		{
			id: 'imagens-vetores',
			title: 'Imagens e vetores',
			description:
				'Geração automática de imagens e vetores. Análise de arte e sugestões de melhoria.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Geração automática de imagens e vetores',
					'Análise de arte e sugestões',
					'Integração com fluxo de vendas',
					'Histórico de conversas e gerações',
				],
			},
		},
		{
			id: 'integracao-vendas',
			title: 'Integração com vendas',
			description:
				'Use as gerações da IA direto nos pedidos e prévias. Tudo conectado.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Prévias na hora das vendas',
					'Criação automática de imagens e vetores',
					'Ideal para agilizar atendimento',
					'Disponível no plano Ouro',
				],
			},
		},
	],

	omni: [
		{
			id: 'atendimento-24-7',
			title: 'Atendimento 24/7 no WhatsApp',
			description:
				'Sua empresa atendendo o cliente a qualquer hora. A IA responde dúvidas, qualifica leads e encaminha quando necessário.',
			visualType: 'mock-chat',
			visualPayload: {
				messages: [
					{
						from: 'user',
						text: 'Oi, quero um orçamento para 50 camisetas personalizadas',
					},
					{
						from: 'ia',
						text: 'Olá! Para o orçamento das 50 camisetas, qual o prazo de entrega desejado? Posso já gerar uma prévia do seu logo no produto.',
					},
				],
			},
		},
		{
			id: 'conversao-leads',
			title: 'Conversão de leads',
			description:
				'A IA qualifica o lead, registra interesse e pode disparar cadastro e cobrança automáticos.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Qualificação automática de leads',
					'Cadastro de clientes pelo chat',
					'Cobrança PIX automática',
					'Conversão sem intervenção manual',
				],
			},
		},
		{
			id: 'memoria-contexto',
			title: 'Memória e contexto',
			description:
				'A IA lembra da conversa e do histórico. Atendimento personalizado e consistente.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Memória de conversa e contexto',
					'Respostas alinhadas à sua marca',
					'Integração com prévias e pedidos',
					'Encaminhamento inteligente para o time',
				],
			},
		},
		{
			id: 'painel-conversas',
			title: 'Painel de conversas',
			description:
				'Acompanhe todas as conversas, métricas e desempenho da IA em um só lugar.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'João Silva',
						subtitle: 'Última: "Perfeito, fechamos!" · 2 min',
					},
					{
						title: 'Maria Santos',
						subtitle: 'Última: "Qual o valor?" · 15 min',
					},
					{ title: 'Empresa XYZ', subtitle: 'Última: IA respondeu · 1 h' },
				],
			},
		},
		{
			id: 'integracao',
			title: 'Integração com vendas e sistema',
			description:
				'A IA conversa com o cliente, gera prévias e alimenta o sistema de vendas. Tudo integrado.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Comunicação integrada entre IA, prévias e vendas',
					'Atendimento inteligente 24 horas',
					'Focado em eficiência e resultados',
					'Disponível no plano Platina',
				],
			},
		},
	],

	'estoque-loja': [
		{
			id: 'por-loja',
			title: 'Estoque por loja',
			description:
				'Cada unidade ou ponto de venda tem seu próprio saldo e movimentações.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Estoque individual por loja',
					'Movimentações por unidade',
					'Alertas de nível baixo por loja',
					'Transferência e visão consolidada',
				],
			},
		},
		{
			id: 'movimentacoes-loja',
			title: 'Movimentações e transferências',
			description:
				'Registre entradas, saídas e transfira itens entre lojas com rastreabilidade completa.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'Transferência #45',
						subtitle: 'Loja Centro → Loja Sul · 30 un',
					},
					{ title: 'Entrada #102', subtitle: 'Loja Centro · +80 unidades' },
					{ title: 'Baixa pedido #310', subtitle: 'Loja Sul · -15 unidades' },
				],
			},
		},
		{
			id: 'alertas-loja',
			title: 'Alertas e visão consolidada',
			description:
				'Receba alertas por loja e veja o estoque total consolidado em uma única tela.',
			visualType: 'mock-dashboard',
			visualPayload: {
				cards: [
					{ label: 'Loja Centro', value: '340 itens' },
					{ label: 'Loja Sul', value: '210 itens' },
					{ label: 'Alertas', value: '2 lojas' },
				],
			},
		},
	],

	perdas: [
		{
			id: 'registro',
			title: 'Registro de perdas',
			description:
				'Registre quebras, vencimentos e avarias com motivo, responsável e valor para análise.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Produto', value: 'Caneca Térmica 450ml' },
					{ label: 'Motivo', value: 'Danificado em transporte' },
					{ label: 'Responsável', value: 'João Silva' },
					{ label: 'Valor', value: 'R$ 45,00' },
					{ label: 'Quantidade', value: '3 unidades' },
				],
			},
		},
		{
			id: 'categorias-perdas',
			title: 'Categorias e análise',
			description:
				'Categorize as perdas para identificar padrões e reduzir desperdícios.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Categorização: danificado, vencido, extravio, avaria',
					'Anexo de imagens como comprovação',
					'Valor total e impacto no estoque',
					'Identificação de padrões recorrentes',
				],
			},
		},
		{
			id: 'relatorios-perdas',
			title: 'Relatórios e redução',
			description:
				'Acompanhe relatórios por período e tome ações para reduzir perdas.',
			visualType: 'mock-dashboard',
			visualPayload: {
				cards: [
					{ label: 'Perdas no mês', value: 'R$ 320' },
					{ label: 'Itens perdidos', value: '12' },
					{ label: 'Principal causa', value: 'Transporte' },
				],
			},
		},
	],

	custos: [
		{
			id: 'central-custos',
			title: 'Central de custos',
			description:
				'Cadastre custos operacionais, administrativos e de fornecedores. Acompanhe vencimentos e centros de custo.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Descrição', value: 'Aluguel galpão' },
					{ label: 'Categoria', value: 'Operacional' },
					{ label: 'Valor', value: 'R$ 3.500,00' },
					{ label: 'Vencimento', value: '10/04/2026' },
					{ label: 'Fornecedor', value: 'Imobiliária XYZ' },
				],
			},
		},
		{
			id: 'acompanhamento-custos',
			title: 'Acompanhamento e status',
			description:
				'Veja todos os custos em lista, filtre por status e acompanhe pagamentos.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'Aluguel galpão',
						subtitle: 'R$ 3.500 · Vence 10/04 · Pendente',
					},
					{
						title: 'Fornecedor insumos',
						subtitle: 'R$ 1.200 · Vence 15/04 · Pago',
					},
					{
						title: 'Energia elétrica',
						subtitle: 'R$ 890 · Vence 20/04 · Pendente',
					},
				],
			},
		},
		{
			id: 'relatorios-custos',
			title: 'Relatórios e planejamento',
			description:
				'Relatórios por categoria, fornecedor e período para planejamento financeiro.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Custos por categoria e subcategoria',
					'Custos recorrentes automáticos',
					'Comparação mês a mês',
					'Exportação para planejamento',
				],
			},
		},
	],

	financeiro: [
		{
			id: 'contas-transacoes',
			title: 'Contas e transações',
			description:
				'Múltiplas contas bancárias, lançamentos de entradas e saídas e agenda de pagamentos.',
			visualType: 'mock-dashboard',
			visualPayload: {
				cards: [
					{ label: 'Saldo total', value: 'R$ 28.450' },
					{ label: 'A receber', value: 'R$ 5.200' },
					{ label: 'A pagar', value: 'R$ 3.100' },
				],
			},
		},
		{
			id: 'relatorios-financeiro',
			title: 'Relatórios e visão consolidada',
			description:
				'Fluxo de caixa, categorização e relatórios para manter as contas em dia.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Agenda de pagamentos com vencimento',
					'Pagamentos a fornecedores',
					'Categorização e métodos de pagamento',
					'Relatórios consolidados',
				],
			},
		},
	],

	relatorios: [
		{
			id: 'relatorios-geral',
			title: 'Tipos de relatórios',
			description:
				'Acesse relatórios de vendas, estoque, financeiro e perdas em um só lugar.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Relatório de vendas por período',
					'Relatório financeiro e fluxo de caixa',
					'Relatório de estoque e movimentações',
					'Relatório de perdas e custos',
				],
			},
		},
		{
			id: 'filtros-periodo',
			title: 'Filtros e personalização',
			description:
				'Filtre por data, categoria, produto ou cliente para gerar relatórios sob medida.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Período', value: '01/03 a 31/03/2026' },
					{ label: 'Tipo', value: 'Vendas por produto' },
					{ label: 'Formato', value: 'PDF' },
				],
			},
		},
		{
			id: 'exportacao',
			title: 'Exportação e compartilhamento',
			description: 'Exporte em PDF para apresentações ou análise detalhada.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Exportação em PDF',
					'Gráficos e tabelas inclusos',
					'Ideal para reuniões e planejamento',
					'Dados sempre atualizados',
				],
			},
		},
	],

	'editor-canva': [
		{
			id: 'editor',
			title: 'Editor de imagens integrado',
			description:
				'Crie e edite artes, etiquetas e prévias diretamente no navegador com ferramentas profissionais.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Edição de imagens no navegador',
					'Texto, formas e upload de logos',
					'Exportação em alta qualidade',
					'Integração com pedidos e prévias',
				],
			},
		},
		{
			id: 'ferramentas',
			title: 'Ferramentas disponíveis',
			description:
				'Seleção, texto, pincel, recorte por região, remoção de fundo e IA para gerar artes.',
			visualType: 'mock-preview',
			visualPayload: {
				title: 'Fluxo de edição',
				steps: [
					'Faça upload do produto (fundo)',
					'Adicione logo ou arte (camada)',
					'Ajuste posição, tamanho e texto',
					'Exporte ou salve a prévia',
				],
			},
		},
		{
			id: 'exportacao-editor',
			title: 'Exportação e integração',
			description:
				'Exporte a arte em alta qualidade e use diretamente nos pedidos e prévias.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Exportação PNG em alta resolução',
					'Salvar direto no pedido',
					'Histórico de edições',
					'IA para sugestões e geração',
				],
			},
		},
	],

	arquivos: [
		{
			id: 'drive',
			title: 'Drive de arquivos',
			description:
				'Organize logos, artes e documentos por pasta. Acesso rápido nos pedidos e no editor.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Upload e organização em pastas',
					'Suporte a imagens e documentos',
					'Busca e filtros',
					'Uso em pedidos e prévias',
				],
			},
		},
		{
			id: 'organizacao',
			title: 'Organização e pastas',
			description:
				'Crie pastas por cliente, projeto ou tipo. Mantenha tudo organizado e fácil de encontrar.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'Logos clientes',
						subtitle: '45 arquivos · Atualizado hoje',
					},
					{
						title: 'Artes aprovadas',
						subtitle: '128 arquivos · Atualizado ontem',
					},
					{ title: 'Templates', subtitle: '12 arquivos · Atualizado 28/03' },
				],
			},
		},
		{
			id: 'uso-arquivos',
			title: 'Uso nos pedidos e editor',
			description:
				'Acesse arquivos rapidamente ao criar pedidos ou editar artes.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Acesso rápido ao criar pedidos',
					'Integração com editor de imagens',
					'Preview de imagens inline',
					'Download e compartilhamento',
				],
			},
		},
	],

	'personalizacao-loja': [
		{
			id: 'loja-completa',
			title: 'Loja completa 100% integrada ao sistema',
			description:
				'Sua loja virtual funciona em conjunto com o sistema: vendas, geração de prévia e pedidos em um só fluxo. O cliente navega, personaliza e compra; tudo conectado ao seu backend.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Loja virtual completa e integrada ao sistema',
					'Vendas, prévias e pedidos em um único fluxo',
					'Cliente personaliza e compra direto na loja',
					'Dados fluem em tempo real para o sistema',
				],
			},
		},
		{
			id: 'vendas-previa-pedidos',
			title: 'Vendas, prévia e pedidos conectados',
			description:
				'O cliente escolhe o produto na loja, gera a prévia de personalização e o pedido vai direto para o seu sistema de vendas e produção. Sem retrabalho, tudo integrado.',
			visualType: 'mock-preview',
			visualPayload: {
				title: 'Fluxo na loja integrada',
				steps: [
					'Cliente navega na sua loja personalizada',
					'Escolhe produto e gera prévia de personalização',
					'Pedido entra no sistema de vendas',
					'Produção e acompanhamento no mesmo sistema',
				],
			},
		},
		{
			id: 'personalizavel',
			title: '100% personalizável e conectada',
			description:
				'Cores, logo, banners e textos sob sua marca. A loja reflete a identidade da sua empresa e permanece conectada ao estoque, vendas e pedidos.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Cores do tema, logo e favicon',
					'Banners e faixas promocionais',
					'Textos institucionais e políticas',
					'Redes sociais, contato e SEO',
					'Tudo sincronizado com o sistema',
				],
			},
		},
	],

	rh: [
		{
			id: 'usuarios-acessos',
			title: 'Usuários e acessos',
			description:
				'Cadastre colaboradores e defina permissões por módulo e horário de acesso.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Nome', value: 'Maria Santos' },
					{ label: 'Cargo', value: 'Vendedora' },
					{ label: 'Email', value: 'maria@empresa.com' },
					{ label: 'Módulos', value: 'Vendas, Estoque' },
					{ label: 'Horário', value: '08:00 às 18:00' },
				],
			},
		},
		{
			id: 'permissoes',
			title: 'Permissões por módulo',
			description:
				'Defina o que cada colaborador pode ver e fazer em cada módulo do sistema.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Permissões granulares por módulo',
					'Visualizar, editar ou administrar',
					'Janela de acesso por horário',
					'Bloqueio e desbloqueio rápido',
				],
			},
		},
		{
			id: 'monitoramento-rh',
			title: 'Monitoramento e segurança',
			description:
				'Acompanhe acessos, forçe logout remoto e mantenha a segurança do sistema.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Histórico de acessos',
					'Logout remoto de sessões',
					'Notificações de acesso fora do horário',
					'Segurança e controle centralizado',
				],
			},
		},
	],

	gerenciamento: [
		{
			id: 'configuracoes',
			title: 'Configurações do sistema',
			description:
				'Ajuste configurações centrais, dados da empresa e preferências gerais.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Dados da empresa e logo',
					'Configurações de email e notificações',
					'Preferências de interface',
					'Senha e segurança da conta',
				],
			},
		},
		{
			id: 'integracoes',
			title: 'Integrações e serviços',
			description:
				'Configure integrações com WhatsApp, pagamentos, IA e outros serviços.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'WhatsApp e atendimento',
					'Stripe e pagamentos',
					'IA e geração de prévias',
					'Notas fiscais e certificado digital',
				],
			},
		},
		{
			id: 'manutencao',
			title: 'Manutenção e dados',
			description:
				'Gerencie dados do sistema, validação de schema e limpeza periódica.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Validação de integridade do banco',
					'Limpeza de arquivos antigos',
					'Gestão de usuários do sistema',
					'Configurações avançadas',
				],
			},
		},
	],

	contratos: [
		{
			id: 'criar-contrato',
			title: 'Criar e gerenciar contratos',
			description:
				'Crie contratos a partir de templates ou do zero. Preencha dados do cliente e termos.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{ label: 'Cliente', value: 'Empresa ABC Ltda' },
					{ label: 'Template', value: 'Prestação de Serviço' },
					{ label: 'Valor', value: 'R$ 5.000,00' },
					{ label: 'Vigência', value: '01/04 a 30/06/2026' },
					{ label: 'Status', value: 'Rascunho' },
				],
			},
		},
		{
			id: 'templates-contrato',
			title: 'Templates reutilizáveis',
			description:
				'Crie templates de contrato e reutilize em novos clientes. Agilize a formalização.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Templates com variáveis automáticas',
					'Duplicação rápida de contratos',
					'Personalização por cliente',
					'Histórico de versões',
				],
			},
		},
		{
			id: 'acompanhamento-contrato',
			title: 'Acompanhamento e exportação',
			description:
				'Liste todos os contratos, filtre por status e exporte em PDF.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'Empresa ABC Ltda',
						subtitle: 'Ativo · R$ 5.000 · Vence 30/06',
					},
					{
						title: 'João Silva MEI',
						subtitle: 'Rascunho · R$ 1.200 · Sem vigência',
					},
					{
						title: 'Tech Solutions',
						subtitle: 'Finalizado · R$ 8.500 · Concluído',
					},
				],
			},
		},
	],

	'nfes-emitidas': [
		{
			id: 'emissao-nfe',
			title: 'Emissão de NF-e',
			description:
				'Emita notas fiscais eletrônicas diretamente pelo sistema, integrado com dados de pedidos.',
			visualType: 'mock-form',
			visualPayload: {
				fields: [
					{
						label: 'Destinatário',
						value: 'Empresa ABC · CNPJ 12.345.678/0001-90',
					},
					{ label: 'Produtos', value: '3 itens · R$ 2.450,00' },
					{ label: 'CFOP', value: '5.102 - Venda mercadoria' },
					{ label: 'Natureza', value: 'Venda de produção' },
				],
			},
		},
		{
			id: 'consulta-nfe',
			title: 'Consulta e histórico',
			description:
				'Consulte todas as NF-es emitidas, filtre por data, status ou destinatário.',
			visualType: 'mock-list',
			visualPayload: {
				items: [
					{
						title: 'NF-e #1234',
						subtitle: 'Empresa ABC · R$ 2.450 · Autorizada',
					},
					{ title: 'NF-e #1233', subtitle: 'João Silva · R$ 890 · Autorizada' },
					{
						title: 'NF-e #1232',
						subtitle: 'Tech Solutions · R$ 5.100 · Cancelada',
					},
				],
			},
		},
		{
			id: 'configuracao-fiscal',
			title: 'Configuração fiscal',
			description:
				'Configure certificado digital, dados da empresa e padrões fiscais.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Certificado digital A1',
					'Dados da empresa emissora',
					'Padrões de CFOP e natureza',
					'Integração com eNotas',
				],
			},
		},
	],

	'controle-plano': [
		{
			id: 'visao-plano',
			title: 'Seu plano atual',
			description:
				'Veja todos os módulos inclusos no seu plano e o que está disponível para upgrade.',
			visualType: 'mock-dashboard',
			visualPayload: {
				cards: [
					{ label: 'Plano', value: 'Prata' },
					{ label: 'Módulos ativos', value: '8' },
					{ label: 'Disponíveis', value: '12' },
				],
			},
		},
		{
			id: 'comparacao',
			title: 'Compare os planos',
			description:
				'Veja lado a lado o que cada plano oferece: Prata, Ouro e Platina.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Prata: Estoque, Vendas, Financeiro, Relatórios',
					'Ouro: + IA Completa, Prévias, Editor',
					'Platina: + WhatsApp IA, Gerenciamento IA',
					'Cada módulo pode ser explorado antes de ativar',
				],
			},
		},
		{
			id: 'upgrade-plano',
			title: 'Upgrade e ativação',
			description:
				'Entre em contato para ativar módulos ou fazer upgrade do plano.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Conheça cada módulo antes de ativar',
					'Upgrade sem perda de dados',
					'Suporte para migração',
					'Ativação imediata após confirmação',
				],
			},
		},
	],

	'profissao-laser': [
		{
			id: 'plataforma-cursos',
			title: 'Plataforma de cursos',
			description:
				'Acesse cursos, aulas e materiais de personalização a laser. Aprenda no seu ritmo.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Cursos completos em vídeo',
					'Materiais de apoio e downloads',
					'Progresso salvo automaticamente',
					'Certificado ao concluir',
				],
			},
		},
		{
			id: 'comunidade',
			title: 'Comunidade e suporte',
			description:
				'Participe do fórum, tire dúvidas e conecte-se com outros profissionais.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Fórum de discussão entre alunos',
					'Chat de dúvidas com suporte',
					'Biblioteca de vetores compartilhada',
					'Agendamento de consultorias',
				],
			},
		},
		{
			id: 'loja-produtos',
			title: 'Loja e produtos digitais',
			description:
				'Acesse a loja de produtos, vetores e materiais exclusivos para alunos.',
			visualType: 'key-points',
			visualPayload: {
				points: [
					'Vetores e artes exclusivas',
					'Produtos digitais para download',
					'Cupons e promoções para alunos',
					'Links de pagamento e assinaturas',
				],
			},
		},
	],
};

/** Retorna os passos do walkthrough para um módulo, ou array vazio se não houver. */
export function getWalkthroughSteps(moduleId: string): WalkthroughStep[] {
	return MODULE_WALKTHROUGH_STEPS[moduleId] ?? [];
}
