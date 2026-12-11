# ADR-AGRO-0001 — Códigos transacionais por empresa e catálogo explícito de bandejas

Status: Approved

## Context

Clientes e bandejas precisam de referências operacionais fáceis de memorizar, sem colisões dentro da empresa. A cobrança precisa reter uma trilha auditável de pagamentos parciais e evitar que baixas concorrentes excedam o saldo. Bandejas hoje existem como campos livres em dados operacionais.

## Decision

- Alocar `codigo` de cliente e de tipo de bandeja dentro de uma transação limitada à empresa. A alocação calcula/atualiza o próximo número de forma serializável, aplica unicidade composta por empresa e código, e jamais reutiliza códigos removidos.
- Persistir cada recebimento como entidade própria ligada à conta a receber. A inclusão do recebimento, atualização de acumulado/saldo/status e validação de saldo acontecem na mesma transação.
- Introduzir `TipoBandeja` como catálogo explícito de empresa com nome, peso e código; registros novos de beneficiamento e venda usam a referência ao catálogo. Campos legados são preservados para leitura e para migração segura.
- Numerar clientes existentes em ordem de criação e materializar tipos de bandeja a partir de combinações históricas inequívocas, sempre dentro da empresa correspondente.

## Alternatives considered

- Usar UUIDs ou apenas nomes: não atende à referência curta e memorizável solicitada.
- Derivar números dinamicamente pela posição da lista: muda com exclusões/ordenação e não é uma identificação persistente.
- Manter somente total recebido na conta: não permite recibo e auditoria por pagamento.
- Continuar com texto/peso livres para bandejas: não assegura identidade, busca ou código consistente.

## Consequences

- O esquema ganha entidades/relacionamentos de recebimento e tipo de bandeja, além de índices e restrições únicas por empresa.
- Fluxos que criam clientes, tipos e pagamentos devem usar serviços transacionais autorizados pela empresa; inserções diretas não podem escolher ou alterar códigos já alocados.
- Endpoints e PDFs passam a expor identificadores legíveis, preservando compatibilidade de leitura para registros históricos sem vínculo de bandeja.

## References

- [SPEC-AGRO-COBRANCAS-001](../02-features/SPEC-AGRO-COBRANCAS-001.md)
- AC-AGRO-COB-003, AC-AGRO-COB-004, AC-AGRO-COB-006, AC-AGRO-COB-007, AC-AGRO-COB-008, AC-AGRO-COB-009
