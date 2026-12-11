# Planejamento de Desenvolvimento — Fork NL Gestão · E F Agronegócios

> **Domínio:** comércio atacadista de hortifrúti (foco: **mandioquinha-salsa**, também lima e outros itens perecíveis)
> **Base:** fork do sistema **NL Gestão / NL Business** (React + backend TS)
> **Objetivo:** adaptar o núcleo do sistema para a realidade de uma operação que **recebe em caixas, beneficia em quilos ao longo de vários dias, vende continuamente e fatura depois** — sem perder o controle do estoque nem duplicar baixas.
> **Cliente:** E F Agronegócios Unipessoal Ltda — CNPJ 57.200.322/0001-00 — MG

Este documento é o ponto de partida para o desenvolvimento com o **Claude Code**. Ele descreve o problema, os princípios da solução, o modelo de dados, os fluxos, as regras de negócio e um roadmap por fases.

---

## 1. As 3 dores reais da cliente (extraídas dos áudios)

Tudo no planejamento existe para resolver estes três problemas, ditos por ela:

### Dor 1 — Conversão caixa→kg e beneficiamento parcial
Ela recebe a mercadoria **em caixas** (ex.: 500 caixas de lima), precisa **converter para quilos** (ex.: 500 × 29 kg ≈ 14.500 kg estimados), mas só vende o que foi **beneficiado** (lavado/limpo). O beneficiamento acontece **aos poucos, ao longo de dias** (chegou sábado, lavou parte sábado, parte hoje, parte amanhã). Ela **só sabe o total beneficiado quando termina tudo**, e por isso o estoque "fica abaixo do real".

> *"São 500 caixas e eu tenho que transformar em quilos... só sei do beneficiamento total depois que termino tudo... meu estoque sempre fica abaixo do real porque preciso vender e tirar nota."*

### Dor 2 — Nota atrasada gerando baixa dupla no estoque
Clientes como a **MAP Frutas** pagam em **15 dias** e pedem **uma nota consolidada a cada 15 dias**, baseada no **romaneio que o próprio cliente envia** (que pode divergir por estrago, qualidade ou variação de preço). No sistema atual, **lançar a venda baixa o estoque** e, dias depois, **emitir a nota baixa o estoque de novo** — parece que ela vendeu a mesma mercadoria duas vezes.

> *"Se eu lanço a venda, a mercadoria sai do estoque. Quando tiro a nota dias depois, sai do estoque de novo. Fica parecendo que vendi duas vezes."*

### Dor 3 — Falta de estoque em tempo real
A operação é **"vai fazendo e vai saindo"**: ela beneficia e já vende, beneficia e já vende, e **só no final sabe quanto fez e quanto sobrou**. Hoje ela **nunca sabe o estoque real nem o faturamento em tempo real**.

> *"Vai fazendo e vai saindo... só lá no final é que vou saber tudo o que deu. Nunca sei quanto fiz e quanto tenho no estoque."*

---

## 2. Princípios da solução (decisões de arquitetura)

Três decisões centrais resolvem as três dores. **Todo o resto deriva delas.**

### P1 — Estoque em duas camadas: **Bruto (a beneficiar)** e **Beneficiado (disponível)**
O estoque deixa de ser um número único. Cada produto tem:
- **Camada BRUTO** — o que chegou e ainda **não foi beneficiado** (medido em **caixas** e em kg bruto estimado).
- **Camada BENEFICIADO** — o que já foi lavado/limpo e está **disponível para venda** (medido em **kg**).

O **beneficiamento** é a operação que move quantidade de BRUTO → BENEFICIADO, registrando a **merma** (perda do processo). Isso resolve a **Dor 1**: ela registra a entrada total uma vez e vai "liberando" quilos disponíveis conforme beneficia, sem o estoque "ficar abaixo do real".

### P2 — **Razão de movimentações (ledger)**: o estoque é sempre a soma de eventos
Nada de editar um campo "quantidade em estoque". O estoque é **calculado** a partir de um **livro append-only de movimentações** (`movimentacoes_estoque`), onde cada evento tem um **tipo** explícito (entrada, beneficiamento, saída por venda, perda, ajuste, devolução). Isso dá **estoque em tempo real, auditável e reconstruível** — resolve a **Dor 3** — e torna impossível "baixar errado".

### P3 — **Venda (saída física) ≠ Nota fiscal (faturamento)**
São dois eventos separados:
- **Venda / saída física** → é o **despacho** da mercadoria. **Baixa o estoque uma única vez.** Gera o registro de saída.
- **Faturamento / NF-e** → documento **fiscal e financeiro**, emitido **depois** (ex.: a cada 15 dias), **consolidando várias vendas** de um cliente, com base no **romaneio do cliente**. **Nunca mexe no estoque.**

Isso resolve a **Dor 2**: a baixa acontece só no despacho; a nota é uma camada por cima, podendo ajustar quantidade/preço (estrago, variação) sem duplicar a saída.

---

## 3. Glossário do domínio

| Termo | Significado no sistema |
|---|---|
| **Caixa** | Unidade física de recebimento/compra. Unidade da camada BRUTO. |
| **Quilo (kg)** | Unidade de venda. Unidade da camada BENEFICIADO. |
| **Fator de conversão** | kg estimado por caixa (ex.: 29). Usado só para **estimar o bruto**; o real vem da pesagem no beneficiamento. |
| **Lote** | Um recebimento/partida de um produto (ex.: as 500 caixas que chegaram sábado). É a unidade que é beneficiada e da qual se vende. |
| **Beneficiamento** | Processo de lavar/limpar/preparar. Converte caixas (bruto) em kg (beneficiado), gerando merma. Pode ser **parcial** e ocorrer em **várias sessões/dias**. |
| **Merma / quebra** | Perda do beneficiamento = kg bruto − kg beneficiado líquido. |
| **Disponível** | kg beneficiado que ainda não foi vendido. É o que ela pode vender agora. |
| **Venda / saída física** | Despacho real da mercadoria ao cliente. Baixa estoque. |
| **Romaneio** | Lista de itens/pesos de uma entrega ou de um período. **O cliente envia o romaneio** que serve de base para a nota. |
| **Faturamento** | Emissão de NF-e consolidada por cliente/período, a partir dos romaneios. Não baixa estoque. |
| **Conta a receber** | Valor da nota a receber, com vencimento (ex.: 15 dias). |

---

## 4. Modelo de domínio e ciclos de vida

### 4.1 Ciclo de vida do **Lote**

```mermaid
stateDiagram-v2
    [*] --> RECEBIDO: entrada da compra (caixas)
    RECEBIDO --> EM_BENEFICIAMENTO: 1ª sessão de beneficiamento
    EM_BENEFICIAMENTO --> EM_BENEFICIAMENTO: sessões parciais (vários dias)
    EM_BENEFICIAMENTO --> BENEFICIADO: caixas a beneficiar = 0 (ou marcado concluído)
    RECEBIDO --> BENEFICIADO: beneficiamento total em sessão única
    BENEFICIADO --> ENCERRADO: disponível = 0 (tudo vendido/baixado)
    EM_BENEFICIAMENTO --> ENCERRADO: encerramento manual (sobra vira perda)
    ENCERRADO --> [*]
```

> A cliente **pode vender enquanto o lote ainda está EM_BENEFICIAMENTO** — o disponível reflete o que já foi beneficiado.

### 4.2 Ciclo de vida da **Venda (saída física)**

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO
    RASCUNHO --> DESPACHADA: confirma saída (BAIXA ESTOQUE 1x)
    DESPACHADA --> FATURADA_PARCIAL: parte entrou numa nota
    DESPACHADA --> FATURADA: toda incluída numa nota
    FATURADA_PARCIAL --> FATURADA
    DESPACHADA --> CANCELADA: estorno (DEVOLVE ESTOQUE)
    FATURADA --> [*]
    CANCELADA --> [*]
```

### 4.3 Ciclo de vida da **Nota Fiscal / Fatura**

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO: agrega vendas/romaneio do período
    RASCUNHO --> EMITIDA: NF-e autorizada (eNotas) — NÃO mexe no estoque
    EMITIDA --> PAGA: conta a receber quitada
    EMITIDA --> CANCELADA: cancelamento NF-e
    PAGA --> [*]
    CANCELADA --> [*]
```

---

## 5. Modelo de dados (PostgreSQL / Supabase)

Esquema das **tabelas novas/adaptadas** do fork. PKs `uuid` (`gen_random_uuid()`), valores monetários e quantidades em `numeric`, datas em `timestamptz`. Enums via `text` + `check` (simples de evoluir).

```sql
-- PRODUTOS (adaptação: unidades duplas + conversão)
create table produtos (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  categoria       text,
  unidade_compra  text not null default 'caixa',   -- camada BRUTO
  unidade_venda   text not null default 'kg',       -- camada BENEFICIADO
  fator_conversao numeric not null default 0,        -- kg estimado por caixa (ex.: 29)
  estoque_minimo  numeric default 0,                 -- em kg (alerta)
  ativo           boolean not null default true,
  created_at      timestamptz not null default now()
);

-- CLIENTES (adaptação: ciclo de faturamento e prazo)
create table clientes (
  id                    uuid primary key default gen_random_uuid(),
  nome                  text not null,
  cnpj                  text,
  inscricao_estadual    text,
  prazo_pagamento_dias  int not null default 0,      -- ex.: 15
  ciclo_faturamento     text not null default 'avulso', -- avulso | semanal | quinzenal | mensal
  fatura_por_romaneio   boolean not null default false, -- ex.: MAP Frutas = true
  created_at            timestamptz not null default now()
);

-- FORNECEDORES (produtores/lavouras)
create table fornecedores (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  documento   text,
  created_at  timestamptz not null default now()
);

-- LOTES (uma partida recebida de um produto)
create table lotes (
  id                      uuid primary key default gen_random_uuid(),
  produto_id              uuid not null references produtos(id),
  fornecedor_id           uuid references fornecedores(id),
  codigo                  text,                         -- etiqueta/identificação
  data_recebimento        timestamptz not null default now(),
  qtd_caixas_recebidas    numeric not null,             -- bruto recebido (caixas)
  fator_conversao         numeric not null,             -- kg/caixa usado neste lote
  kg_bruto_estimado       numeric not null,             -- = caixas * fator (estimativa)
  kg_beneficiado_total    numeric not null default 0,   -- acumulado das sessões (líquido)
  kg_merma_total          numeric not null default 0,   -- perda acumulada do beneficiamento
  caixas_beneficiadas     numeric not null default 0,   -- acumulado processado (caixas)
  status                  text not null default 'RECEBIDO', -- RECEBIDO|EM_BENEFICIAMENTO|BENEFICIADO|ENCERRADO
  observacoes             text,
  created_at              timestamptz not null default now()
);

-- BENEFICIAMENTOS (cada sessão parcial de processamento)
create table beneficiamentos (
  id                      uuid primary key default gen_random_uuid(),
  lote_id                 uuid not null references lotes(id),
  data                    timestamptz not null default now(),
  caixas_processadas      numeric not null,             -- quanto entrou nessa sessão (caixas)
  kg_liquido_gerado       numeric not null,             -- quilos prontos pra venda (pesado)
  kg_merma                numeric not null default 0,   -- perda dessa sessão
  usuario_id              uuid,
  observacoes             text,
  created_at              timestamptz not null default now()
);

-- MOVIMENTAÇÕES DE ESTOQUE (LEDGER append-only — fonte da verdade do estoque)
create table movimentacoes_estoque (
  id            uuid primary key default gen_random_uuid(),
  produto_id    uuid not null references produtos(id),
  lote_id       uuid references lotes(id),
  camada        text not null,        -- BRUTO | BENEFICIADO
  tipo          text not null,        -- ENTRADA_COMPRA | BENEF_SAIDA_BRUTO | BENEF_ENTRADA_LIQ |
                                      -- SAIDA_VENDA | PERDA | AJUSTE | DEVOLUCAO
  quantidade    numeric not null,     -- sinal: + entra, - sai
  unidade       text not null,        -- caixa | kg
  origem_tipo   text,                 -- 'venda' | 'beneficiamento' | 'lote' | 'ajuste' | 'fatura'
  origem_id     uuid,                 -- id do registro que originou
  usuario_id    uuid,
  observacao    text,
  data          timestamptz not null default now()
);
create index on movimentacoes_estoque (produto_id, camada);
create index on movimentacoes_estoque (lote_id);

-- VENDAS (SAÍDA FÍSICA — baixa estoque 1x)
create table vendas (
  id              uuid primary key default gen_random_uuid(),
  cliente_id      uuid not null references clientes(id),
  data_saida      timestamptz not null default now(),
  vendedor_id     uuid,
  local_venda     text,
  status          text not null default 'RASCUNHO', -- RASCUNHO|DESPACHADA|FATURADA_PARCIAL|FATURADA|CANCELADA
  valor_estimado  numeric not null default 0,
  fatura_id       uuid,                 -- preenchido quando entra numa nota
  observacoes     text,
  created_at      timestamptz not null default now()
);

create table venda_itens (
  id                      uuid primary key default gen_random_uuid(),
  venda_id                uuid not null references vendas(id) on delete cascade,
  produto_id              uuid not null references produtos(id),
  lote_id                 uuid references lotes(id),
  qtd_kg                  numeric not null,             -- baixa do estoque BENEFICIADO
  preco_unitario_estimado numeric not null default 0,
  total_estimado          numeric not null default 0
);

-- FATURAS / NOTAS (consolida vendas/romaneio do período — NÃO mexe no estoque)
create table faturas (
  id                uuid primary key default gen_random_uuid(),
  cliente_id        uuid not null references clientes(id),
  periodo_inicio    date,
  periodo_fim       date,
  data_emissao      timestamptz,
  status            text not null default 'RASCUNHO', -- RASCUNHO|EMITIDA|PAGA|CANCELADA
  numero_nfe        text,
  chave_nfe         text,
  enotas_id         text,
  valor_total       numeric not null default 0,
  vencimento        date,
  observacoes       text,
  created_at        timestamptz not null default now()
);

-- Itens da nota vêm do ROMANEIO DO CLIENTE (autoritativo); ligam-se à venda de origem
create table fatura_itens (
  id                uuid primary key default gen_random_uuid(),
  fatura_id         uuid not null references faturas(id) on delete cascade,
  produto_id        uuid not null references produtos(id),
  venda_item_id     uuid references venda_itens(id),  -- rastreio p/ reconciliação
  qtd_kg            numeric not null,                  -- quantidade do romaneio do cliente
  preco_unitario    numeric not null,                 -- preço da nota (pode diferir do estimado)
  total             numeric not null
);

-- CONTAS A RECEBER (gerada na emissão da nota)
create table contas_receber (
  id            uuid primary key default gen_random_uuid(),
  fatura_id     uuid not null references faturas(id),
  cliente_id    uuid not null references clientes(id),
  valor         numeric not null,
  vencimento    date not null,
  status        text not null default 'ABERTA',  -- ABERTA|PARCIAL|PAGA|VENCIDA
  valor_pago    numeric not null default 0,
  data_pagamento timestamptz,
  created_at    timestamptz not null default now()
);
```

> **Estoque atual (consulta), nunca um campo mutável:**
> - Disponível (BENEFICIADO) por produto = `sum(quantidade)` em `movimentacoes_estoque` onde `camada='BENEFICIADO'`.
> - A beneficiar (BRUTO) por produto/lote = `sum(quantidade)` onde `camada='BRUTO'`.
> Recomenda-se uma **view** `vw_estoque_atual` e, se necessário por performance, uma materialized view atualizada por trigger.

---

## 6. Fluxos principais (e como cada um resolve a dor)

### Fluxo A — Recebimento → Beneficiamento (resolve Dor 1 e 3)
1. **Lançar entrada do lote:** produto, fornecedor, **qtd em caixas**, fator de conversão → sistema calcula **kg bruto estimado**.
   - Gera movimento `ENTRADA_COMPRA` na camada **BRUTO** (+ caixas). Lote fica `RECEBIDO`.
2. **Registrar beneficiamento (parcial, quantas vezes precisar):** informa **caixas processadas** e **kg líquido pesado** (e merma).
   - Gera 2 movimentos: `BENEF_SAIDA_BRUTO` (− caixas, BRUTO) e `BENEF_ENTRADA_LIQ` (+ kg, BENEFICIADO). Merma vira `PERDA` (BRUTO).
   - Atualiza acumulados do lote. Lote vai para `EM_BENEFICIAMENTO`.
3. **Disponível para venda** = kg beneficiado − vendido, **em tempo real**, mesmo com lote ainda em andamento.
4. Quando `caixas a beneficiar = 0` (ou encerramento manual), lote vira `BENEFICIADO`.

### Fluxo B — Venda contínua / saída física (resolve Dor 2 e 3)
1. **Registrar venda:** cliente, itens em **kg**, preço estimado. Confirmar saída → status `DESPACHADA`.
2. Gera **um único** movimento `SAIDA_VENDA` (− kg, BENEFICIADO). **Estoque baixa 1x.**
3. Venda fica **pendente de faturamento** (`DESPACHADA`, sem nota).
4. Estorno/cancelamento → `DEVOLUCAO` (+ kg) e status `CANCELADA`.

### Fluxo C — Faturamento consolidado por romaneio (resolve Dor 2)
1. No fim do ciclo (ex.: 15 dias), abrir **Fatura (rascunho)** para o cliente: sistema **lista as vendas DESPACHADAS não faturadas** do período.
2. **Importar/lançar o romaneio do cliente** (a base autoritativa). Para cada item:
   - Quantidade da nota = quantidade do **romaneio do cliente**.
   - Preço da nota pode **diferir** do estimado (variação de preço).
   - **Reconciliação:** se a qtd faturada < qtd despachada (estrago/sobra), a diferença **não some do nada** — gera `DEVOLUCAO` (volta ao estoque) ou `PERDA` (baixa definitiva), conforme o caso. **Diferença só de preço NÃO gera movimento de estoque.**
3. **Emitir NF-e via eNotas.** Status `EMITIDA`. **Nenhum movimento de estoque é criado aqui** (a baixa já ocorreu no despacho). Vendas vinculadas viram `FATURADA`/`FATURADA_PARCIAL`.
4. Gera **conta a receber** com `vencimento = data_emissao + prazo_pagamento_dias`.

### Fluxo D — Financeiro / recebimento
1. Conta a receber acompanha vencimento e status (`ABERTA`, `VENCIDA`, `PAGA`).
2. Baixa de pagamento (total/parcial) atualiza status. Alertas de vencidas/a vencer.

---

## 7. Regras de negócio (invariantes)

1. **Baixa única:** estoque BENEFICIADO só é reduzido por `SAIDA_VENDA` (despacho) ou `PERDA`/`AJUSTE`. **Emitir nota nunca reduz estoque.**
2. **Beneficiamento conserva massa:** `kg_bruto` ⇒ `kg_liquido + merma`. A camada BRUTO baixa em caixas; a BENEFICIADO sobe em kg.
3. **Disponível pode ficar negativo?** Por padrão **bloquear venda acima do disponível**, mas permitir **override com confirmação** (ela às vezes vende "no susto" antes de beneficiar) — registrar alerta. Configurável por produto.
4. **Romaneio do cliente é a fonte da nota** quando `cliente.fatura_por_romaneio = true`. Divergência de quantidade exige reconciliação explícita (devolução x perda); divergência de preço é apenas financeira.
5. **Nada de edição direta de saldo:** toda correção é um movimento `AJUSTE` com motivo e usuário (auditoria).
6. **Vencimento** = data de emissão da nota + `prazo_pagamento_dias` do cliente.
7. **Cancelamentos** sempre geram movimento compensatório (estorno), nunca apagam histórico.

### Casos de borda a tratar
- Lote com sobra que estraga (encerramento → `PERDA`).
- Venda despachada e depois recusada parcialmente pelo cliente (devolução parcial antes da nota).
- Mais de uma venda do mesmo dia para o mesmo cliente entrando numa só nota.
- Faturamento parcial (parte das vendas do período numa nota, parte em outra).
- Produto vendido de **lotes diferentes** na mesma venda (rastreio por `lote_id` no item).
- Variação de fator de conversão entre lotes (cada lote guarda o seu).

---

## 8. API (Fastify + TypeScript) — endpoints principais

Padrão de camadas do projeto: **routes → controllers → services → repositories**, validação com **Zod 4**, lint/format com **Biome** (mesmas convenções da Profissão Laser API).

```
# Produtos / clientes / fornecedores (CRUD — em grande parte reaproveitado da base)
GET/POST/PUT/DELETE   /produtos
GET/POST/PUT/DELETE   /clientes
GET/POST/PUT/DELETE   /fornecedores

# Lotes e beneficiamento  (Dor 1)
POST   /lotes                          # lançar entrada (caixas + fator) -> ENTRADA_COMPRA
GET    /lotes?status=&produto_id=
GET    /lotes/:id                      # com acumulados e saldo a beneficiar
POST   /lotes/:id/beneficiamentos      # registrar sessão parcial (caixas, kg_liquido, merma)
POST   /lotes/:id/encerrar             # fecha lote (sobra -> PERDA)

# Vendas / saída física  (Dor 2 e 3)
POST   /vendas                         # cria rascunho
POST   /vendas/:id/despachar           # confirma saída -> SAIDA_VENDA (baixa 1x)
POST   /vendas/:id/cancelar            # estorno -> DEVOLUCAO
GET    /vendas?status=&cliente_id=&pendente_faturamento=true

# Faturamento / NF-e  (Dor 2)
POST   /faturas                        # abre rascunho p/ cliente+período (lista vendas elegíveis)
POST   /faturas/:id/romaneio           # importa/lança romaneio do cliente (itens autoritativos)
POST   /faturas/:id/reconciliar        # gera DEVOLUCAO/PERDA p/ divergências de quantidade
POST   /faturas/:id/emitir             # emite NF-e via eNotas (NÃO mexe no estoque)
POST   /faturas/:id/cancelar

# Financeiro
GET    /contas-receber?status=&vencimento_ate=
POST   /contas-receber/:id/baixar      # pagamento total/parcial

# Estoque e dashboard  (Dor 3)
GET    /estoque/atual                  # por produto: caixas a beneficiar, kg disponível, vendido_nao_faturado
GET    /estoque/movimentacoes?produto_id=&lote_id=
GET    /dashboard                      # KPIs em tempo real (ver seção 9)
```

---

## 9. Telas / UX

Reaproveita o shell do NL Business (sidebar, tema escuro). Telas-chave do fork:

1. **Dashboard (tempo real)** — responde literalmente "quanto fiz e quanto tenho":
   - Cards: **kg disponível** por produto, **caixas a beneficiar**, **vendido (pendente de nota)**, **faturado no período**, **a receber**, **vencidas**.
   - "Funil" do estoque: Recebido → Beneficiado → Disponível → Vendido → Faturado.
2. **Lotes & Beneficiamento** — lista de lotes com **saldo a beneficiar**; botão "Registrar beneficiamento" (caixas processadas, kg líquido, merma) com histórico de sessões.
3. **Nova Venda / Saída** — seleção de produto, **kg**, preço; mostra **disponível** ao lado; alerta se exceder.
4. **Faturamento** — selecionar cliente + período → lista de vendas não faturadas → **lançar romaneio do cliente** → reconciliar → **emitir NF-e**.
5. **Contas a Receber** — vencimentos, status, baixa de pagamento.
6. **Movimentações de Estoque** — extrato auditável (o "porquê" de cada número).

---

## 10. Stack técnico sugerido (alinhado ao que vocês já usam)

- **Backend:** Fastify 5 + TypeScript, padrão controller/service/repository, **Zod 4** para validação, **Biome** para lint/format.
- **Banco:** **Supabase / PostgreSQL** (schema da seção 5), RLS por usuário/empresa, migrations versionadas.
- **NF-e:** integração **eNotas** (já usada no NL Business — reaproveitar o serviço fiscal).
- **Frontend:** React (tema escuro do NL Business), componentes reaproveitados.
- **Auth & multiempresa:** Supabase Auth (a base já é multiempresa — manter o isolamento por empresa no fork).

---

## 11. Roadmap de desenvolvimento (fases para o Claude Code)

Cada fase é um marco entregável e testável. Sugestão de ordem:

### Fase 0 — Setup do fork
- Forkar o repositório do NL Business, subir ambiente, conectar Supabase de desenvolvimento.
- Branch `feat/agro-core` a partir da `main`. Configurar Biome/Zod conforme padrão.

### Fase 1 — Núcleo de estoque (ledger) + produtos com unidades duplas
- Migrations: `produtos` (unidades/fator), `movimentacoes_estoque`, view `vw_estoque_atual`.
- Endpoints e serviços do **ledger** (criar movimento, consultar saldo por camada).
- **Resolve a base das 3 dores.**

### Fase 2 — Lotes e Beneficiamento (Dor 1)
- Migrations `lotes`, `beneficiamentos`. Endpoints de entrada de lote e sessões de beneficiamento.
- Tela de Lotes & Beneficiamento. Cálculo de saldo a beneficiar, merma e disponível.

### Fase 3 — Vendas / saída física (Dor 2 e 3)
- Migrations `vendas`, `venda_itens`. Fluxo despachar/cancelar com baixa única.
- Tela de Nova Venda com disponível em tempo real e bloqueio/override.

### Fase 4 — Faturamento por romaneio + NF-e (Dor 2)
- Migrations `faturas`, `fatura_itens`. Abertura de fatura, importação do romaneio do cliente, reconciliação (devolução/perda), emissão via eNotas.

### Fase 5 — Financeiro (contas a receber)
- Migrations `contas_receber`. Geração na emissão, baixa de pagamento, alertas de vencimento.

### Fase 6 — Dashboard em tempo real + relatórios (Dor 3)
- Endpoint `/dashboard` e tela com KPIs e funil de estoque.
- Relatórios: estoque atual, beneficiamento por período, vendas x faturado, merma.

### Fase 7 — Refino, alertas e testes
- Alertas (estoque mínimo, lotes parados, vencidas, vendas pendentes de nota há > X dias).
- Testes dos invariantes da seção 7. Ajustes de UX com a cliente.

---

## 12. Convenções para o Claude Code

- **Git:** seguir a skill `git-workflow` (Conventional Commits, nomeação de branch, PRs, tags de versão). Ex.: `feat(estoque): ledger de movimentações`, `feat(beneficiamento): sessão parcial de lote`.
- **Backend:** seguir o padrão da skill `profissao-laser-api` (Fastify + Supabase + Zod + Biome; camadas controller/service/repository/types).
- **Migrations:** uma migration por entidade/feature, idempotentes, com rollback.
- **Cada fase:** começar pelo schema + serviço, depois endpoint, depois tela; cobrir os **invariantes da seção 7** com testes antes de fechar a fase.
- **Nunca** introduzir baixa de estoque na emissão de nota (invariante nº 1).

---

## 13. Perguntas para validar com a cliente (antes/durante)

1. O **fator de conversão (kg/caixa)** muda muito por produto e por época? Vale deixar editável por lote (já previsto).
2. No beneficiamento, ela **pesa o kg líquido** (balança) ou estima? (define se merma é medida ou calculada).
3. A nota é **sempre** baseada no romaneio do cliente, ou alguns clientes faturam pelo registro dela? (campo `fatura_por_romaneio`).
4. Quando a quantidade faturada é menor que a despachada, a diferença normalmente **volta ao estoque** (sobra) ou é **perda** (estragou)? (regra de reconciliação padrão).
5. Trabalha com **vários lotes do mesmo produto** vendidos juntos? (rastreio por lote no item — já previsto).
6. Precisa de **NFC-e/consumidor** além de NF-e, ou só NF-e para os atacadistas?
7. Quais os **ciclos de faturamento** dos principais clientes (semanal, quinzenal)? (configura `ciclo_faturamento`).

---

*Documento de planejamento — base para iniciar o desenvolvimento do fork com o Claude Code. Ajuste os campos/regras conforme as respostas da seção 13.*