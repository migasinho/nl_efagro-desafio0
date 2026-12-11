-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('PRATA', 'OURO', 'PLATINA');

-- CreateEnum
CREATE TYPE "LoteStatus" AS ENUM ('RECEBIDO', 'EM_BENEFICIAMENTO', 'BENEFICIADO', 'ENCERRADO');

-- CreateEnum
CREATE TYPE "VendaStatus" AS ENUM ('RASCUNHO', 'DESPACHADA', 'FATURADA_PARCIAL', 'FATURADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "FaturaStatus" AS ENUM ('RASCUNHO', 'EMITIDA', 'PAGA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "ContaReceberStatus" AS ENUM ('ABERTA', 'PARCIAL', 'PAGA', 'VENCIDA');

-- CreateEnum
CREATE TYPE "CamadaEstoque" AS ENUM ('BRUTO', 'BENEFICIADO');

-- CreateEnum
CREATE TYPE "TipoMovimento" AS ENUM ('ENTRADA_COMPRA', 'BENEF_SAIDA_BRUTO', 'BENEF_ENTRADA_LIQ', 'SAIDA_VENDA', 'PERDA', 'AJUSTE', 'DEVOLUCAO');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "plan" "PlanType" NOT NULL DEFAULT 'PRATA',
    "payment_status" TEXT,
    "start_plan" TIMESTAMP(3),
    "end_plan" TIMESTAMP(3),
    "method_payment" TEXT,
    "password_action" TEXT,
    "password_action_ativa" BOOLEAN DEFAULT false,
    "profissao_laser" BOOLEAN DEFAULT false,
    "only_profissao" BOOLEAN DEFAULT false,
    "accessEcommerce" BOOLEAN DEFAULT false,
    "segmento" TEXT,
    "onboarding_data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User_System" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL,
    "data_criacao" TIMESTAMP(3),
    "data_edicao" TIMESTAMP(3),
    "permissoes" JSONB NOT NULL,
    "janelaAcessoInicio" TEXT,
    "janelaAcessoFim" TEXT,
    "bloqueadoAte" TIMESTAMP(3),
    "forcarLogout" BOOLEAN DEFAULT false,
    "email_pessoal" TEXT,
    "email_notificacoes" BOOLEAN DEFAULT false,
    "email_notificacoes_pagamentos" BOOLEAN DEFAULT false,
    "preferencias_sidebar" JSONB,
    "companyId" TEXT,

    CONSTRAINT "User_System_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Custos" (
    "custo_id" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "subcategoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(65,30) NOT NULL,
    "dataVencimento" TIMESTAMP(3) NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "fornecedor" TEXT NOT NULL,
    "observacoes" TEXT NOT NULL,
    "recorrente" BOOLEAN NOT NULL,
    "centroCusto" TEXT NOT NULL,

    CONSTRAINT "Custos_pkey" PRIMARY KEY ("custo_id")
);

-- CreateTable
CREATE TABLE "Banco" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "agencia" TEXT NOT NULL,
    "conta" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "saldoInicial" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PagamentoAgendado" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "favorecido" TEXT NOT NULL,
    "valor" DECIMAL(65,30) NOT NULL,
    "dataVencimento" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'agendado',
    "metodo" TEXT,
    "bancoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PagamentoAgendado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transacoes" (
    "id" TEXT NOT NULL,
    "tipo" INTEGER NOT NULL,
    "categoria" INTEGER NOT NULL,
    "descricao" TEXT,
    "metodo" INTEGER NOT NULL,
    "status" INTEGER NOT NULL,
    "valor" DECIMAL(65,30) NOT NULL,
    "criado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bancoId" TEXT,

    CONSTRAINT "Transacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PagamentoFornecedor" (
    "id" TEXT NOT NULL,
    "fornecedor" TEXT NOT NULL,
    "descricao" TEXT,
    "valor" DECIMAL(65,30) NOT NULL,
    "dataPagamento" TIMESTAMP(3) NOT NULL,
    "metodo" TEXT NOT NULL,
    "bancoId" TEXT,
    "comprovante" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PagamentoFornecedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMensagem" (
    "id" TEXT NOT NULL,
    "remetenteId" TEXT NOT NULL,
    "destinatarioId" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    "arquivo" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatMensagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatStatus" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'offline',
    "ultimoAcesso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OmniContact" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "pushName" TEXT,
    "profilePicUrl" TEXT,
    "instanceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OmniContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OmniChat" (
    "id" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "lastMessage" TEXT,
    "lastMessageTime" TIMESTAMP(3),
    "unreadCount" INTEGER NOT NULL DEFAULT 0,
    "assignedTo" TEXT,
    "userId" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lead_step" TEXT,

    CONSTRAINT "OmniChat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OmniMessage" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "messageId" TEXT,
    "sender" TEXT NOT NULL,
    "senderJid" TEXT NOT NULL,
    "content" TEXT,
    "mediaUrl" TEXT,
    "mediaType" TEXT,
    "fileName" TEXT,
    "caption" TEXT,
    "quotedMsg" JSONB,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "isFromMe" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OmniMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OmniInstance" (
    "id" TEXT NOT NULL,
    "instanceName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'disconnected',
    "qrCode" TEXT,
    "phoneNumber" TEXT,
    "profileName" TEXT,
    "webhookUrl" TEXT,
    "apiKey" TEXT,
    "zapiInstanceId" TEXT,
    "zapiInstanceToken" TEXT,
    "companyId" TEXT,
    "n8nFolderId" TEXT,
    "n8nWorkflowIds" JSONB,
    "setupStatus" TEXT NOT NULL DEFAULT 'pending',
    "setupError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "OmniInstance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IAChat" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Nova Conversa',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB DEFAULT '{}',
    "is_archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "IAChat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IAMessage" (
    "id" TEXT NOT NULL,
    "chat_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "attachments" JSONB DEFAULT '[]',
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sequence_order" INTEGER NOT NULL,

    CONSTRAINT "IAMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DadosFiscaisEmpresa" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "razao_social" TEXT NOT NULL DEFAULT '',
    "nome_fantasia" TEXT NOT NULL DEFAULT '',
    "cnpj" TEXT NOT NULL DEFAULT '',
    "inscricao_estadual" TEXT NOT NULL DEFAULT '',
    "inscricao_municipal" TEXT,
    "codigo_regime_tributario" INTEGER NOT NULL DEFAULT 1,
    "logradouro" TEXT NOT NULL DEFAULT '',
    "numero" TEXT NOT NULL DEFAULT '',
    "complemento" TEXT,
    "bairro" TEXT NOT NULL DEFAULT '',
    "municipio" TEXT NOT NULL DEFAULT '',
    "uf" TEXT NOT NULL DEFAULT '',
    "cep" TEXT NOT NULL DEFAULT '',
    "codigo_municipio" TEXT,
    "codigo_pais" TEXT DEFAULT '1058',
    "telefone" TEXT,
    "email" TEXT,
    "ambiente" INTEGER NOT NULL DEFAULT 1,
    "serie" INTEGER NOT NULL DEFAULT 1,
    "numero_nota_atual" INTEGER NOT NULL DEFAULT 1,
    "tipo_certificado" TEXT,
    "certificado_url" TEXT,
    "senha_certificado" TEXT,
    "validade_certificado" TIMESTAMP(3),
    "serial_number_certificado" TEXT,
    "csc_id" TEXT,
    "csc_token" TEXT,
    "modelo_documento" TEXT DEFAULT '55',
    "id_enotas" TEXT,
    "emissao_nfe_ativa" BOOLEAN NOT NULL DEFAULT true,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DadosFiscaisEmpresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoFiscal" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "tipo_emissao" INTEGER NOT NULL DEFAULT 1,
    "forma_pagamento_padrao" INTEGER NOT NULL DEFAULT 99,
    "tipo_impressao" INTEGER NOT NULL DEFAULT 1,
    "ncm_padrao" TEXT,
    "cfop_saida_estado" INTEGER,
    "cfop_saida_fora_estado" INTEGER,
    "cfop_entrada_estado" INTEGER,
    "cfop_entrada_fora_estado" INTEGER,
    "aliquota_icms_padrao" DECIMAL(5,2),
    "aliquota_ipi_padrao" DECIMAL(5,2),
    "aliquota_pis_padrao" DECIMAL(5,2),
    "aliquota_cofins_padrao" DECIMAL(5,2),
    "icms_situacao_tributaria" TEXT,
    "icms_origem" INTEGER,
    "pis_situacao_tributaria" TEXT,
    "cofins_situacao_tributaria" TEXT,
    "percentual_aproximado_tributos" DECIMAL(5,2),
    "ibs_cbs_classificacao" TEXT,
    "backup_automatico" BOOLEAN DEFAULT false,
    "dias_retencao_backup" INTEGER,
    "observacoes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConfiguracaoFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PadraoFiscal" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "nome" TEXT NOT NULL DEFAULT '',
    "ncm_padrao" TEXT,
    "cfop_saida_estado" INTEGER,
    "cfop_saida_fora_estado" INTEGER,
    "cfop_entrada_estado" INTEGER,
    "cfop_entrada_fora_estado" INTEGER,
    "principal" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PadraoFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NfeEmitida" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "tipo_operacao" TEXT NOT NULL,
    "chave_acesso" TEXT,
    "numero" INTEGER NOT NULL,
    "serie" INTEGER NOT NULL,
    "xml_url" TEXT,
    "pdf_url" TEXT,
    "data_emissao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_enotas" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "protocolo" TEXT,
    "motivo_cancelamento" TEXT,
    "data_cancelamento" TIMESTAMP(3),
    "valor_total" DECIMAL(12,2),
    "nome_cliente" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NfeEmitida_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartaCorrecao" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "nfe_emitida_id" TEXT NOT NULL,
    "id_enotas" TEXT,
    "sequencia" INTEGER NOT NULL DEFAULT 1,
    "texto_correcao" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "protocolo" TEXT,
    "data_evento" TIMESTAMP(3),
    "xml_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CartaCorrecao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inutilizacao" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "id_enotas" TEXT,
    "serie" INTEGER NOT NULL,
    "numero_inicial" INTEGER NOT NULL,
    "numero_final" INTEGER NOT NULL,
    "justificativa" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "protocolo" TEXT,
    "xml_url" TEXT,
    "ano" INTEGER NOT NULL,
    "data_evento" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inutilizacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NfeLog" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "nfe_emitida_id" TEXT,
    "acao" TEXT NOT NULL,
    "status_code" INTEGER,
    "erro_codigo" TEXT,
    "erro_mensagem" TEXT,
    "payload_enviado" TEXT,
    "resposta_enotas" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NfeLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "unidadeCompra" TEXT NOT NULL DEFAULT 'caixa',
    "unidadeVenda" TEXT NOT NULL DEFAULT 'kg',
    "fatorConversao" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "estoqueMinimo" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cnpj" TEXT,
    "inscricaoEstadual" TEXT,
    "prazoPagamentoDias" INTEGER NOT NULL DEFAULT 0,
    "cicloFaturamento" TEXT NOT NULL DEFAULT 'avulso',
    "faturaPorRomaneio" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fornecedores" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "documento" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lotes" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "fornecedorId" TEXT,
    "codigo" TEXT,
    "dataRecebimento" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "qtdCaixasRecebidas" DECIMAL(12,3) NOT NULL,
    "fatorConversao" DECIMAL(12,3) NOT NULL,
    "kgBrutoEstimado" DECIMAL(12,3) NOT NULL,
    "kgBeneficiadoTotal" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "kgMermaTotal" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "caixasBeneficiadas" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "status" "LoteStatus" NOT NULL DEFAULT 'RECEBIDO',
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "beneficiamentos" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "caixasProcessadas" DECIMAL(12,3) NOT NULL,
    "kgLiquidoGerado" DECIMAL(12,3) NOT NULL,
    "kgMerma" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "usuarioId" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "beneficiamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimentacoes_estoque" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "loteId" TEXT,
    "camada" "CamadaEstoque" NOT NULL,
    "tipo" "TipoMovimento" NOT NULL,
    "quantidade" DECIMAL(14,3) NOT NULL,
    "unidade" TEXT NOT NULL,
    "origemTipo" TEXT,
    "origemId" TEXT,
    "usuarioId" TEXT,
    "observacao" TEXT,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimentacoes_estoque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendas" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "dataSaida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vendedorId" TEXT,
    "localVenda" TEXT,
    "status" "VendaStatus" NOT NULL DEFAULT 'RASCUNHO',
    "valorEstimado" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "faturaId" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venda_itens" (
    "id" TEXT NOT NULL,
    "vendaId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "loteId" TEXT,
    "qtdKg" DECIMAL(14,3) NOT NULL,
    "precoUnitarioEstimado" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalEstimado" DECIMAL(14,2) NOT NULL DEFAULT 0,

    CONSTRAINT "venda_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faturas" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "periodoInicio" DATE,
    "periodoFim" DATE,
    "dataEmissao" TIMESTAMP(3),
    "status" "FaturaStatus" NOT NULL DEFAULT 'RASCUNHO',
    "numeroNfe" TEXT,
    "chaveNfe" TEXT,
    "enotasId" TEXT,
    "valorTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "vencimento" DATE,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "faturas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fatura_itens" (
    "id" TEXT NOT NULL,
    "faturaId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "vendaItemId" TEXT,
    "qtdKg" DECIMAL(14,3) NOT NULL,
    "precoUnitario" DECIMAL(14,2) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "fatura_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contas_receber" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "faturaId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "vencimento" DATE NOT NULL,
    "status" "ContaReceberStatus" NOT NULL DEFAULT 'ABERTA',
    "valorPago" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "dataPagamento" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contas_receber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_System_email_key" ON "User_System"("email");

-- CreateIndex
CREATE INDEX "User_System_companyId_idx" ON "User_System"("companyId");

-- CreateIndex
CREATE INDEX "PagamentoAgendado_bancoId_idx" ON "PagamentoAgendado"("bancoId");

-- CreateIndex
CREATE INDEX "Transacoes_bancoId_idx" ON "Transacoes"("bancoId");

-- CreateIndex
CREATE INDEX "PagamentoFornecedor_bancoId_idx" ON "PagamentoFornecedor"("bancoId");

-- CreateIndex
CREATE INDEX "ChatMensagem_remetenteId_idx" ON "ChatMensagem"("remetenteId");

-- CreateIndex
CREATE INDEX "ChatMensagem_destinatarioId_idx" ON "ChatMensagem"("destinatarioId");

-- CreateIndex
CREATE INDEX "ChatMensagem_createdAt_idx" ON "ChatMensagem"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChatStatus_userId_key" ON "ChatStatus"("userId");

-- CreateIndex
CREATE INDEX "OmniContact_instanceId_idx" ON "OmniContact"("instanceId");

-- CreateIndex
CREATE INDEX "OmniChat_contactId_idx" ON "OmniChat"("contactId");

-- CreateIndex
CREATE INDEX "OmniChat_userId_idx" ON "OmniChat"("userId");

-- CreateIndex
CREATE INDEX "OmniChat_lastMessageTime_idx" ON "OmniChat"("lastMessageTime");

-- CreateIndex
CREATE UNIQUE INDEX "OmniMessage_messageId_key" ON "OmniMessage"("messageId");

-- CreateIndex
CREATE INDEX "OmniMessage_chatId_idx" ON "OmniMessage"("chatId");

-- CreateIndex
CREATE INDEX "OmniMessage_messageId_idx" ON "OmniMessage"("messageId");

-- CreateIndex
CREATE INDEX "OmniMessage_timestamp_idx" ON "OmniMessage"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "OmniInstance_instanceName_key" ON "OmniInstance"("instanceName");

-- CreateIndex
CREATE INDEX "IAChat_user_id_idx" ON "IAChat"("user_id");

-- CreateIndex
CREATE INDEX "IAChat_updated_at_idx" ON "IAChat"("updated_at" DESC);

-- CreateIndex
CREATE INDEX "IAMessage_chat_id_idx" ON "IAMessage"("chat_id");

-- CreateIndex
CREATE INDEX "IAMessage_chat_id_sequence_order_idx" ON "IAMessage"("chat_id", "sequence_order");

-- CreateIndex
CREATE INDEX "DadosFiscaisEmpresa_company_id_idx" ON "DadosFiscaisEmpresa"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoFiscal_company_id_key" ON "ConfiguracaoFiscal"("company_id");

-- CreateIndex
CREATE INDEX "PadraoFiscal_company_id_idx" ON "PadraoFiscal"("company_id");

-- CreateIndex
CREATE INDEX "NfeEmitida_company_id_idx" ON "NfeEmitida"("company_id");

-- CreateIndex
CREATE INDEX "NfeEmitida_data_emissao_idx" ON "NfeEmitida"("data_emissao" DESC);

-- CreateIndex
CREATE INDEX "CartaCorrecao_nfe_emitida_id_idx" ON "CartaCorrecao"("nfe_emitida_id");

-- CreateIndex
CREATE INDEX "Inutilizacao_company_id_idx" ON "Inutilizacao"("company_id");

-- CreateIndex
CREATE INDEX "NfeLog_company_id_idx" ON "NfeLog"("company_id");

-- CreateIndex
CREATE INDEX "NfeLog_nfe_emitida_id_idx" ON "NfeLog"("nfe_emitida_id");

-- CreateIndex
CREATE INDEX "produtos_companyId_idx" ON "produtos"("companyId");

-- CreateIndex
CREATE INDEX "clientes_companyId_idx" ON "clientes"("companyId");

-- CreateIndex
CREATE INDEX "fornecedores_companyId_idx" ON "fornecedores"("companyId");

-- CreateIndex
CREATE INDEX "lotes_companyId_idx" ON "lotes"("companyId");

-- CreateIndex
CREATE INDEX "lotes_produtoId_idx" ON "lotes"("produtoId");

-- CreateIndex
CREATE INDEX "lotes_status_idx" ON "lotes"("status");

-- CreateIndex
CREATE INDEX "beneficiamentos_companyId_idx" ON "beneficiamentos"("companyId");

-- CreateIndex
CREATE INDEX "beneficiamentos_loteId_idx" ON "beneficiamentos"("loteId");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_companyId_idx" ON "movimentacoes_estoque"("companyId");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_produtoId_camada_idx" ON "movimentacoes_estoque"("produtoId", "camada");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_loteId_idx" ON "movimentacoes_estoque"("loteId");

-- CreateIndex
CREATE INDEX "vendas_companyId_idx" ON "vendas"("companyId");

-- CreateIndex
CREATE INDEX "vendas_clienteId_idx" ON "vendas"("clienteId");

-- CreateIndex
CREATE INDEX "vendas_status_idx" ON "vendas"("status");

-- CreateIndex
CREATE INDEX "venda_itens_vendaId_idx" ON "venda_itens"("vendaId");

-- CreateIndex
CREATE INDEX "faturas_companyId_idx" ON "faturas"("companyId");

-- CreateIndex
CREATE INDEX "faturas_clienteId_idx" ON "faturas"("clienteId");

-- CreateIndex
CREATE INDEX "fatura_itens_faturaId_idx" ON "fatura_itens"("faturaId");

-- CreateIndex
CREATE INDEX "contas_receber_companyId_idx" ON "contas_receber"("companyId");

-- CreateIndex
CREATE INDEX "contas_receber_faturaId_idx" ON "contas_receber"("faturaId");

-- CreateIndex
CREATE INDEX "contas_receber_status_idx" ON "contas_receber"("status");

-- AddForeignKey
ALTER TABLE "User_System" ADD CONSTRAINT "User_System_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PagamentoAgendado" ADD CONSTRAINT "PagamentoAgendado_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacoes" ADD CONSTRAINT "Transacoes_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PagamentoFornecedor" ADD CONSTRAINT "PagamentoFornecedor_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OmniContact" ADD CONSTRAINT "OmniContact_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "OmniInstance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OmniChat" ADD CONSTRAINT "OmniChat_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "OmniContact"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OmniMessage" ADD CONSTRAINT "OmniMessage_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "OmniChat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OmniInstance" ADD CONSTRAINT "OmniInstance_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IAChat" ADD CONSTRAINT "IAChat_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User_System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IAMessage" ADD CONSTRAINT "IAMessage_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "IAChat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartaCorrecao" ADD CONSTRAINT "CartaCorrecao_nfe_emitida_id_fkey" FOREIGN KEY ("nfe_emitida_id") REFERENCES "NfeEmitida"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NfeLog" ADD CONSTRAINT "NfeLog_nfe_emitida_id_fkey" FOREIGN KEY ("nfe_emitida_id") REFERENCES "NfeEmitida"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "beneficiamentos" ADD CONSTRAINT "beneficiamentos_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendas" ADD CONSTRAINT "vendas_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendas" ADD CONSTRAINT "vendas_faturaId_fkey" FOREIGN KEY ("faturaId") REFERENCES "faturas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_vendaId_fkey" FOREIGN KEY ("vendaId") REFERENCES "vendas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faturas" ADD CONSTRAINT "faturas_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fatura_itens" ADD CONSTRAINT "fatura_itens_faturaId_fkey" FOREIGN KEY ("faturaId") REFERENCES "faturas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fatura_itens" ADD CONSTRAINT "fatura_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fatura_itens" ADD CONSTRAINT "fatura_itens_vendaItemId_fkey" FOREIGN KEY ("vendaItemId") REFERENCES "venda_itens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contas_receber" ADD CONSTRAINT "contas_receber_faturaId_fkey" FOREIGN KEY ("faturaId") REFERENCES "faturas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- View de saldo de estoque em tempo real (fonte da verdade: ledger movimentacoes_estoque)
-- saldo por produto e camada (BRUTO em caixas, BENEFICIADO em kg) = soma das movimentações.
CREATE VIEW "vw_estoque_atual" AS
SELECT
  m."companyId" AS "companyId",
  m."produtoId" AS "produtoId",
  m."camada"    AS "camada",
  COALESCE(SUM(m."quantidade"), 0) AS "saldo"
FROM "movimentacoes_estoque" m
GROUP BY m."companyId", m."produtoId", m."camada";
