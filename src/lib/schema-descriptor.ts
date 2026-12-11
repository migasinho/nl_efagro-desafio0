// ============================================================
// Schema Descriptor — Descricao tipada do Prisma schema
// Usado pelo sistema de validacao dev-only para comparar
// o schema esperado com o banco de dados real.
// ============================================================

export interface FieldDescriptor {
	prismaName: string;
	columnName: string;
	pgType: string; // tipo esperado no udt_name do information_schema
	nullable: boolean;
	hasDefault: boolean;
}

export interface IndexDescriptor {
	columns: string[];
	unique: boolean;
}

export interface RelationDescriptor {
	column: string;
	targetTable: string;
	targetColumn: string;
	onDelete: string;
}

export interface ModelDescriptor {
	prismaName: string;
	tableName: string;
	fields: FieldDescriptor[];
	indexes: IndexDescriptor[];
	relations: RelationDescriptor[];
}

export interface EnumDescriptor {
	name: string;
	values: string[];
}

export interface SchemaDescriptor {
	models: ModelDescriptor[];
	enums: EnumDescriptor[];
}

// Helper: field comuns
function textField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'text',
		nullable,
		hasDefault,
	};
}
function textFieldMapped(
	prismaName: string,
	columnName: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return { prismaName, columnName, pgType: 'text', nullable, hasDefault };
}
function intField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'int4',
		nullable,
		hasDefault,
	};
}
function floatField(name: string, nullable = false): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'float8',
		nullable,
		hasDefault: false,
	};
}
function decimalField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'numeric',
		nullable,
		hasDefault,
	};
}
function boolField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'bool',
		nullable,
		hasDefault,
	};
}
function dateField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'timestamp',
		nullable,
		hasDefault,
	};
}
function dateFieldMapped(
	prismaName: string,
	columnName: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return { prismaName, columnName, pgType: 'timestamp', nullable, hasDefault };
}
function jsonField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: 'jsonb',
		nullable,
		hasDefault,
	};
}
function textArrayField(
	name: string,
	nullable = false,
	hasDefault = false,
): FieldDescriptor {
	return {
		prismaName: name,
		columnName: name,
		pgType: '_text',
		nullable,
		hasDefault,
	};
}

export const SCHEMA: SchemaDescriptor = {
	enums: [{ name: 'PlanType', values: ['PRATA', 'OURO', 'PLATINA'] }],
	models: [
		// ============ Company ============
		{
			prismaName: 'Company',
			tableName: 'Company',
			fields: [
				textField('id'),
				textField('name'),
				textField('status', false, true),
				{
					prismaName: 'plan',
					columnName: 'plan',
					pgType: 'PlanType',
					nullable: false,
					hasDefault: true,
				},
				textField('payment_status', true),
				dateField('start_plan', true),
				dateField('end_plan', true),
				textField('method_payment', true),
				textField('password_action', true),
				boolField('password_action_ativa', true, true),
				boolField('profissao_laser', true, true),
				boolField('only_profissao', true, true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [],
			relations: [],
		},

		// ============ loginUser ============
		{
			prismaName: 'loginUser',
			tableName: 'loginUser',
			fields: [
				textField('id'),
				textField('nome'),
				textField('email'),
				textField('cargo'),
				textField('senha'),
				boolField('ativo'),
				dateField('dataCriacao', true),
			],
			indexes: [{ columns: ['email'], unique: true }],
			relations: [],
		},

		// ============ Banco_Previas ============
		{
			prismaName: 'Banco_Previas',
			tableName: 'Banco_Previas',
			fields: [
				textField('id'),
				textField('nome_produto'),
				textField('imagem'),
				textField('categoria'),
				textField('tipo_imagem'),
			],
			indexes: [],
			relations: [],
		},

		// ============ User_System ============
		{
			prismaName: 'User_System',
			tableName: 'User_System',
			fields: [
				textField('id'),
				textField('email'),
				textField('nome'),
				textField('cargo'),
				textField('senha'),
				boolField('ativo'),
				dateField('data_criacao', true),
				dateField('data_edicao', true),
				jsonField('permissoes'),
				textField('janelaAcessoInicio', true),
				textField('janelaAcessoFim', true),
				dateField('bloqueadoAte', true),
				boolField('forcarLogout', true, true),
				textField('email_pessoal', true),
				boolField('email_notificacoes', true, true),
				boolField('email_notificacoes_pagamentos', true, true),
				jsonField('preferencias_sidebar', true),
				textField('companyId', true),
			],
			indexes: [
				{ columns: ['email'], unique: true },
				{ columns: ['companyId'], unique: false },
			],
			relations: [
				{
					column: 'companyId',
					targetTable: 'Company',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ ProdutoVariante ============
		{
			prismaName: 'ProdutoVariante',
			tableName: 'ProdutoVariante',
			fields: [
				textField('id'),
				textField('cor'),
				intField('quantidade'),
				textField('image', true),
				textField('sku', true),
				textField('productId'),
				floatField('custo_materia', true),
			],
			indexes: [],
			relations: [
				{
					column: 'productId',
					targetTable: 'Produto',
					targetColumn: 'id_produt',
					onDelete: 'RESTRICT',
				},
			],
		},

		// ============ Produto ============
		{
			prismaName: 'Produto',
			tableName: 'Produto',
			fields: [
				textFieldMapped('id', 'id_produt'),
				textField('nome'),
				textField('categoria', true),
				floatField('preco', true),
				textField('fornecedor', true),
				dateField('data_entrada', true),
				textField('image', true),
			],
			indexes: [],
			relations: [],
		},

		// ============ PrecoPorQuantidade ============
		{
			prismaName: 'PrecoPorQuantidade',
			tableName: 'PrecoPorQuantidade',
			fields: [
				textField('id'),
				textField('produtoId'),
				intField('quantidadeMin'),
				intField('quantidadeMax', true),
				floatField('preco'),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [
				{ columns: ['produtoId'], unique: false },
				{ columns: ['quantidadeMin'], unique: false },
			],
			relations: [
				{
					column: 'produtoId',
					targetTable: 'Produto',
					targetColumn: 'id_produt',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ Pedido ============
		{
			prismaName: 'Pedido',
			tableName: 'Pedido',
			fields: [
				textFieldMapped('id', 'pedido_id'),
				textField('identificador', true),
				dateField('data_pedido'),
				dateField('data_conclusao', true),
				dateField('data_edicao', true),
				textField('status'),
				decimalField('total'),
				decimalField('total_custo', true),
				textArrayField('logo'),
				textArrayField('logo_raw'),
				jsonField('item'),
				jsonField('cliente_infos'),
				textField('statusPagamento', true),
				textField('etiqueta', true),
				textField('descricao', true),
				textArrayField('nomesLista', false, true),
				textArrayField('previas', false, true),
				textArrayField('arquivos', false, true),
				textField('ParametroVenda', true),
				boolField('impressao_etiqueta', true),
				textField('criadoPor', true),
				textField('vendidoPor', true),
				jsonField('metricas', true),
				decimalField('total_bruto', true),
				textField('realizado_por', true),
				textField('tipo_maquina', true),
				decimalField('custo_dtf_UV', true),
				textField('editado_por', true),
				textField('editado_acao', true),
				boolField('pedido_futuro', true, true),
				boolField('pedido_anotacao', true, true),
				textField('resumo_atendimento', true),
				textField('status_atendimento', true),
				textField('link_conversa', true),
				dateField('data_entrega', true),
				textField('externalReference', true),
				textField('codigo_barras', true),
				boolField('bipado', true, true),
				dateField('data_bipagem', true),
				textField('bipado_por', true),
			],
			indexes: [
				{ columns: ['identificador'], unique: true },
				{ columns: ['externalReference'], unique: true },
				{ columns: ['bipado'], unique: false },
				{ columns: ['codigo_barras'], unique: false },
			],
			relations: [],
		},

		// ============ CheckoutPendente ============
		{
			prismaName: 'CheckoutPendente',
			tableName: 'CheckoutPendente',
			fields: [
				textField('id'),
				jsonField('item'),
				jsonField('cliente_infos'),
				decimalField('total'),
				decimalField('total_custo', true),
				jsonField('metricas', true),
				textField('stripe_session_id', true),
				textField('status', false, true),
				dateField('data_criacao', false, true),
				dateField('data_abandonado', true),
			],
			indexes: [
				{ columns: ['stripe_session_id'], unique: true },
				{ columns: ['status'], unique: false },
				{ columns: ['data_criacao'], unique: false },
			],
			relations: [],
		},

		// ============ Perdas ============
		{
			prismaName: 'Perdas',
			tableName: 'Perdas',
			fields: [
				textFieldMapped('id', 'perda_id'),
				textField('produtoId'),
				intField('quantidade'),
				textField('image'),
				textField('motivo'),
				textField('responsavel'),
				dateField('dataPerda'),
				textField('descricao'),
				decimalField('valorTotal'),
			],
			indexes: [],
			relations: [],
		},

		// ============ Custos ============
		{
			prismaName: 'Custos',
			tableName: 'Custos',
			fields: [
				textFieldMapped('id', 'custo_id'),
				textField('categoria'),
				textField('subcategoria'),
				textField('descricao'),
				decimalField('valor'),
				dateField('dataVencimento'),
				dateField('dataPagamento', true),
				textField('status'),
				textField('fornecedor'),
				textField('observacoes'),
				boolField('recorrente'),
				textField('centroCusto'),
			],
			indexes: [],
			relations: [],
		},

		// ============ Banco ============
		{
			prismaName: 'Banco',
			tableName: 'Banco',
			fields: [
				textField('id'),
				textField('nome'),
				textField('agencia'),
				textField('conta'),
				textField('tipo'),
				decimalField('saldoInicial', false, true),
				boolField('ativo', false, true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [],
			relations: [],
		},

		// ============ PagamentoAgendado ============
		{
			prismaName: 'PagamentoAgendado',
			tableName: 'PagamentoAgendado',
			fields: [
				textField('id'),
				textField('descricao'),
				textField('favorecido'),
				decimalField('valor'),
				dateField('dataVencimento'),
				textField('status', false, true),
				textField('metodo', true),
				textField('bancoId', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [{ columns: ['bancoId'], unique: false }],
			relations: [
				{
					column: 'bancoId',
					targetTable: 'Banco',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ Transacoes ============
		{
			prismaName: 'Transacoes',
			tableName: 'Transacoes',
			fields: [
				textField('id'),
				intField('tipo'),
				intField('categoria'),
				textField('descricao', true),
				intField('metodo'),
				intField('status'),
				decimalField('valor'),
				dateField('criado', false, true),
				textField('bancoId', true),
			],
			indexes: [{ columns: ['bancoId'], unique: false }],
			relations: [
				{
					column: 'bancoId',
					targetTable: 'Banco',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ PagamentoFornecedor ============
		{
			prismaName: 'PagamentoFornecedor',
			tableName: 'PagamentoFornecedor',
			fields: [
				textField('id'),
				textField('fornecedor'),
				textField('descricao', true),
				decimalField('valor'),
				dateField('dataPagamento'),
				textField('metodo'),
				textField('bancoId', true),
				textField('comprovante', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [{ columns: ['bancoId'], unique: false }],
			relations: [
				{
					column: 'bancoId',
					targetTable: 'Banco',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ ChatMensagem ============
		{
			prismaName: 'ChatMensagem',
			tableName: 'ChatMensagem',
			fields: [
				textField('id'),
				textField('remetenteId'),
				textField('destinatarioId'),
				textField('conteudo'),
				boolField('lida', false, true),
				jsonField('arquivo', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [
				{ columns: ['remetenteId'], unique: false },
				{ columns: ['destinatarioId'], unique: false },
				{ columns: ['createdAt'], unique: false },
			],
			relations: [],
		},

		// ============ ChatStatus ============
		{
			prismaName: 'ChatStatus',
			tableName: 'ChatStatus',
			fields: [
				textField('id'),
				textField('userId'),
				textField('status', false, true),
				dateField('ultimoAcesso', false, true),
				dateField('updatedAt'),
			],
			indexes: [{ columns: ['userId'], unique: true }],
			relations: [],
		},

		// ============ OmniContact ============
		{
			prismaName: 'OmniContact',
			tableName: 'OmniContact',
			fields: [
				textField('id'),
				textField('name', true),
				textField('pushName', true),
				textField('profilePicUrl', true),
				textField('instanceId', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [{ columns: ['instanceId'], unique: false }],
			relations: [
				{
					column: 'instanceId',
					targetTable: 'OmniInstance',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ OmniChat ============
		{
			prismaName: 'OmniChat',
			tableName: 'OmniChat',
			fields: [
				textField('id'),
				textField('contactId'),
				textField('lastMessage', true),
				dateField('lastMessageTime', true),
				intField('unreadCount', false, true),
				textField('assignedTo', true),
				textField('userId', true),
				boolField('isPinned', false, true),
				boolField('isArchived', false, true),
				textField('status', false, true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
				textField('lead_step', true),
			],
			indexes: [
				{ columns: ['contactId'], unique: false },
				{ columns: ['userId'], unique: false },
				{ columns: ['lastMessageTime'], unique: false },
			],
			relations: [
				{
					column: 'contactId',
					targetTable: 'OmniContact',
					targetColumn: 'id',
					onDelete: 'RESTRICT',
				},
			],
		},

		// ============ OmniMessage ============
		{
			prismaName: 'OmniMessage',
			tableName: 'OmniMessage',
			fields: [
				textField('id'),
				textField('chatId'),
				textField('messageId', true),
				textField('sender'),
				textField('senderJid'),
				textField('content', true),
				textField('mediaUrl', true),
				textField('mediaType', true),
				textField('fileName', true),
				textField('caption', true),
				jsonField('quotedMsg', true),
				textField('status', false, true),
				boolField('isFromMe', false, true),
				dateField('timestamp'),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [
				{ columns: ['messageId'], unique: true },
				{ columns: ['chatId'], unique: false },
				{ columns: ['timestamp'], unique: false },
			],
			relations: [
				{
					column: 'chatId',
					targetTable: 'OmniChat',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ OmniInstance ============
		{
			prismaName: 'OmniInstance',
			tableName: 'OmniInstance',
			fields: [
				textField('id'),
				textField('instanceName'),
				textField('status', false, true),
				textField('qrCode', true),
				textField('phoneNumber', true),
				textField('profileName', true),
				textField('webhookUrl', true),
				textField('apiKey', true),
				textField('zapiInstanceId', true),
				textField('zapiInstanceToken', true),
				textField('companyId', true),
				textField('n8nFolderId', true),
				jsonField('n8nWorkflowIds', true),
				textField('setupStatus', false, true),
				textField('setupError', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
				boolField('is_active', false, true),
			],
			indexes: [{ columns: ['instanceName'], unique: true }],
			relations: [
				{
					column: 'companyId',
					targetTable: 'Company',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ ConfiguracaoLoja ============
		{
			prismaName: 'ConfiguracaoLoja',
			tableName: 'ConfiguracaoLoja',
			fields: [
				textField('id'),
				textField('nomeExibicao', false, true),
				textField('slogan', true),
				textField('descricao', true),
				textField('logoUrl', true),
				textField('logoUrlWhite', true),
				textField('faviconUrl', true),
				textField('corPrimaria', false, true),
				textField('corSecundaria', false, true),
				textField('corAcento', false, true),
				textField('corTexto', false, true),
				textField('corTextoClaro', false, true),
				textField('corFundo', false, true),
				textField('corFundoSecundario', false, true),
				textField('corHeader', false, true),
				textField('corHeaderTexto', false, true),
				textField('corFooter', false, true),
				textField('corFooterTexto', false, true),
				textField('topBarTexto', true, true),
				boolField('topBarAtiva', false, true),
				textField('topBarCorFundo', false, true),
				textField('topBarCorTexto', false, true),
				jsonField('banners', false, true),
				boolField('mostrarBestSellers', false, true),
				boolField('mostrarCategorias', false, true),
				boolField('mostrarTestimonials', false, true),
				boolField('mostrarInstagram', false, true),
				boolField('mostrarNewsletter', false, true),
				textField('instagramUrl', true),
				textField('instagramHandle', true),
				textField('facebookUrl', true),
				textField('youtubeUrl', true),
				textField('twitterUrl', true),
				textField('tiktokUrl', true),
				textField('whatsappNumero', true),
				textField('linkedinUrl', true),
				textField('telefone', true),
				textField('email', true),
				textField('endereco', true),
				textField('horarioAtendimento', true),
				textField('sobreNos', true),
				textField('politicaPrivacidade', true),
				textField('termosUso', true),
				textField('politicaTrocas', true),
				textField('metaTitle', true),
				textField('metaDescription', true),
				textField('metaKeywords', true),
				boolField('mostrarPrecoOriginal', false, true),
				boolField('mostrarDesconto', false, true),
				boolField('mostrarParcelamento', false, true),
				intField('quantidadeParcelasSemJuros', false, true),
				boolField('faixaPromoAtiva', false, true),
				textField('faixaPromoTexto', true, true),
				textField('faixaPromoCorFundo', false, true),
				textField('faixaPromoCorTexto', false, true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [],
			relations: [],
		},

		// ============ Loja ============
		{
			prismaName: 'Loja',
			tableName: 'Loja',
			fields: [
				textField('id'),
				textField('nome'),
				textField('codigo'),
				textField('endereco', true),
				textField('responsavel', true),
				textField('telefone', true),
				boolField('ativo', false, true),
				intField('nivelAlertaBaixo', false, true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [
				{ columns: ['codigo'], unique: true },
				{ columns: ['ativo'], unique: false },
			],
			relations: [],
		},

		// ============ EstoqueLoja ============
		{
			prismaName: 'EstoqueLoja',
			tableName: 'EstoqueLoja',
			fields: [
				textField('id'),
				textField('lojaId'),
				textField('produtoId'),
				textField('produtoNome'),
				textField('produtoCodigo', true),
				textField('categoria', true),
				intField('quantidade', false, true),
				intField('quantidadeMin', false, true),
				textField('unidade', false, true),
				textField('observacoes', true),
				dateField('createdAt', false, true),
				dateField('updatedAt'),
			],
			indexes: [
				{ columns: ['lojaId', 'produtoId'], unique: true },
				{ columns: ['lojaId'], unique: false },
				{ columns: ['produtoId'], unique: false },
				{ columns: ['produtoNome'], unique: false },
				{ columns: ['quantidade'], unique: false },
			],
			relations: [
				{
					column: 'lojaId',
					targetTable: 'Loja',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
				{
					column: 'produtoId',
					targetTable: 'Produto',
					targetColumn: 'id_produt',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ ArquivoEstoqueLoja ============
		{
			prismaName: 'ArquivoEstoqueLoja',
			tableName: 'ArquivoEstoqueLoja',
			fields: [
				textField('id'),
				textField('lojaId'),
				textField('nome'),
				textField('url'),
				textField('tipo'),
				intField('tamanho', true),
				textField('descricao', true),
				textField('uploadedBy', true),
				dateField('createdAt', false, true),
			],
			indexes: [
				{ columns: ['lojaId'], unique: false },
				{ columns: ['createdAt'], unique: false },
			],
			relations: [
				{
					column: 'lojaId',
					targetTable: 'Loja',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ MovimentacaoEstoqueLoja ============
		{
			prismaName: 'MovimentacaoEstoqueLoja',
			tableName: 'MovimentacaoEstoqueLoja',
			fields: [
				textField('id'),
				textField('lojaId'),
				textField('produtoNome'),
				textField('tipo'),
				intField('quantidade'),
				intField('quantidadeAntes', false, true),
				intField('quantidadeDepois', false, true),
				textField('motivo', true),
				textField('pedidoId', true),
				textField('responsavel', true),
				dateField('createdAt', false, true),
			],
			indexes: [
				{ columns: ['lojaId'], unique: false },
				{ columns: ['produtoNome'], unique: false },
				{ columns: ['tipo'], unique: false },
				{ columns: ['createdAt'], unique: false },
				{ columns: ['pedidoId'], unique: false },
			],
			relations: [
				{
					column: 'lojaId',
					targetTable: 'Loja',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ IAChat ============
		{
			prismaName: 'IAChat',
			tableName: 'IAChat',
			fields: [
				textField('id'),
				textFieldMapped('userId', 'user_id'),
				textField('title', false, true),
				dateFieldMapped('createdAt', 'created_at', false, true),
				dateFieldMapped('updatedAt', 'updated_at', false, true),
				jsonField('metadata', true, true),
				{
					prismaName: 'isArchived',
					columnName: 'is_archived',
					pgType: 'bool',
					nullable: false,
					hasDefault: true,
				},
			],
			indexes: [
				{ columns: ['user_id'], unique: false },
				{ columns: ['updated_at'], unique: false },
			],
			relations: [
				{
					column: 'user_id',
					targetTable: 'User_System',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ IAMessage ============
		{
			prismaName: 'IAMessage',
			tableName: 'IAMessage',
			fields: [
				textField('id'),
				textFieldMapped('chatId', 'chat_id'),
				textField('role'),
				textField('content'),
				jsonField('attachments', true, true),
				jsonField('metadata', true, true),
				dateFieldMapped('createdAt', 'created_at', false, true),
				{
					prismaName: 'sequenceOrder',
					columnName: 'sequence_order',
					pgType: 'int4',
					nullable: false,
					hasDefault: false,
				},
			],
			indexes: [
				{ columns: ['chat_id'], unique: false },
				{ columns: ['chat_id', 'sequence_order'], unique: false },
			],
			relations: [
				{
					column: 'chat_id',
					targetTable: 'IAChat',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ DadosFiscaisEmpresa ============
		{
			prismaName: 'DadosFiscaisEmpresa',
			tableName: 'DadosFiscaisEmpresa',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('razao_social', false, true),
				textField('nome_fantasia', false, true),
				textField('cnpj', false, true),
				textField('inscricao_estadual', false, true),
				textField('inscricao_municipal', true),
				intField('codigo_regime_tributario', false, true),
				textField('logradouro', false, true),
				textField('numero', false, true),
				textField('complemento', true),
				textField('bairro', false, true),
				textField('municipio', false, true),
				textField('uf', false, true),
				textField('cep', false, true),
				textField('codigo_municipio', true),
				textField('codigo_pais', true, true),
				textField('telefone', true),
				textField('email', true),
				intField('ambiente', false, true),
				intField('serie', false, true),
				intField('numero_nota_atual', false, true),
				textField('tipo_certificado', true),
				textField('certificado_url', true),
				textField('senha_certificado', true),
				dateField('validade_certificado', true),
				textField('serial_number_certificado', true),
				textField('csc_id', true),
				textField('csc_token', true),
				textField('modelo_documento', true, true),
				textField('id_enotas', true),
				boolField('emissao_nfe_ativa', false, true),
				boolField('ativo', false, true),
				dateField('created_at', false, true),
				dateField('updated_at', false, true),
			],
			indexes: [{ columns: ['company_id'], unique: false }],
			relations: [],
		},

		// ============ ConfiguracaoFiscal ============
		{
			prismaName: 'ConfiguracaoFiscal',
			tableName: 'ConfiguracaoFiscal',
			fields: [
				textField('id'),
				textField('company_id'),
				intField('tipo_emissao', false, true),
				intField('forma_pagamento_padrao', false, true),
				intField('tipo_impressao', false, true),
				textField('ncm_padrao', true),
				intField('cfop_saida_estado', true),
				intField('cfop_saida_fora_estado', true),
				intField('cfop_entrada_estado', true),
				intField('cfop_entrada_fora_estado', true),
				decimalField('aliquota_icms_padrao', true),
				decimalField('aliquota_ipi_padrao', true),
				decimalField('aliquota_pis_padrao', true),
				decimalField('aliquota_cofins_padrao', true),
				textField('icms_situacao_tributaria', true),
				intField('icms_origem', true),
				textField('pis_situacao_tributaria', true),
				textField('cofins_situacao_tributaria', true),
				decimalField('percentual_aproximado_tributos', true),
				textField('ibs_cbs_classificacao', true),
				boolField('backup_automatico', true, true),
				intField('dias_retencao_backup', true),
				textField('observacoes', true),
				dateField('created_at', false, true),
				dateField('updated_at', false, true),
			],
			indexes: [{ columns: ['company_id'], unique: true }],
			relations: [],
		},

		// ============ PadraoFiscal ============
		{
			prismaName: 'PadraoFiscal',
			tableName: 'PadraoFiscal',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('nome', false, true),
				textField('ncm_padrao', true),
				intField('cfop_saida_estado', true),
				intField('cfop_saida_fora_estado', true),
				intField('cfop_entrada_estado', true),
				intField('cfop_entrada_fora_estado', true),
				boolField('principal', false, true),
				intField('ordem', false, true),
				dateField('created_at', false, true),
				dateField('updated_at', false, true),
			],
			indexes: [{ columns: ['company_id'], unique: false }],
			relations: [],
		},

		// ============ NfeEmitida ============
		{
			prismaName: 'NfeEmitida',
			tableName: 'NfeEmitida',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('pedido_id', true),
				textField('tipo_operacao'),
				textField('chave_acesso', true),
				intField('numero'),
				intField('serie'),
				textField('xml_url', true),
				textField('pdf_url', true),
				dateField('data_emissao', false, true),
				textField('id_enotas', true),
				textField('status', false, true),
				textField('protocolo', true),
				textField('motivo_cancelamento', true),
				dateField('data_cancelamento', true),
				decimalField('valor_total', true),
				textField('nome_cliente', true),
				dateField('created_at', false, true),
				dateField('updated_at', false, true),
			],
			indexes: [
				{ columns: ['company_id'], unique: false },
				{ columns: ['pedido_id'], unique: false },
				{ columns: ['data_emissao'], unique: false },
			],
			relations: [
				{
					column: 'pedido_id',
					targetTable: 'Pedido',
					targetColumn: 'pedido_id',
					onDelete: 'SET NULL',
				},
			],
		},

		// ============ CartaCorrecao ============
		{
			prismaName: 'CartaCorrecao',
			tableName: 'CartaCorrecao',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('nfe_emitida_id'),
				textField('id_enotas', true),
				intField('sequencia', false, true),
				textField('texto_correcao'),
				textField('status', false, true),
				textField('protocolo', true),
				dateField('data_evento', true),
				textField('xml_url', true),
				dateField('created_at', false, true),
			],
			indexes: [{ columns: ['nfe_emitida_id'], unique: false }],
			relations: [
				{
					column: 'nfe_emitida_id',
					targetTable: 'NfeEmitida',
					targetColumn: 'id',
					onDelete: 'CASCADE',
				},
			],
		},

		// ============ Inutilizacao ============
		{
			prismaName: 'Inutilizacao',
			tableName: 'Inutilizacao',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('id_enotas', true),
				intField('serie'),
				intField('numero_inicial'),
				intField('numero_final'),
				textField('justificativa'),
				textField('status', false, true),
				textField('protocolo', true),
				textField('xml_url', true),
				intField('ano'),
				dateField('data_evento', true),
				dateField('created_at', false, true),
			],
			indexes: [{ columns: ['company_id'], unique: false }],
			relations: [],
		},

		// ============ NfeLog ============
		{
			prismaName: 'NfeLog',
			tableName: 'NfeLog',
			fields: [
				textField('id'),
				textField('company_id'),
				textField('nfe_emitida_id', true),
				textField('acao'),
				intField('status_code', true),
				textField('erro_codigo', true),
				textField('erro_mensagem', true),
				textField('payload_enviado', true),
				textField('resposta_enotas', true),
				dateField('created_at', false, true),
			],
			indexes: [
				{ columns: ['company_id'], unique: false },
				{ columns: ['nfe_emitida_id'], unique: false },
			],
			relations: [
				{
					column: 'nfe_emitida_id',
					targetTable: 'NfeEmitida',
					targetColumn: 'id',
					onDelete: 'SET NULL',
				},
			],
		},
	],
};
