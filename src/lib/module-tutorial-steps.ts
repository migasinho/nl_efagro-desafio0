/**
 * Steps interativos por módulo para o tutorial in-place.
 * Cada step pode referenciar um elemento real via `highlight` (data-tutorial="id").
 */

export interface ModuleTutorialStep {
	id: string;
	title: string;
	description: string;
	/** Valor do atributo data-tutorial do elemento a destacar */
	highlight?: string;
	tips?: string[];
}

export const MODULE_TUTORIAL_STEPS: Record<string, ModuleTutorialStep[]> = {
	dashboard: [
		{
			id: 'welcome',
			title: 'Bem-vindo ao Dashboard',
			description:
				'Este é o painel geral do seu barracão: em uma tela você vê quanto tem em estoque, quanto falta beneficiar, o que já foi vendido sem nota e o que está para receber.',
			tips: [
				'📊 Os números aqui somam todos os produtos e clientes',
				'⚡ Use o menu lateral para ir direto a qualquer módulo',
			],
		},
		{
			id: 'kpis',
			title: 'Indicadores principais',
			description:
				'Os 6 cards do topo mostram: kg disponível para vender, caixas ainda por beneficiar, valor vendido sem nota emitida, faturado no mês, valor a receber e valor de contas já vencidas.',
			highlight: 'dashboard-kpis',
			tips: [
				'📦 "Kg disponível" é o que você pode vender agora',
				'🧾 "Vendido s/ nota" é o que já saiu mas ainda não foi faturado',
				'⚠️ "Vencidas" merece atenção diária — é dinheiro parado',
			],
		},
		{
			id: 'funil',
			title: 'Funil do estoque',
			description:
				'Este gráfico de barras mostra o caminho do produto: quanto entrou bruto, quanto já foi beneficiado, quanto está disponível pra vender e quanto virou merma.',
			highlight: 'dashboard-funil',
			tips: [
				'📥 Recebido = estimativa bruta de tudo que entrou em lotes',
				'✂️ Beneficiado = o que já passou pelo processo e virou kg líquido',
				'🗑️ Merma = perda no processo (natural ou por encerramento de lote)',
			],
		},
		{
			id: 'estoque-produto',
			title: 'Estoque por produto',
			description:
				'Tabela com a situação de cada produto: quantas caixas ainda faltam beneficiar e quantos kg estão disponíveis para venda. Produtos abaixo do estoque mínimo aparecem destacados.',
			highlight: 'dashboard-estoque-produto',
			tips: [
				'🔴 "abaixo do mínimo" indica que é hora de receber um novo lote',
				'📋 O estoque mínimo é configurado em Cadastros → Produtos',
			],
		},
	],

	estoque: [
		{
			id: 'welcome',
			title: 'Gestão de Estoque',
			description:
				'Controle completo do seu inventário: produtos, variantes, quantidades e alertas.',
			tips: [
				'📦 Cadastre produtos com nome, código e variantes',
				'🔔 Receba alertas quando o estoque estiver baixo',
			],
		},
		{
			id: 'adicionar',
			title: 'Adicionar produto',
			description:
				'Clique no botão para cadastrar um novo produto com variantes e quantidades.',
			highlight: 'estoque-adicionar',
			tips: [
				'➕ Preencha nome, código e preço do produto',
				'🎨 Adicione variantes como cor e tamanho',
				'📷 Faça upload de imagens do produto',
			],
		},
		{
			id: 'lista',
			title: 'Lista de produtos',
			description:
				'Veja todos os produtos cadastrados, busque por nome e filtre por categoria.',
			highlight: 'estoque-lista',
			tips: [
				'🔍 Use a busca para encontrar produtos rapidamente',
				'📊 Veja quantidades e status de cada item',
				'✏️ Clique em um produto para editar detalhes',
			],
		},
		{
			id: 'filtros',
			title: 'Filtros e busca',
			description:
				'Filtre produtos por categoria, status de estoque ou busque por nome e código.',
			highlight: 'estoque-filtros',
			tips: [
				'🏷️ Filtre por categorias personalizadas',
				'⚠️ Veja apenas produtos com estoque baixo',
				'📋 Ordene por nome, código ou quantidade',
			],
		},
	],

	vendas: [
		{
			id: 'welcome',
			title: 'Pedidos do Dia',
			description:
				'Aqui você monta a "folha do dia": os pedidos de cada cliente, organizados em blocos, prontos para imprimir e levar para o barracão separar e despachar.',
			tips: [
				'📅 A tela sempre trabalha em cima de uma data — use o seletor de data no topo',
				'🧊 Clientes CEASA aparecem destacados em âmbar e sempre por último',
			],
		},
		{
			id: 'novo-pedido',
			title: 'Criar um novo pedido',
			description:
				'Clique em "Novo pedido" para lançar um pedido de um cliente. Escolha o cliente e adicione itens: cada item tem produto, unidade (BJ = bandeja, CX = caixa ou kg) e preço.',
			highlight: 'vendas-novo-pedido',
			tips: [
				'📦 Em BJ (bandeja) é obrigatório informar o peso da bandeja em gramas',
				'⚖️ Em CX o sistema converte automaticamente para kg usando o fator de conversão do produto',
				'🟡 O pedido nasce como "A despachar" (rascunho) — ainda não baixa estoque',
			],
		},
		{
			id: 'folha-por-cliente',
			title: 'Folha organizada por cliente',
			description:
				'Os pedidos do dia aparecem agrupados em blocos por cliente. Clique em qualquer linha para abrir o detalhe completo do pedido.',
			highlight: 'vendas-folha',
			tips: [
				'🧊 CEASA sempre aparece por último, destacado em âmbar',
				'🖨️ Use "Imprimir" para gerar a folha formatada para o barracão',
			],
		},
		{
			id: 'despachar',
			title: 'Despachar o pedido',
			description:
				'Quando o pedido já foi separado e vai sair, clique em "Despachar". Isso baixa o estoque disponível e muda o status para "Despachada".',
			highlight: 'vendas-despachar',
			tips: [
				'⚠️ Se o estoque disponível for insuficiente, o sistema avisa e pede confirmação antes de deixar o saldo negativo',
				'✅ Só depois de despachado o pedido pode entrar numa fatura',
			],
		},
		{
			id: 'repetir',
			title: 'Repetir pedidos do dia anterior',
			description:
				'Se os clientes de hoje pedem parecido com ontem, use "Repetir dia anterior" para clonar automaticamente os últimos pedidos lançados, já prontos para ajustar.',
			highlight: 'vendas-repetir',
			tips: [
				'⏱️ Economiza tempo em dias de rotina parecida',
				'✏️ Depois de repetir, você ainda pode editar quantidades abrindo cada pedido',
			],
		},
		{
			id: 'contadores',
			title: 'Contadores do dia',
			description:
				'Preencha as anotações de Câmara Fria, Percas e Toco/Miúdas — elas ficam salvas por data e aparecem no rodapé da folha impressa.',
			highlight: 'vendas-contadores',
			tips: [
				'💾 Salva automaticamente ao sair do campo (não precisa clicar em nada)',
			],
		},
		{
			id: 'total-produto',
			title: 'Total por produto no dia',
			description:
				'Soma de todos os clientes por produto — mostra exatamente quanto o barracão precisa produzir naquele dia, cruzando com a aba "Produção do Dia" de Lotes & Produção.',
			highlight: 'vendas-total-produto',
			tips: [
				'🏭 Esse número é o mesmo "Necessário (pedidos)" que aparece no quadro de produção',
			],
		},
	],

	lotes: [
		{
			id: 'welcome',
			title: 'Lotes & Produção',
			description:
				'Este módulo controla todo o ciclo do produto: desde o recebimento em caixas do fornecedor até o beneficiamento em quilos líquidos prontos para venda. Tem duas abas: Lotes e Produção do Dia.',
			tips: [
				'📦 Um "lote" nasce quando você recebe caixas de um fornecedor',
				'✂️ O "beneficiamento" é o processo de transformar caixas em kg líquido, registrando a merma',
			],
		},
		{
			id: 'tabs',
			title: 'Duas visões do mesmo processo',
			description:
				'A aba "Lotes" mostra cada lote individualmente. A aba "Produção do Dia" mostra o trabalho por funcionário, cruzando com o que os pedidos do dia estão pedindo.',
			highlight: 'lotes-tabs',
			tips: [
				'🔄 Use "Lotes" para controle por fornecedor/produto e "Produção do Dia" para gestão da equipe',
			],
		},
		{
			id: 'novo-lote',
			title: 'Registrar um novo lote',
			description:
				'Clique em "Novo lote" ao receber mercadoria: escolha o produto, o fornecedor (opcional), quantas caixas chegaram e o fator de conversão (kg por caixa).',
			highlight: 'lotes-novo',
			tips: [
				'⚖️ O "kg bruto estimado" é calculado como caixas × fator de conversão',
				'🏷️ O código/etiqueta é opcional, útil para rastrear lotes fisicamente',
			],
		},
		{
			id: 'lista-lotes',
			title: 'Lista de lotes',
			description:
				'Cada card mostra o status do lote: Recebido, Em beneficiamento, Beneficiado ou Encerrado. Busque por produto, código ou fornecedor, e filtre por status.',
			highlight: 'lotes-lista',
			tips: [
				'🖱️ Clique num card para ver o detalhe completo com histórico de sessões de beneficiamento',
			],
		},
		{
			id: 'beneficiar',
			title: 'Beneficiar um lote',
			description:
				'Clique em "Beneficiar" para registrar uma sessão: informe o funcionário, quantas caixas foram processadas e o kg líquido pesado. A merma pode ser informada manualmente ou calculada automaticamente pelo sistema.',
			highlight: 'lotes-beneficiar',
			tips: [
				'👤 O campo funcionário tem autocomplete com nomes já usados antes',
				'⚖️ Se você não informar a merma, o sistema calcula pelo rendimento esperado',
				'🔁 Um lote pode ter várias sessões de beneficiamento até esgotar as caixas',
			],
		},
		{
			id: 'encerrar',
			title: 'Encerrar um lote',
			description:
				'Quando não vai beneficiar mais nada daquele lote (mesmo com caixas sobrando), clique em "Encerrar". A sobra de caixas é registrada automaticamente como perda.',
			tips: ['⚠️ Essa ação não pode ser desfeita — confirme antes de encerrar'],
		},
		{
			id: 'producao-meta',
			title: 'Meta do dia',
			description:
				'Na aba "Produção do Dia", defina uma meta de kg para o dia. A barra de progresso mostra o quanto já foi produzido em relação à meta.',
			highlight: 'producao-meta',
			tips: ['💾 Salva automaticamente ao sair do campo'],
		},
		{
			id: 'producao-funcionarios',
			title: 'Adicionar funcionário ao quadro',
			description:
				'Digite o nome e clique em "Adicionar" para colocar um funcionário no quadro de produção do dia. Ele aparece como uma nova linha na tabela.',
			highlight: 'producao-add-funcionario',
			tips: [
				'🗑️ Só é possível remover um funcionário do quadro se ele ainda não tiver produção lançada no dia',
			],
		},
		{
			id: 'producao-quadro',
			title: 'Quadro funcionário × tipo de produto',
			description:
				'Clique em qualquer célula vazia (marcada com "+") para lançar a produção daquele funcionário naquele tipo de produto. O sistema busca automaticamente o lote mais antigo em aberto daquele tipo (FIFO).',
			highlight: 'producao-quadro',
			tips: [
				'📊 A linha "Produção total" soma tudo por tipo e no geral',
				'🎯 A linha "Necessário (pedidos)" mostra quanto os pedidos do dia estão exigindo de cada tipo — útil para saber se falta produzir mais',
			],
		},
		{
			id: 'producao-imprimir',
			title: 'Imprimir o quadro',
			description:
				'Gera uma versão formatada para impressão do quadro de produção, com funcionários, tipos e totais — útil para acompanhamento físico no barracão.',
			highlight: 'producao-imprimir',
		},
	],

	faturas: [
		{
			id: 'welcome',
			title: 'Faturamento',
			description:
				'Aqui você consolida vendas já despachadas em uma fatura por cliente, ajusta o romaneio final e emite a nota fiscal. Emitir uma fatura NÃO baixa estoque — o estoque já foi baixado no despacho do pedido.',
			tips: [
				'🚚 Só entram na fatura vendas com status "Despachada"',
				'🧾 Uma fatura pode juntar várias vendas despachadas do mesmo cliente em um período',
			],
		},
		{
			id: 'nova-fatura',
			title: 'Abrir uma nova fatura',
			description:
				'Clique em "Nova fatura", escolha o cliente e, opcionalmente, um período de datas. O sistema traz automaticamente todas as vendas despachadas e ainda não faturadas desse cliente no período.',
			highlight: 'faturas-nova',
			tips: [
				'📅 Deixe início/fim em branco para trazer todas as vendas despachadas pendentes, sem filtro de data',
			],
		},
		{
			id: 'lista',
			title: 'Lista de faturas',
			description:
				'Cada card mostra o status (Rascunho, Emitida, Paga ou Cancelada), o valor total e quantos itens/vendas foram consolidados. Busque por cliente e filtre por status.',
			highlight: 'faturas-lista',
			tips: ['🖱️ Clique num card para abrir o detalhe e trabalhar no romaneio'],
		},
		{
			id: 'romaneio',
			title: 'Editar o romaneio',
			description:
				'Enquanto a fatura está em RASCUNHO, você pode ajustar quantidade e preço unitário de cada item antes de emitir. Clique em "Salvar romaneio" para gravar os ajustes.',
			highlight: 'faturas-romaneio',
			tips: [
				'✏️ Use isso quando o valor final de venda for diferente do estimado no pedido',
			],
		},
		{
			id: 'reconciliar',
			title: 'Reconciliar com o despachado',
			description:
				'O botão "Reconciliar" compara o romaneio da fatura com o que foi realmente despachado. Se houver diferença, ela retorna automaticamente ao estoque disponível.',
			highlight: 'faturas-reconciliar',
			tips: [
				'🔄 Use antes de emitir, se suspeitar que sobrou ou faltou produto em relação ao que foi despachado',
			],
		},
		{
			id: 'emitir',
			title: 'Emitir a fatura (gera a NF-e)',
			description:
				'Clique em "Emitir" para gerar a NF-e e criar automaticamente a Conta a Receber correspondente. Depois de emitida, a fatura fica imutável — não é mais possível editar o romaneio.',
			highlight: 'faturas-emitir',
			tips: [
				'🔒 Fatura emitida não pode ser editada, apenas cancelada',
				'💰 A conta a receber nasce com vencimento calculado pelo prazo de pagamento do cliente (configurado em Cadastros)',
			],
		},
	],

	'contas-receber': [
		{
			id: 'welcome',
			title: 'Contas a Receber',
			description:
				'Toda conta aqui nasce automaticamente quando uma fatura é emitida. Aqui você acompanha vencimentos e registra os pagamentos recebidos dos clientes.',
			tips: [
				'🧾 Não existe lançamento manual de conta a receber — ela sempre vem de uma fatura emitida',
				'📅 O vencimento usa o prazo de pagamento cadastrado no cliente',
			],
		},
		{
			id: 'kpis',
			title: 'Resumo de valores',
			description:
				'Os dois cards do topo mostram o total ainda a receber e, dentro dele, quanto já está vencido — o valor que exige atenção imediata.',
			tips: ['🔴 Acompanhe "Vencido" com frequência para evitar inadimplência'],
		},
		{
			id: 'tabela',
			title: 'Lista de contas',
			description:
				'A tabela mostra cliente, número da NF-e, valor total, valor já pago, vencimento e status: Aberta, Parcial, Paga ou Vencida.',
			highlight: 'contas-receber-tabela',
			tips: [
				'🎨 O status "Vencida" é calculado automaticamente pela data, mesmo que ainda não tenha nenhum pagamento',
			],
		},
		{
			id: 'baixar',
			title: 'Registrar um pagamento (baixa)',
			description:
				'Clique em "Baixar" na conta correspondente para registrar um pagamento. O campo já vem pré-preenchido com o valor total restante, mas você pode informar um valor parcial.',
			highlight: 'contas-receber-baixar',
			tips: [
				'💵 Pagamento parcial deixa a conta com status "Parcial" até quitar o restante',
				'✅ Quando o valor pago atinge o total, o status vira "Paga" automaticamente',
			],
		},
	],

	cadastros: [
		{
			id: 'welcome',
			title: 'Cadastros',
			description:
				'Base de tudo: produtos, clientes e fornecedores. É aqui que você configura os dados que alimentam Lotes, Pedidos e Faturamento em todo o sistema.',
			tips: [
				'🥬 Produtos: usados em lotes, produção e pedidos',
				'🧑‍💼 Clientes: usados em pedidos e faturas',
				'🚚 Fornecedores: usados no recebimento de lotes',
			],
		},
		{
			id: 'tabs',
			title: 'Três abas de cadastro',
			description:
				'Navegue entre Produtos, Clientes e Fornecedores usando as abas. Cada aba tem sua própria lista e botão de cadastro.',
			highlight: 'cadastros-tabs',
			tips: [
				'👉 Clique na aba desejada antes de continuar — os passos seguintes deste tutorial mostram cada uma',
			],
		},
		{
			id: 'produtos',
			title: 'Cadastrar um produto',
			description:
				'Na aba Produtos, clique em "Novo produto". A categoria é o que agrupa o produto na coluna do quadro de "Produção do Dia" (em Lotes & Produção). O fator de conversão (kg por caixa) é usado para estimar o kg bruto ao lançar um lote e para converter vendas em CX. O estoque mínimo dispara o alerta "abaixo do mínimo" no Dashboard.',
			highlight: 'cadastros-novo-produto',
			tips: [
				'🏷️ Produtos sem categoria usam o próprio nome como agrupador no quadro de produção',
				'⚖️ Ajuste o fator de conversão sempre que a caixa padrão do fornecedor mudar',
			],
		},
		{
			id: 'clientes',
			title: 'Cadastrar um cliente',
			description:
				'Na aba Clientes, clique em "Novo cliente". O prazo de pagamento (em dias) define o vencimento da conta a receber quando uma fatura desse cliente é emitida. O ciclo de faturamento e "fatura por romaneio" ajudam a organizar clientes recorrentes, como redes CEASA.',
			highlight: 'cadastros-novo-cliente',
			tips: [
				'💳 Prazo de pagamento maior = vencimento mais distante da conta a receber',
				'🧊 Clientes com nome começando em "CEASA" recebem tratamento especial (destaque e ordenação) na tela de Pedidos',
			],
		},
		{
			id: 'fornecedores',
			title: 'Cadastrar um fornecedor',
			description:
				'Na aba Fornecedores, clique em "Novo fornecedor". Um cadastro simples de nome e documento, usado para vincular a origem de cada lote recebido.',
			highlight: 'cadastros-novo-fornecedor',
		},
	],

	financeiro: [
		{
			id: 'welcome',
			title: 'Controle Financeiro',
			description:
				'Gerencie contas bancárias, transações, pagamentos e fluxo de caixa.',
			tips: [
				'💳 Cadastre múltiplas contas bancárias',
				'📊 Acompanhe entradas e saídas em tempo real',
			],
		},
		{
			id: 'nova-transacao',
			title: 'Nova transação',
			description: 'Registre uma nova entrada ou saída financeira.',
			highlight: 'financeiro-nova-transacao',
			tips: [
				'➕ Escolha entre Entrada ou Saída',
				'🏷️ Categorize: Vendas, Fornecedores, Operacional',
				'💰 Informe valor, data e método de pagamento',
			],
		},
		{
			id: 'tabs',
			title: 'Seções do financeiro',
			description:
				'Navegue entre Transações, Contas Bancárias, Agenda de Pagamentos e Fornecedores.',
			highlight: 'financeiro-tabs',
			tips: [
				'📋 Transações: todos os lançamentos',
				'🏦 Contas: saldo de cada conta',
				'📅 Agenda: pagamentos programados',
				'🏢 Fornecedores: contas a pagar',
			],
		},
		{
			id: 'exportar',
			title: 'Exportar e relatórios',
			description: 'Exporte dados financeiros para análise e planejamento.',
			highlight: 'financeiro-exportar',
			tips: [
				'📥 Exporte transações em relatórios',
				'📊 Use para planejamento mensal e anual',
			],
		},
	],

	perdas: [
		{
			id: 'welcome',
			title: 'Gestão de Perdas',
			description:
				'Registre e analise perdas para reduzir desperdícios na operação.',
			tips: [
				'📝 Registre toda perda com motivo e valor',
				'📊 Identifique padrões para reduzir desperdícios',
			],
		},
		{
			id: 'registrar',
			title: 'Registrar nova perda',
			description:
				'Clique para registrar uma nova perda com produto, motivo e valor.',
			highlight: 'perdas-registrar',
			tips: [
				'➕ Informe produto, quantidade e motivo',
				'👤 Registre o responsável pela ocorrência',
				'📷 Anexe imagens como comprovação',
			],
		},
		{
			id: 'lista',
			title: 'Histórico de perdas',
			description:
				'Consulte todas as perdas registradas com filtros por data e categoria.',
			highlight: 'perdas-lista',
			tips: [
				'🔍 Filtre por período, produto ou motivo',
				'📊 Identifique as maiores causas de perda',
				'💰 Acompanhe o valor total perdido',
			],
		},
	],

	custos: [
		{
			id: 'welcome',
			title: 'Gestão de Custos',
			description:
				'Cadastre e acompanhe todos os custos operacionais e de fornecedores.',
			tips: [
				'💰 Organize custos por categoria e fornecedor',
				'📅 Acompanhe vencimentos e status de pagamento',
			],
		},
		{
			id: 'cadastrar',
			title: 'Cadastrar novo custo',
			description: 'Registre um novo custo com categoria, valor e vencimento.',
			highlight: 'custos-cadastrar',
			tips: [
				'➕ Informe descrição, categoria e valor',
				'📅 Defina a data de vencimento',
				'🏢 Vincule a um fornecedor se aplicável',
			],
		},
		{
			id: 'lista',
			title: 'Lista de custos',
			description:
				'Veja todos os custos cadastrados com filtros e status de pagamento.',
			highlight: 'custos-lista',
			tips: [
				'🔄 Marque como pago quando quitar',
				'⚠️ Custos vencidos ficam destacados',
				'📊 Use para planejamento financeiro',
			],
		},
	],

	relatorios: [
		{
			id: 'welcome',
			title: 'Relatórios',
			description:
				'Gere relatórios completos de vendas, financeiro, estoque e mais.',
			tips: [
				'📊 Dados em tempo real do seu negócio',
				'📥 Exporte em PDF para reuniões e análise',
			],
		},
		{
			id: 'filtros',
			title: 'Filtros do relatório',
			description:
				'Selecione período, tipo de data, local e tipo de máquina para personalizar o relatório.',
			highlight: 'relatorios-filtros',
			tips: [
				'📅 Escolha o período: mês, semana ou personalizado',
				'📍 Filtre por local de venda',
				'🔧 Filtre por tipo de máquina (Laser, DTF, etc.)',
			],
		},
		{
			id: 'tabs',
			title: 'Tipos de relatório',
			description:
				'Alterne entre Relatório Geral e Análise Individual de Produto.',
			highlight: 'relatorios-tabs',
			tips: [
				'📋 Geral: visão completa do negócio',
				'🎯 Individual: análise detalhada por produto',
			],
		},
		{
			id: 'exportar',
			title: 'Exportar PDF',
			description: 'Gere e baixe o relatório completo em formato PDF.',
			highlight: 'relatorios-exportar',
			tips: [
				'📄 PDF completo com gráficos e tabelas',
				'📧 Ideal para reuniões e planejamento',
			],
		},
	],

	contratos: [
		{
			id: 'welcome',
			title: 'Gestão de Contratos',
			description:
				'Crie, gerencie e acompanhe contratos e acordos com clientes e fornecedores.',
			tips: [
				'📄 Crie contratos a partir de templates',
				'📋 Acompanhe vigência e status de cada contrato',
			],
		},
		{
			id: 'novo',
			title: 'Novo contrato',
			description:
				'Clique para criar um novo contrato com dados do cliente e termos.',
			highlight: 'contratos-novo',
			tips: [
				'➕ Preencha cliente, tipo e valor',
				'📝 Use um template para agilizar',
				'📅 Defina vigência e condições',
			],
		},
		{
			id: 'lista',
			title: 'Lista de contratos',
			description: 'Veja todos os contratos com status, valor e datas.',
			highlight: 'contratos-lista',
			tips: [
				'🔍 Busque por nome do cliente',
				'📊 Filtre por status: ativo, rascunho, finalizado',
				'📄 Exporte contratos em PDF',
			],
		},
	],

	'nfes-emitidas': [
		{
			id: 'welcome',
			title: 'Notas Fiscais Eletrônicas',
			description:
				'Emita e consulte NF-es diretamente pelo sistema, integrado aos pedidos.',
			tips: [
				'🧾 Emissão integrada com dados de pedidos',
				'📋 Histórico completo de notas emitidas',
			],
		},
		{
			id: 'emitir',
			title: 'Emitir NF-e',
			description: 'Clique para emitir uma nova nota fiscal eletrônica.',
			highlight: 'nfes-emitir',
			tips: [
				'➕ Selecione o destinatário e produtos',
				'📝 Defina CFOP e natureza da operação',
				'✅ Confira os dados antes de emitir',
			],
		},
		{
			id: 'consulta',
			title: 'Consulta e histórico',
			description:
				'Consulte todas as NF-es emitidas com filtros por status e data.',
			highlight: 'nfes-lista',
			tips: [
				'🔍 Filtre por período ou destinatário',
				'✅ Veja status: autorizada, cancelada, pendente',
				'📥 Baixe o XML e DANFE de cada nota',
			],
		},
	],

	rh: [
		{
			id: 'welcome',
			title: 'Controle do Sistema',
			description: 'Gerencie usuários, permissões e acessos de toda a equipe.',
			tips: [
				'👥 Cadastre colaboradores com cargo e email',
				'🔒 Defina permissões granulares por módulo',
			],
		},
		{
			id: 'usuarios',
			title: 'Gerenciar usuários',
			description:
				'Veja a lista de usuários, edite permissões e gerencie acessos.',
			highlight: 'rh-usuarios',
			tips: [
				'➕ Cadastre novos colaboradores',
				'✏️ Edite cargo e permissões de cada um',
				'🔒 Defina horários de acesso permitido',
			],
		},
		{
			id: 'permissoes',
			title: 'Permissões por módulo',
			description:
				'Configure o que cada usuário pode ver e fazer em cada módulo.',
			highlight: 'rh-permissoes',
			tips: [
				'👁️ Visualizar: apenas consulta',
				'✏️ Editar: modificar dados',
				'⚙️ Administrar: acesso total ao módulo',
			],
		},
	],

	gerenciamento: [
		{
			id: 'welcome',
			title: 'Gerenciamento do Sistema',
			description:
				'Configurações centrais, integrações e parâmetros do sistema.',
			tips: [
				'⚙️ Ajuste configurações globais',
				'🔗 Configure integrações com serviços externos',
			],
		},
		{
			id: 'configuracoes',
			title: 'Configurações',
			description:
				'Ajuste dados da empresa, configurações de email e preferências.',
			highlight: 'gerenciamento-config',
			tips: [
				'🏢 Dados da empresa e logo',
				'📧 Configurações de email e notificações',
				'🔐 Segurança e senha da conta',
			],
		},
		{
			id: 'usuarios',
			title: 'Gestão de usuários',
			description: 'Gerencie usuários e suas permissões no sistema.',
			highlight: 'gerenciamento-usuarios',
			tips: [
				'👥 Crie e gerencie contas de acesso',
				'🔒 Configure permissões detalhadas',
				'📊 Monitore atividade dos usuários',
			],
		},
	],

	'personalizacao-loja': [
		{
			id: 'welcome',
			title: 'Personalização da Loja',
			description:
				'Configure a aparência e as funcionalidades da sua loja virtual.',
			tips: [
				'🎨 Personalize cores, logo e banners',
				'🛒 Loja integrada ao sistema de vendas',
			],
		},
		{
			id: 'tema',
			title: 'Tema e identidade visual',
			description:
				'Altere cores, logo e favicon para refletir a identidade da sua marca.',
			highlight: 'loja-tema',
			tips: [
				'🎨 Escolha as cores do tema',
				'🖼️ Faça upload do logo e favicon',
				'📱 Preview em tempo real das alterações',
			],
		},
		{
			id: 'banners',
			title: 'Banners e promoções',
			description:
				'Configure banners, faixas promocionais e destaques da loja.',
			highlight: 'loja-banners',
			tips: [
				'🖼️ Adicione banners rotativos',
				'🏷️ Configure faixas promocionais',
				'📝 Textos institucionais e políticas',
			],
		},
		{
			id: 'produtos',
			title: 'Produtos na loja',
			description:
				'Gerencie quais produtos aparecem na loja e suas categorias.',
			highlight: 'loja-produtos',
			tips: [
				'📦 Selecione produtos para exibir',
				'🏷️ Organize por categorias',
				'💰 Preços sincronizados com o estoque',
			],
		},
	],

	arquivos: [
		{
			id: 'welcome',
			title: 'Drive de Imagens',
			description:
				'Organize logos, artes e documentos em pastas com acesso rápido.',
			tips: [
				'📁 Crie pastas para organizar arquivos',
				'🔗 Use os arquivos nos pedidos e no editor',
			],
		},
		{
			id: 'upload',
			title: 'Upload de arquivos',
			description: 'Faça upload de imagens e documentos para o drive.',
			highlight: 'arquivos-upload',
			tips: [
				'📷 Arraste e solte ou clique para upload',
				'📄 Suporta imagens (JPG, PNG) e documentos',
				'📦 Organize em pastas por cliente ou projeto',
			],
		},
		{
			id: 'lista',
			title: 'Navegação e busca',
			description: 'Navegue pelas pastas e busque arquivos por nome.',
			highlight: 'arquivos-lista',
			tips: [
				'🔍 Busque por nome do arquivo',
				'📁 Navegue entre pastas e subpastas',
				'👁️ Preview inline de imagens',
			],
		},
	],

	'gerenciamento-ia': [
		{
			id: 'welcome',
			title: 'Gerenciamento de IA',
			description:
				'Configure a personalidade, regras e comportamento da IA da sua empresa.',
			tips: [
				'🤖 Personalize como a IA se comunica',
				'📝 Defina regras de atendimento e respostas',
			],
		},
		{
			id: 'config',
			title: 'Configuração de negócio',
			description:
				'Edite as configurações de personalidade e tom de voz da IA.',
			highlight: 'ia-config',
			tips: [
				'📝 Defina prompts e personalidade',
				'🗣️ Ajuste o tom de voz (formal, informal, técnico)',
				'📋 Configure respostas padrão',
			],
		},
		{
			id: 'regras',
			title: 'Regras e limites',
			description: 'Defina o que a IA pode e não pode fazer no atendimento.',
			highlight: 'ia-regras',
			tips: [
				'✅ Ative ou desative recursos específicos',
				'🚫 Defina limites de atuação',
				'👤 Configure encaminhamento para humano',
			],
		},
	],

	'ia-previsoes': [
		{
			id: 'welcome',
			title: 'IA Previsões',
			description:
				'Gere prévias fotorrealísticas de personalização para seus clientes.',
			tips: [
				'📷 Prévias automáticas na hora da venda',
				'🎯 Reduza retrabalho e devoluções',
			],
		},
		{
			id: 'upload',
			title: 'Upload de logo ou texto',
			description: 'Envie o logo ou digite o texto para gerar a prévia.',
			highlight: 'previsoes-upload',
			tips: [
				'📤 Faça upload do logo do cliente',
				'✏️ Ou digite o texto a personalizar',
				'🖼️ Suporta JPG, PNG e SVG',
			],
		},
		{
			id: 'produto',
			title: 'Escolha do produto',
			description: 'Selecione o produto onde a personalização será aplicada.',
			highlight: 'previsoes-produto',
			tips: [
				'📦 Escolha entre os produtos cadastrados',
				'📐 Ajuste posição e tamanho da arte',
				'🔄 Experimente diferentes ângulos',
			],
		},
		{
			id: 'resultado',
			title: 'Resultado e aprovação',
			description: 'Veja a prévia gerada e envie para aprovação do cliente.',
			highlight: 'previsoes-resultado',
			tips: [
				'✅ Cliente aprova antes da produção',
				'📧 Envie por WhatsApp ou email',
				'📥 Salve no pedido para referência',
			],
		},
	],

	'controle-plano': [
		{
			id: 'welcome',
			title: 'Controle do Plano',
			description:
				'Veja seu plano atual, módulos disponíveis e opções de upgrade.',
			tips: [
				'📋 Conheça todos os módulos do sistema',
				'⬆️ Compare planos e faça upgrade',
			],
		},
		{
			id: 'plano-atual',
			title: 'Seu plano',
			description: 'Veja os detalhes do seu plano atual e módulos inclusos.',
			highlight: 'plano-atual',
			tips: [
				'📊 Veja quantos módulos você tem acesso',
				'🔓 Descubra módulos disponíveis para upgrade',
			],
		},
		{
			id: 'modulos',
			title: 'Módulos disponíveis',
			description:
				'Explore todos os módulos do sistema e o que cada um oferece.',
			highlight: 'plano-modulos',
			tips: [
				'👁️ Clique em um módulo para conhecer',
				'🏷️ Veja em qual plano cada módulo está disponível',
				'📞 Entre em contato para ativar novos módulos',
			],
		},
	],

	omni: [
		{
			id: 'welcome',
			title: 'OmniResposta — WhatsApp IA',
			description: 'Atendimento inteligente 24/7 no WhatsApp com IA integrada.',
			tips: [
				'💬 IA atende, qualifica e converte leads',
				'🔗 Integrado com vendas e prévias do sistema',
			],
		},
		{
			id: 'conversas',
			title: 'Lista de conversas',
			description:
				'Veja todas as conversas ativas, filtre e busque por contato.',
			highlight: 'omni-conversas',
			tips: [
				'🔍 Busque por nome ou número',
				'🏷️ Filtre por status: IA, Humano, Pendente',
				'📌 Fixe conversas importantes',
			],
		},
		{
			id: 'chat',
			title: 'Área de chat',
			description: 'Converse com clientes, envie mídia e acompanhe o contexto.',
			highlight: 'omni-chat',
			tips: [
				'💬 Envie texto, imagens e áudios',
				'🤖 Transfira entre IA e atendente',
				'📋 Veja histórico completo da conversa',
			],
		},
		{
			id: 'menu',
			title: 'Configurações',
			description:
				'Acesse configurações da IA, workflows e reconexão do WhatsApp.',
			highlight: 'omni-menu',
			tips: [
				'⚙️ Configure personalidade da IA',
				'🔄 Recrie workflows se necessário',
				'📱 Reconecte o WhatsApp pelo QR Code',
			],
		},
	],

	'ia-completa': [
		{
			id: 'welcome',
			title: 'IA Completa',
			description:
				'Converse com a IA para gerar artes, prévias, vetores e muito mais.',
			tips: [
				'🤖 Chat especializado em personalização',
				'🖼️ Geração e edição de imagens com IA',
			],
		},
		{
			id: 'nova-conversa',
			title: 'Nova conversa',
			description:
				'Inicie uma nova conversa com a IA para um novo projeto ou tarefa.',
			highlight: 'ia-nova-conversa',
			tips: [
				'➕ Cada conversa mantém seu próprio contexto',
				'📝 Descreva o que precisa: prévia, arte, vetor',
				'💬 A IA lembra de toda a conversa',
			],
		},
		{
			id: 'chat',
			title: 'Área de conversa',
			description:
				'Converse com a IA: peça prévias, gerações de imagem e análises.',
			highlight: 'ia-chat',
			tips: [
				'📷 Envie imagens para edição ou análise',
				'✏️ Peça ajustes na imagem gerada',
				'💾 Salve e exporte resultados',
			],
		},
		{
			id: 'historico',
			title: 'Histórico de conversas',
			description: 'Acesse conversas anteriores na barra lateral.',
			highlight: 'ia-historico',
			tips: [
				'🔍 Busque conversas por título',
				'📋 Retome qualquer conversa anterior',
				'🗑️ Delete conversas que não precisa mais',
			],
		},
	],

	'profissao-laser': [
		{
			id: 'welcome',
			title: 'Profissão Laser',
			description:
				'Plataforma completa de cursos, comunidade e ferramentas para profissionais laser.',
			tips: [
				'🎓 Cursos em vídeo com progresso salvo',
				'👥 Comunidade de profissionais',
			],
		},
		{
			id: 'nav',
			title: 'Navegação',
			description:
				'Use o menu para acessar cursos, alunos, produtos e configurações.',
			highlight: 'pl-nav',
			tips: [
				'📚 Cursos: gerencie conteúdo e aulas',
				'👥 Alunos: acompanhe progresso',
				'🛒 Produtos: gerencie vendas digitais',
			],
		},
		{
			id: 'acoes',
			title: 'Ações rápidas',
			description:
				'Acesse dúvidas, loja e cursos diretamente pela barra superior.',
			highlight: 'pl-acoes',
			tips: [
				'💬 Dúvidas: veja perguntas de alunos',
				'🏪 Ver loja: veja como os alunos enxergam',
				'📚 Ver cursos: acesse o conteúdo publicado',
			],
		},
	],

	'estoque-loja': [
		{
			id: 'welcome',
			title: 'Estoque por Loja',
			description:
				'Controle o estoque individual de cada loja ou ponto de venda.',
			tips: [
				'🏪 Saldo individual por unidade',
				'🔄 Transferências entre lojas',
			],
		},
		{
			id: 'lojas',
			title: 'Selecionar loja',
			description: 'Escolha a loja para visualizar ou gerenciar o estoque.',
			highlight: 'estoque-loja-seletor',
			tips: [
				'🏪 Selecione a loja desejada',
				'📊 Veja saldo e movimentações por loja',
				'🔄 Alterne entre lojas rapidamente',
			],
		},
		{
			id: 'movimentacoes',
			title: 'Movimentações',
			description: 'Registre entradas, saídas e transferências entre lojas.',
			highlight: 'estoque-loja-movimentacoes',
			tips: [
				'📥 Registre entradas de produtos',
				'📤 Registre saídas e baixas',
				'🔄 Transfira entre lojas com rastreabilidade',
			],
		},
	],

	'editor-canva': [
		{
			id: 'welcome',
			title: 'Editor de Prévia',
			description:
				'Edite artes, logos e prévias diretamente no navegador. Use o tutorial interativo do editor para um guia passo a passo.',
			tips: [
				'🎨 O editor tem seu próprio tutorial detalhado',
				'🎓 Clique no ícone de chapéu no topo do editor',
				'📷 Upload de produto + logo para prévia',
			],
		},
	],
};

export function getModuleTutorialSteps(moduleId: string): ModuleTutorialStep[] {
	return MODULE_TUTORIAL_STEPS[moduleId] ?? [];
}
