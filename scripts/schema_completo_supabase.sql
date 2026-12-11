-- ============================================
-- SCRIPT SQL COMPLETO PARA SUPABASE
-- Baseado no schema Prisma
-- Todos os nomes são case sensitive
-- UUIDs gerados automaticamente
-- ============================================

-- Habilitar extensão UUID (se necessário)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM: PlanType
-- ============================================
DO $$ BEGIN
    CREATE TYPE "PlanType" AS ENUM ('PRATA', 'OURO', 'PLATINA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- TABELA: Company
-- ============================================
CREATE TABLE IF NOT EXISTS "Company" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "plan" "PlanType" NOT NULL DEFAULT 'PRATA',
    "payment_status" TEXT,
    "start_plan" TIMESTAMP,
    "end_plan" TIMESTAMP,
    "method_payment" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Campos para senha de ação (cancelar pedido, etc.)
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "password_action" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "password_action_ativa" BOOLEAN DEFAULT false;

-- ============================================
-- TABELA: loginUser
-- ============================================
CREATE TABLE IF NOT EXISTS "loginUser" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "cargo" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL,
    "dataCriacao" TIMESTAMP
);

-- ============================================
-- TABELA: Banco_Previas
-- ============================================
CREATE TABLE IF NOT EXISTS "Banco_Previas" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nome_produto" TEXT NOT NULL,
    "imagem" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "tipo_imagem" TEXT NOT NULL
);

-- ============================================
-- TABELA: User_System
-- ============================================
CREATE TABLE IF NOT EXISTS "User_System" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL UNIQUE,
    "nome" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL,
    "data_criacao" TIMESTAMP,
    "data_edicao" TIMESTAMP,
    "permissoes" JSONB NOT NULL,
    "janelaAcessoInicio" TEXT,
    "janelaAcessoFim" TEXT,
    "bloqueadoAte" TIMESTAMP,
    "forcarLogout" BOOLEAN DEFAULT false,
    "email_pessoal" TEXT,
    "email_notificacoes" BOOLEAN DEFAULT false,
    "email_notificacoes_pagamentos" BOOLEAN DEFAULT false,
    "preferencias_sidebar" JSONB,
    "companyId" UUID,
    CONSTRAINT "User_System_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "User_System_companyId_idx" ON "User_System"("companyId");

-- ============================================
-- TABELA: Produto
-- ============================================
CREATE TABLE IF NOT EXISTS "Produto" (
    "id_produt" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "preco" DOUBLE PRECISION,
    "fornecedor" TEXT,
    "data_entrada" TIMESTAMP,
    "image" TEXT,
    "ncm" TEXT,
    "cfop" TEXT
);

-- ============================================
-- TABELA: ProdutoVariante
-- ============================================
CREATE TABLE IF NOT EXISTS "ProdutoVariante" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "cor" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "image" TEXT,
    "sku" TEXT,
    "productId" UUID NOT NULL,
    "custo_materia" DOUBLE PRECISION,
    CONSTRAINT "ProdutoVariante_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Produto"("id_produt") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ============================================
-- TABELA: PrecoPorQuantidade
-- ============================================
CREATE TABLE IF NOT EXISTS "PrecoPorQuantidade" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "produtoId" UUID NOT NULL,
    "quantidadeMin" INTEGER NOT NULL,
    "quantidadeMax" INTEGER,
    "preco" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "PrecoPorQuantidade_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "Produto"("id_produt") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PrecoPorQuantidade_produtoId_idx" ON "PrecoPorQuantidade"("produtoId");
CREATE INDEX IF NOT EXISTS "PrecoPorQuantidade_quantidadeMin_idx" ON "PrecoPorQuantidade"("quantidadeMin");

-- ============================================
-- TABELA: Pedido
-- ============================================
CREATE TABLE IF NOT EXISTS "Pedido" (
    "pedido_id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "identificador" TEXT UNIQUE,
    "data_pedido" TIMESTAMP NOT NULL,
    "data_conclusao" TIMESTAMP,
    "data_edicao" TIMESTAMP,
    "status" TEXT NOT NULL,
    "total" DECIMAL NOT NULL,
    "total_custo" DECIMAL,
    "logo" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "logo_raw" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "item" JSONB NOT NULL,
    "cliente_infos" JSONB NOT NULL,
    "statusPagamento" TEXT,
    "etiqueta" TEXT,
    "descricao" TEXT,
    "nomesLista" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "previas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "arquivos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ParametroVenda" TEXT,
    "impressao_etiqueta" BOOLEAN,
    "criadoPor" TEXT,
    "vendidoPor" TEXT,
    "metricas" JSONB,
    "total_bruto" DECIMAL,
    "realizado_por" TEXT,
    "tipo_maquina" TEXT,
    "custo_dtf_UV" DECIMAL,
    "editado_por" TEXT,
    "editado_acao" TEXT,
    "pedido_futuro" BOOLEAN DEFAULT false,
    "pedido_anotacao" BOOLEAN DEFAULT false,
    "resumo_atendimento" TEXT,
    "status_atendimento" TEXT,
    "link_conversa" TEXT,
    "data_entrega" TIMESTAMP,
    "externalReference" TEXT UNIQUE,
    "codigo_barras" TEXT,
    "bipado" BOOLEAN DEFAULT false,
    "data_bipagem" TIMESTAMP,
    "bipado_por" TEXT,
    "emitir_nfe" BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS "Pedido_bipado_idx" ON "Pedido"("bipado");
CREATE INDEX IF NOT EXISTS "Pedido_codigo_barras_idx" ON "Pedido"("codigo_barras");

-- ============================================
-- TABELA: Perdas
-- ============================================
CREATE TABLE IF NOT EXISTS "Perdas" (
    "perda_id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "produtoId" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "image" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "responsavel" TEXT NOT NULL,
    "dataPerda" TIMESTAMP NOT NULL,
    "descricao" TEXT NOT NULL,
    "valorTotal" DECIMAL NOT NULL
);

-- ============================================
-- TABELA: Custos
-- ============================================
CREATE TABLE IF NOT EXISTS "Custos" (
    "custo_id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "categoria" TEXT NOT NULL,
    "subcategoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL NOT NULL,
    "dataVencimento" TIMESTAMP NOT NULL,
    "dataPagamento" TIMESTAMP,
    "status" TEXT NOT NULL,
    "fornecedor" TEXT NOT NULL,
    "observacoes" TEXT NOT NULL,
    "recorrente" BOOLEAN NOT NULL,
    "centroCusto" TEXT NOT NULL
);

-- ============================================
-- TABELA: Banco
-- ============================================
CREATE TABLE IF NOT EXISTS "Banco" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "agencia" TEXT NOT NULL,
    "conta" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "saldoInicial" DECIMAL DEFAULT 0,
    "ativo" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- TABELA: PagamentoAgendado
-- ============================================
CREATE TABLE IF NOT EXISTS "PagamentoAgendado" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "descricao" TEXT NOT NULL,
    "favorecido" TEXT NOT NULL,
    "valor" DECIMAL NOT NULL,
    "dataVencimento" TIMESTAMP NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'agendado',
    "metodo" TEXT,
    "bancoId" UUID,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "PagamentoAgendado_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PagamentoAgendado_bancoId_idx" ON "PagamentoAgendado"("bancoId");

-- ============================================
-- TABELA: Transacoes
-- ============================================
CREATE TABLE IF NOT EXISTS "Transacoes" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "tipo" INTEGER NOT NULL,
    "categoria" INTEGER NOT NULL,
    "descricao" TEXT,
    "metodo" INTEGER NOT NULL,
    "status" INTEGER NOT NULL,
    "valor" DECIMAL NOT NULL,
    "criado" TIMESTAMP NOT NULL DEFAULT NOW(),
    "bancoId" UUID,
    CONSTRAINT "Transacoes_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Transacoes_bancoId_idx" ON "Transacoes"("bancoId");

-- ============================================
-- TABELA: PagamentoFornecedor
-- ============================================
CREATE TABLE IF NOT EXISTS "PagamentoFornecedor" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "fornecedor" TEXT NOT NULL,
    "descricao" TEXT,
    "valor" DECIMAL NOT NULL,
    "dataPagamento" TIMESTAMP NOT NULL,
    "metodo" TEXT NOT NULL,
    "bancoId" UUID,
    "comprovante" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "PagamentoFornecedor_bancoId_fkey" FOREIGN KEY ("bancoId") REFERENCES "Banco"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PagamentoFornecedor_bancoId_idx" ON "PagamentoFornecedor"("bancoId");

-- ============================================
-- TABELA: ChatMensagem
-- ============================================
CREATE TABLE IF NOT EXISTS "ChatMensagem" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "remetenteId" TEXT NOT NULL,
    "destinatarioId" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    "arquivo" JSONB,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "ChatMensagem_remetenteId_idx" ON "ChatMensagem"("remetenteId");
CREATE INDEX IF NOT EXISTS "ChatMensagem_destinatarioId_idx" ON "ChatMensagem"("destinatarioId");
CREATE INDEX IF NOT EXISTS "ChatMensagem_createdAt_idx" ON "ChatMensagem"("createdAt");

-- ============================================
-- TABELA: ChatStatus
-- ============================================
CREATE TABLE IF NOT EXISTS "ChatStatus" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" TEXT NOT NULL UNIQUE,
    "status" TEXT NOT NULL DEFAULT 'offline',
    "ultimoAcesso" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- TABELA: OmniInstance
-- ============================================
CREATE TABLE IF NOT EXISTS "OmniInstance" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "instanceName" TEXT NOT NULL UNIQUE,
    "status" TEXT NOT NULL DEFAULT 'disconnected',
    "qrCode" TEXT,
    "phoneNumber" TEXT,
    "profileName" TEXT,
    "webhookUrl" TEXT,
    "apiKey" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "is_active" BOOLEAN NOT NULL DEFAULT true
);

-- ============================================
-- TABELA: OmniContact
-- ============================================
CREATE TABLE IF NOT EXISTS "OmniContact" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT,
    "pushName" TEXT,
    "profilePicUrl" TEXT,
    "instanceId" UUID,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "OmniContact_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "OmniInstance"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "OmniContact_instanceId_idx" ON "OmniContact"("instanceId");

-- ============================================
-- TABELA: OmniChat
-- ============================================
CREATE TABLE IF NOT EXISTS "OmniChat" (
    "id" TEXT PRIMARY KEY,
    "contactId" TEXT NOT NULL,
    "lastMessage" TEXT,
    "lastMessageTime" TIMESTAMP,
    "unreadCount" INTEGER NOT NULL DEFAULT 0,
    "assignedTo" TEXT,
    "userId" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "lead_step" TEXT,
    CONSTRAINT "OmniChat_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "OmniContact"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "OmniChat_contactId_idx" ON "OmniChat"("contactId");
CREATE INDEX IF NOT EXISTS "OmniChat_userId_idx" ON "OmniChat"("userId");
CREATE INDEX IF NOT EXISTS "OmniChat_lastMessageTime_idx" ON "OmniChat"("lastMessageTime");

-- ============================================
-- TABELA: OmniMessage
-- ============================================
CREATE TABLE IF NOT EXISTS "OmniMessage" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "chatId" TEXT NOT NULL,
    "messageId" TEXT UNIQUE,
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
    "timestamp" TIMESTAMP NOT NULL,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "OmniMessage_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "OmniChat"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "OmniMessage_chatId_idx" ON "OmniMessage"("chatId");
CREATE INDEX IF NOT EXISTS "OmniMessage_messageId_idx" ON "OmniMessage"("messageId");
CREATE INDEX IF NOT EXISTS "OmniMessage_timestamp_idx" ON "OmniMessage"("timestamp");

-- ============================================
-- TABELA: ConfiguracaoLoja
-- ============================================
CREATE TABLE IF NOT EXISTS "ConfiguracaoLoja" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nomeExibicao" TEXT NOT NULL DEFAULT 'Minha Loja',
    "slogan" TEXT,
    "descricao" TEXT,
    "logoUrl" TEXT,
    "logoUrlWhite" TEXT,
    "faviconUrl" TEXT,
    "corPrimaria" TEXT NOT NULL DEFAULT '#000000',
    "corSecundaria" TEXT NOT NULL DEFAULT '#3b82f6',
    "corAcento" TEXT NOT NULL DEFAULT '#22c55e',
    "corTexto" TEXT NOT NULL DEFAULT '#1f2937',
    "corTextoClaro" TEXT NOT NULL DEFAULT '#6b7280',
    "corFundo" TEXT NOT NULL DEFAULT '#ffffff',
    "corFundoSecundario" TEXT NOT NULL DEFAULT '#f9fafb',
    "corHeader" TEXT NOT NULL DEFAULT '#000000',
    "corHeaderTexto" TEXT NOT NULL DEFAULT '#ffffff',
    "corFooter" TEXT NOT NULL DEFAULT '#ffffff',
    "corFooterTexto" TEXT NOT NULL DEFAULT '#6b7280',
    "topBarTexto" TEXT DEFAULT '3x sem juros a partir de R$199,90 • Frete grátis acima de R$299',
    "topBarAtiva" BOOLEAN NOT NULL DEFAULT true,
    "topBarCorFundo" TEXT NOT NULL DEFAULT '#000000',
    "topBarCorTexto" TEXT NOT NULL DEFAULT '#ffffff',
    "banners" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "mostrarBestSellers" BOOLEAN NOT NULL DEFAULT true,
    "mostrarCategorias" BOOLEAN NOT NULL DEFAULT true,
    "mostrarTestimonials" BOOLEAN NOT NULL DEFAULT true,
    "mostrarInstagram" BOOLEAN NOT NULL DEFAULT true,
    "mostrarNewsletter" BOOLEAN NOT NULL DEFAULT false,
    "instagramUrl" TEXT,
    "instagramHandle" TEXT,
    "facebookUrl" TEXT,
    "youtubeUrl" TEXT,
    "twitterUrl" TEXT,
    "tiktokUrl" TEXT,
    "whatsappNumero" TEXT,
    "linkedinUrl" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "horarioAtendimento" TEXT,
    "sobreNos" TEXT,
    "politicaPrivacidade" TEXT,
    "termosUso" TEXT,
    "politicaTrocas" TEXT,
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "metaKeywords" TEXT,
    "mostrarPrecoOriginal" BOOLEAN NOT NULL DEFAULT true,
    "mostrarDesconto" BOOLEAN NOT NULL DEFAULT true,
    "mostrarParcelamento" BOOLEAN NOT NULL DEFAULT true,
    "quantidadeParcelasSemJuros" INTEGER NOT NULL DEFAULT 10,
    "faixaPromoAtiva" BOOLEAN NOT NULL DEFAULT true,
    "faixaPromoTexto" TEXT DEFAULT 'CUPONS EXTRA',
    "faixaPromoCorFundo" TEXT NOT NULL DEFAULT '#3b82f6',
    "faixaPromoCorTexto" TEXT NOT NULL DEFAULT '#ffffff',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- TABELA: Loja
-- ============================================
CREATE TABLE IF NOT EXISTS "Loja" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "codigo" TEXT NOT NULL UNIQUE,
    "endereco" TEXT,
    "responsavel" TEXT,
    "telefone" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "nivelAlertaBaixo" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Loja_codigo_idx" ON "Loja"("codigo");
CREATE INDEX IF NOT EXISTS "Loja_ativo_idx" ON "Loja"("ativo");

-- ============================================
-- TABELA: EstoqueLoja
-- ============================================
-- Estoque consolidado por produto pai (não por variação)
CREATE TABLE IF NOT EXISTS "EstoqueLoja" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "lojaId" UUID NOT NULL,
    "produtoId" UUID NOT NULL, -- ID do produto pai (vinculado à tabela Produto)
    "produtoNome" TEXT NOT NULL, -- Nome do produto (mantido para compatibilidade e exibição)
    "produtoCodigo" TEXT,
    "categoria" TEXT,
    "quantidade" INTEGER NOT NULL DEFAULT 0,
    "quantidadeMin" INTEGER NOT NULL DEFAULT 0,
    "unidade" TEXT NOT NULL DEFAULT 'un',
    "observacoes" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "EstoqueLoja_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "Loja"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EstoqueLoja_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "Produto"("id_produt") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EstoqueLoja_lojaId_produtoId_key" UNIQUE ("lojaId", "produtoId") -- Produto único por loja (consolidado)
);

CREATE INDEX IF NOT EXISTS "EstoqueLoja_lojaId_idx" ON "EstoqueLoja"("lojaId");
CREATE INDEX IF NOT EXISTS "EstoqueLoja_produtoId_idx" ON "EstoqueLoja"("produtoId");
CREATE INDEX IF NOT EXISTS "EstoqueLoja_produtoNome_idx" ON "EstoqueLoja"("produtoNome");
CREATE INDEX IF NOT EXISTS "EstoqueLoja_quantidade_idx" ON "EstoqueLoja"("quantidade");

-- ============================================
-- TABELA: ArquivoEstoqueLoja
-- ============================================
CREATE TABLE IF NOT EXISTS "ArquivoEstoqueLoja" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "lojaId" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "tamanho" INTEGER,
    "descricao" TEXT,
    "uploadedBy" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "ArquivoEstoqueLoja_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "Loja"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "ArquivoEstoqueLoja_lojaId_idx" ON "ArquivoEstoqueLoja"("lojaId");
CREATE INDEX IF NOT EXISTS "ArquivoEstoqueLoja_createdAt_idx" ON "ArquivoEstoqueLoja"("createdAt");

-- ============================================
-- TABELA: MovimentacaoEstoqueLoja
-- ============================================
CREATE TABLE IF NOT EXISTS "MovimentacaoEstoqueLoja" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "lojaId" UUID NOT NULL,
    "produtoNome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "quantidadeAntes" INTEGER NOT NULL DEFAULT 0,
    "quantidadeDepois" INTEGER NOT NULL DEFAULT 0,
    "motivo" TEXT,
    "pedidoId" TEXT,
    "responsavel" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT "MovimentacaoEstoqueLoja_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "Loja"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "MovimentacaoEstoqueLoja_lojaId_idx" ON "MovimentacaoEstoqueLoja"("lojaId");
CREATE INDEX IF NOT EXISTS "MovimentacaoEstoqueLoja_produtoNome_idx" ON "MovimentacaoEstoqueLoja"("produtoNome");
CREATE INDEX IF NOT EXISTS "MovimentacaoEstoqueLoja_tipo_idx" ON "MovimentacaoEstoqueLoja"("tipo");
CREATE INDEX IF NOT EXISTS "MovimentacaoEstoqueLoja_createdAt_idx" ON "MovimentacaoEstoqueLoja"("createdAt");
CREATE INDEX IF NOT EXISTS "MovimentacaoEstoqueLoja_pedidoId_idx" ON "MovimentacaoEstoqueLoja"("pedidoId");

-- ============================================
-- TABELAS: CONTROLE FISCAL (NFe)
-- ============================================

-- DadosFiscaisEmpresa (dados da empresa emissora + certificado)
CREATE TABLE IF NOT EXISTS "DadosFiscaisEmpresa" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "company_id" UUID NOT NULL,
    "razao_social" TEXT NOT NULL,
    "nome_fantasia" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "inscricao_estadual" TEXT NOT NULL,
    "inscricao_municipal" TEXT,
    "codigo_regime_tributario" INTEGER NOT NULL,
    "logradouro" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "complemento" TEXT,
    "bairro" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "cep" TEXT NOT NULL,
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
    CONSTRAINT "DadosFiscaisEmpresa_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "DadosFiscaisEmpresa_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "DadosFiscaisEmpresa_company_id_key" ON "DadosFiscaisEmpresa"("company_id");
CREATE INDEX IF NOT EXISTS "DadosFiscaisEmpresa_company_id_idx" ON "DadosFiscaisEmpresa"("company_id");
CREATE INDEX IF NOT EXISTS "DadosFiscaisEmpresa_ativo_idx" ON "DadosFiscaisEmpresa"("ativo");

-- ConfiguracaoFiscal
CREATE TABLE IF NOT EXISTS "ConfiguracaoFiscal" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "company_id" UUID NOT NULL,
    "tipo_emissao" INTEGER NOT NULL DEFAULT 1,
    "forma_pagamento_padrao" INTEGER NOT NULL DEFAULT 99,
    "tipo_impressao" INTEGER NOT NULL DEFAULT 1,
    "ncm_padrao" TEXT,
    "cfop_saida_estado" INTEGER,
    "cfop_saida_fora_estado" INTEGER,
    "cfop_entrada_estado" INTEGER,
    "cfop_entrada_fora_estado" INTEGER,
    "aliquota_icms_padrao" DECIMAL(10, 4),
    "aliquota_ipi_padrao" DECIMAL(10, 4),
    "aliquota_pis_padrao" DECIMAL(10, 4),
    "aliquota_cofins_padrao" DECIMAL(10, 4),
    "backup_automatico" BOOLEAN DEFAULT false,
    "dias_retencao_backup" INTEGER,
    "observacoes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConfiguracaoFiscal_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ConfiguracaoFiscal_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "ConfiguracaoFiscal_company_id_idx" ON "ConfiguracaoFiscal"("company_id");

-- PadraoFiscal (padrões NCM/CFOP por company)
CREATE TABLE IF NOT EXISTS "PadraoFiscal" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "company_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "ncm_padrao" TEXT,
    "cfop_saida_estado" INTEGER,
    "cfop_saida_fora_estado" INTEGER,
    "cfop_entrada_estado" INTEGER,
    "cfop_entrada_fora_estado" INTEGER,
    "principal" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PadraoFiscal_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PadraoFiscal_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "PadraoFiscal_company_id_idx" ON "PadraoFiscal"("company_id");

-- NfeEmitida (histórico de NFe emitidas)
CREATE TABLE IF NOT EXISTS "NfeEmitida" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "company_id" UUID NOT NULL,
    "pedido_id" UUID,
    "tipo_operacao" TEXT NOT NULL,
    "chave_acesso" TEXT,
    "numero" INTEGER NOT NULL,
    "serie" INTEGER NOT NULL,
    "xml_url" TEXT,
    "data_emissao" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NfeEmitida_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "NfeEmitida_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NfeEmitida_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "Pedido"("pedido_id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "NfeEmitida_company_id_idx" ON "NfeEmitida"("company_id");
CREATE INDEX IF NOT EXISTS "NfeEmitida_pedido_id_idx" ON "NfeEmitida"("pedido_id");
CREATE INDEX IF NOT EXISTS "NfeEmitida_data_emissao_idx" ON "NfeEmitida"("data_emissao");

-- ============================================
-- ALTER TABLE: Adicionar colunas fiscais (para DBs existentes)
-- ============================================
ALTER TABLE "Pedido" ADD COLUMN IF NOT EXISTS "emitir_nfe" BOOLEAN DEFAULT true;
ALTER TABLE "Produto" ADD COLUMN IF NOT EXISTS "ncm" TEXT;
ALTER TABLE "Produto" ADD COLUMN IF NOT EXISTS "cfop" TEXT;

-- ============================================
-- TABELA: IAChat
-- ============================================
CREATE TABLE IF NOT EXISTS "IAChat" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Nova Conversa',
    "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMP NOT NULL DEFAULT NOW(),
    "metadata" JSONB DEFAULT '{}'::jsonb,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "IAChat_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User_System"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "IAChat_user_id_idx" ON "IAChat"("user_id");
CREATE INDEX IF NOT EXISTS "IAChat_updated_at_idx" ON "IAChat"("updated_at");

-- ============================================
-- TABELA: IAMessage
-- ============================================
CREATE TABLE IF NOT EXISTS "IAMessage" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "chat_id" UUID NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "attachments" JSONB DEFAULT '[]'::jsonb,
    "metadata" JSONB DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
    "sequence_order" INTEGER NOT NULL,
    CONSTRAINT "IAMessage_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "IAChat"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "IAMessage_chat_id_idx" ON "IAMessage"("chat_id");
CREATE INDEX IF NOT EXISTS "IAMessage_chat_id_sequence_order_idx" ON "IAMessage"("chat_id", "sequence_order");

-- Tabela CheckoutPendente para armazenar checkouts antes do pagamento
-- Execute manualmente: não usar prisma migrate
CREATE TABLE IF NOT EXISTS "CheckoutPendente" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "item" JSONB NOT NULL,
  "cliente_infos" JSONB NOT NULL,
  "total" DECIMAL(65,30) NOT NULL,
  "total_custo" DECIMAL(65,30),
  "metricas" JSONB,
  "stripe_session_id" TEXT UNIQUE,
  "status" TEXT NOT NULL DEFAULT 'pendente' CHECK ("status" IN ('pendente', 'convertido', 'abandonado')),
  "data_criacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "data_abandonado" TIMESTAMP(3)
);

CREATE INDEX IF NOT EXISTS "idx_checkout_pendente_status" ON "CheckoutPendente"("status");
CREATE INDEX IF NOT EXISTS "idx_checkout_pendente_stripe_session" ON "CheckoutPendente"("stripe_session_id");
CREATE INDEX IF NOT EXISTS "idx_checkout_pendente_data_criacao" ON "CheckoutPendente"("data_criacao" DESC);

-- ============================================
-- TRIGGERS PARA updatedAt (AUTO UPDATE)
-- ============================================

-- Função para atualizar updatedAt
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Função para atualizar updated_at (IAChat usa snake_case)
CREATE OR REPLACE FUNCTION update_updated_at_snake_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updated_at" = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para tabelas com updatedAt
CREATE TRIGGER update_Company_updated_at BEFORE UPDATE ON "Company" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_Banco_updated_at BEFORE UPDATE ON "Banco" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_PagamentoAgendado_updated_at BEFORE UPDATE ON "PagamentoAgendado" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_PagamentoFornecedor_updated_at BEFORE UPDATE ON "PagamentoFornecedor" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ChatMensagem_updated_at BEFORE UPDATE ON "ChatMensagem" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ChatStatus_updated_at BEFORE UPDATE ON "ChatStatus" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_OmniInstance_updated_at BEFORE UPDATE ON "OmniInstance" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_OmniContact_updated_at BEFORE UPDATE ON "OmniContact" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_OmniChat_updated_at BEFORE UPDATE ON "OmniChat" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_OmniMessage_updated_at BEFORE UPDATE ON "OmniMessage" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ConfiguracaoLoja_updated_at BEFORE UPDATE ON "ConfiguracaoLoja" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_Loja_updated_at BEFORE UPDATE ON "Loja" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_EstoqueLoja_updated_at BEFORE UPDATE ON "EstoqueLoja" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_PrecoPorQuantidade_updated_at BEFORE UPDATE ON "PrecoPorQuantidade" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_IAChat_updated_at BEFORE UPDATE ON "IAChat" FOR EACH ROW EXECUTE FUNCTION update_updated_at_snake_column();

-- Triggers para tabelas fiscais (updated_at)
CREATE OR REPLACE FUNCTION update_fiscal_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updated_at" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_dados_fiscais_updated_at ON "DadosFiscaisEmpresa";
CREATE TRIGGER update_dados_fiscais_updated_at BEFORE UPDATE ON "DadosFiscaisEmpresa" FOR EACH ROW EXECUTE FUNCTION update_fiscal_updated_at();

DROP TRIGGER IF EXISTS update_configuracao_fiscal_updated_at ON "ConfiguracaoFiscal";
CREATE TRIGGER update_configuracao_fiscal_updated_at BEFORE UPDATE ON "ConfiguracaoFiscal" FOR EACH ROW EXECUTE FUNCTION update_fiscal_updated_at();

DROP TRIGGER IF EXISTS update_padrao_fiscal_updated_at ON "PadraoFiscal";
CREATE TRIGGER update_padrao_fiscal_updated_at BEFORE UPDATE ON "PadraoFiscal" FOR EACH ROW EXECUTE FUNCTION update_fiscal_updated_at();

-- ============================================
-- FIM DO SCRIPT
-- ============================================
