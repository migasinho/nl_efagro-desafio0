# Setup eNotas

## Variável de ambiente

Defina `ENOTASGW_API_KEY` no ambiente da aplicação com a chave privada do eNotas Gateway. O valor real não deve ser incluído no repositório nem em arquivos de exemplo.

## Configuração fiscal no sistema

Antes da primeira emissão, um usuário com permissão fiscal deve preencher os dados fiscais da empresa, enviar/cadastrar a empresa no eNotas e ativar a emissão de NFe. A configuração fiscal precisa conter série, número atual, NCM padrão e CFOP de saída estadual.

## Operação

Cada venda em status diferente de `CANCELADA` pode emitir uma NFe de saída diretamente no detalhe do pedido. A emissão consulta os dados da venda, cliente e itens; o registro é salvo em `NfeEmitida.pedido_id`. Faturas e contas a receber não são criadas nem atualizadas por esse fluxo.

Desmarcar a opção de emissão no pedido persiste a preferência na própria venda e impede uma emissão acidental. Reativar a opção libera o envio novamente.
