# ADR-0001 — NFe por venda sem acoplamento financeiro

Status: Approved

## Context

O agro usa `Fatura` para consolidacao financeira, enquanto a emissao fiscal precisa ocorrer para cada venda.

## Decision

Vincular a NFe a `NfeEmitida.pedido_id = Venda.id`, sem criar relacao com `Fatura` ou `ContaReceber`.

## Alternatives considered

Vincular a NFe a uma fatura existente ou criar automaticamente uma fatura ao emitir.

## Consequences

Vendas sem fatura podem emitir. A conciliacao financeira continua no fluxo financeiro proprio e o historico fiscal pode ter mais de uma emissao por venda conforme a regra existente.

## References

SPEC-FISCAL-001; CONTRACT-FISCAL-001.
