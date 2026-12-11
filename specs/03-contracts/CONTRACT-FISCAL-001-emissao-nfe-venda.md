---
id: CONTRACT-FISCAL-001
status: approved
owners: [fiscal]
---

# Purpose

Emitir e consultar NFes vinculadas a uma venda.

# Interface

`POST /api/gerencia-system/fiscal/emitir-nfe` recebe `pedidoId`, `tipoOperacao: "Saida"` e `nfeForm`. Tambem aceita `desativarEmissao` ou `reativarEmissao` para atualizar a preferencia da venda sem envio fiscal.

`GET /api/gerencia-system/fiscal/nfes-emitidas?pedidoId=<Venda.id>` retorna somente o historico fiscal da venda para a empresa autenticada.

# Inputs and outputs

Uma emissao bem-sucedida retorna `success`, `pedidoId`, `status`, e quando fornecidos pelo eNotas: `id`, `numero`, `chaveAcesso` e `xmlUrl`. Erros de configuracao ou regra de negocio retornam `error` com HTTP 400 ou 409.

# Compatibility and versioning

O endpoint continua aceitando o formulario fiscal existente. O filtro `pedidoId` e opcional na consulta de historico, preservando a listagem completa.

# Error behavior

Vendas inexistentes retornam 404; canceladas ou com emissao desativada retornam 409; configuracao ausente e formulario/operacao invalidos retornam 400; falhas do eNotas retornam 500 com a mensagem do provedor.
