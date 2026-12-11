# Templates de Workflows n8n

Coloque aqui os 6 JSONs de workflow exportados do n8n.

## Placeholders suportados

Os seguintes placeholders serão substituídos automaticamente:

- `{{COMPANY_NAME}}` - Nome da empresa
- `{{ZAPI_INSTANCE_ID}}` - ID da instância Z-API
- `{{ZAPI_INSTANCE_TOKEN}}` - Token da instância Z-API
- `{{ZAPI_CLIENT_TOKEN}}` - Client token Z-API (compartilhado)
- `{{SUPABASE_URL}}` - URL do Supabase
- `{{SUPABASE_KEY}}` - Chave do Supabase
- `{{APP_WEBHOOK_BASE_URL}}` - URL base do app para webhooks

Além disso, todas as referências a "MetaLaser" / "METALASER" / "Meta Laser" serão substituídas pelo nome da empresa.

## Arquivos necessários

1. `AtendimentoPrincipal.json` - Workflow principal com webhook, Redis, AI agent
2. `AgenteBuscaProdutoTrafego.json` - Busca de produtos para tráfego
3. `AgenteBuscaProdutos.json` - Busca geral de produtos via Supabase
4. `IAPrevias.json` - Geração de prévias de imagem
5. `AgenteVendas.json` - Agente de vendas
6. `MainAtendimento.json` - Atendimento ao cliente

## Como exportar

1. No n8n, abra cada workflow
2. Menu → Download/Export como JSON
3. Salve com o nome correspondente nesta pasta
4. Substitua credenciais hardcoded pelos placeholders acima
