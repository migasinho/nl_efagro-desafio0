---
id: SPEC-FISCAL-001
title: Emissao de NFe por venda via eNotas
status: approved
adrs: [ADR-0001]
contracts: [CONTRACT-FISCAL-001]
depends_on: []
---

# Objective

Permitir que cada venda emita e acompanhe sua propria NFe no eNotas.

# Context

O cadastro fiscal e a integracao eNotas ja existem. A venda agro nao era uma fonte fiscal integrada e a Fatura permanece exclusivamente financeira.

# Expected behavior and rules

- `pedidoId` e o `Venda.id` e pertence a empresa autenticada.
- Sao elegiveis todos os status, exceto `CANCELADA`.
- Os itens, total e identificacao principal do cliente sao obtidos da venda; o formulario complementa os campos fiscais editaveis.
- A nota emitida e registrada em `NfeEmitida.pedido_id`.
- Desativar emissao persiste uma preferencia na venda e nao chama o eNotas.
- Nao ha criacao ou atualizacao de `Fatura` ou `ContaReceber`.

# Edge cases and constraints

- Ausencia de `ENOTASGW_API_KEY`, dados fiscais, empresa eNotas, configuracao fiscal ou emissao ativa retorna erro explicito.
- Reemissoes preservam o comportamento fiscal existente: cada resposta bem-sucedida gera um novo registro historico.
- Segredos nunca sao copiados para arquivos versionados.

# Acceptance criteria

- AC-FISCAL-001: uma venda valida emite NFe e retorna numero/chave quando disponivel.
- AC-FISCAL-002: venda cancelada e bloqueada na API e na interface.
- AC-FISCAL-003: a ausencia da chave eNotas gera erro claro.
- AC-FISCAL-004: desativar emissao nao envia ao eNotas e persiste a preferencia.
- AC-FISCAL-005: o detalhe exibe apenas as NFes vinculadas ao `Venda.id`.
- AC-FISCAL-006: a emissao nao altera dados financeiros.

# Open questions

Nenhuma. O pedido definiu a NFe de saida por venda e o desacoplamento financeiro.
