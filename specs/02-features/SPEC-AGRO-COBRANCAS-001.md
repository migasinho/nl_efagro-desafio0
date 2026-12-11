---
id: SPEC-AGRO-COBRANCAS-001
title: Cobranças por período, recebimentos parciais e identificadores agro
status: approved
adrs:
  - ADR-AGRO-0001
contracts: []
depends_on: []
---

# Objective

Permitir que a empresa cobre vendas despachadas por períodos rápidos, registre todos os recebimentos parciais e identifique clientes e tipos de bandeja por códigos numéricos estáveis.

# Context

Faturas e contas a receber já consolidam vendas de um período e armazenam o total recebido, mas não conservam cada baixa individual. Clientes não têm um número operacional e bandejas são informadas como nome e peso em registros de produção/venda, sem catálogo próprio.

# Expected behavior and rules

- A criação de cobrança deve oferecer os atalhos **Últimos 2 dias**, **Últimos 3 dias** e **Últimos 7 dias**. Cada atalho define o intervalo terminado na data atual; o usuário pode ajustar as datas antes da emissão.
- A seleção inclui somente vendas despachadas do cliente escolhido que ainda não tenham sido faturadas. Uma venda não pode integrar duas faturas.
- Cada recebimento de uma conta a receber cria um registro imutável de valor, data, forma de pagamento, observação opcional e saldo após o recebimento. O valor acumulado, saldo e status da conta são atualizados de forma consistente.
- Não é permitido registrar valor não positivo ou superior ao saldo pendente. A conta só é quitada quando seu saldo é zero; recebimentos sucessivos permanecem visíveis no histórico.
- O romaneio/cobrança em PDF é mantido. Cada recebimento deve disponibilizar recibo PDF individual com empresa, cliente, identificação da cobrança, período cobrado, valor recebido, data e saldo remanescente.
- Todo cliente recebe `codigo` numérico sequencial por empresa, iniciado em 1, único, imutável e não reutilizável. A interface o apresenta e permite busca por `Cliente N` e pelo número.
- Tipos de bandeja formam catálogo por empresa, com `nome`, `peso` e `codigo` sequencial. `nome` + `peso` é único por empresa; o código é único, imutável, começa em 1 e não é reutilizado. Produção, venda, buscas e documentos exibem `Bandeja N` quando houver tipo vinculado.
- A migração numera os clientes existentes em ordem de `createdAt` (desempate determinístico pelo identificador). Combinações históricas distintas de nome e peso originam tipos de bandeja; vínculos só são criados quando a combinação é identificável com segurança. Dados legados sem vínculo continuam legíveis e operacionais.
- Todas as consultas, mutações, documentos e alocações são restritos à empresa autenticada. Códigos iguais em empresas diferentes são válidos e nunca expõem dados entre empresas.

# Edge cases and constraints

- Repetir um atalho não altera cobranças existentes e nunca retorna vendas já faturadas.
- A emissão de PDF deve representar os valores e códigos persistidos no momento da geração.
- Alterar nome, peso ou dados cadastrais não modifica códigos atribuídos; uma alteração de nome/peso que colida com outro tipo deve ser recusada.
- Registros antigos sem tipo de bandeja associado não impedem faturamento, pagamento ou geração de documento; o documento usa os campos legados disponíveis.

# Acceptance criteria

- AC-AGRO-COB-001: O usuário cria uma cobrança dos últimos 2, 3 ou 7 dias e pode editar o intervalo antes de emití-la.
- AC-AGRO-COB-002: A cobrança inclui exclusivamente vendas despachadas, ainda não faturadas, do cliente e empresa selecionados; vendas faturadas permanecem excluídas.
- AC-AGRO-COB-003: Cada baixa parcial é gravada no histórico com valor, data, método, observação e saldo posterior; totais, saldo e status permanecem corretos após múltiplas baixas e quitação.
- AC-AGRO-COB-004: O sistema rejeita baixas de valor inválido ou acima do saldo, inclusive em requisições concorrentes.
- AC-AGRO-COB-005: Romaneio/cobrança continua disponível e cada registro de pagamento gera recibo PDF contendo cliente, período, cobrança, valor, data e saldo restante.
- AC-AGRO-COB-006: Clientes recebem códigos únicos, sequenciais e imutáveis por empresa; o código aparece e é pesquisável nos fluxos de cadastro, seleção, detalhe, cobrança, romaneio e referências fiscais aplicáveis.
- AC-AGRO-COB-007: Tipos de bandeja têm código único e imutável por empresa e unicidade de nome+peso; os tipos vinculados aparecem em produção, vendas, busca e documentos como `Bandeja N`.
- AC-AGRO-COB-008: A migração preserva dados existentes, numera clientes pela ordem definida, cria tipos a partir das combinações históricas e só vincula registros legados quando for seguro.
- AC-AGRO-COB-009: APIs, PDFs, busca, alocação de códigos e recebimentos respeitam o isolamento de empresa e não permitem acesso ou alteração entre locatários.

# Open questions

Nenhuma.
