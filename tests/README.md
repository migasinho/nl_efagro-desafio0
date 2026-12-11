# Testes automatizados (banco local fictício)

Tudo aqui roda **na sua máquina**, contra um PostgreSQL local no Docker com dados
inventados. Nada usa produção, chaves reais nem internet.

## Pré-requisitos (uma vez só)

1. **Node.js** e **Docker Desktop** instalados.
2. **Windows:** o Docker precisa do WSL. Num PowerShell **como administrador**:
   `wsl --install`, reinicie o PC e crie o usuário do Ubuntu quando pedir.
3. **Abra o Docker Desktop** e espere ele ficar pronto (ele não abre sozinho).

## Passo a passo (< 10 minutos)

```bash
npm install
npx playwright install chromium        # navegador dos testes e2e
cp .env.test.example .env.test         # valores fictícios (o .env.test não vai pro Git)
npx dotenv -e .env.test -o -- prisma generate   # se o npm bloqueou o postinstall
npm run test:db:up                     # sobe o Postgres de teste (porta 54329)
npm run test:db:reset                  # cria as tabelas e o seed fictício
npm run test                           # unitários + integração (Vitest)
npm run test:e2e                       # ponta a ponta (Playwright)
```

## Scripts

| Script | O que faz |
|---|---|
| `test:db:up` / `test:db:down` | Liga / desliga o Postgres de teste no Docker |
| `test:db:migrate` | Aplica as migrations no banco local (lê o `.env.test`) |
| `test:db:seed` | **Apaga tudo** do banco local e recria os dados fictícios |
| `test:db:reset` | `migrate` + `seed`. Pode rodar quantas vezes quiser: resultado igual |
| `test` / `test:watch` | Vitest (unitários e integração) |
| `test:e2e` | Playwright: sobe o sistema na porta 3100 e testa no navegador |

## Dados do seed

Empresas **A** e **B**, cada uma com admin, vendedor, produto, cliente e uma venda
despachada (estoque final: 400 kg). Usuários: `admin.a@teste.local`,
`vendedor.a@teste.local`, `admin.b@teste.local`, `vendedor.b@teste.local`.
Senha de todos: `senha-teste-123` (só existe no banco local).

## Trava de segurança

`tests/setup/trava-banco-local.ts` aborta testes, seed e servidor e2e se o
`DATABASE_URL` não apontar para `localhost`/`127.0.0.1`. **Não remova.**

## Onde fica cada teste

- `src/**/*.test.ts`: unitários (ex.: `src/lib/preco-por-quantidade.test.ts`)
- `tests/integracao/`: rotas da API com o banco local
- `tests/e2e/`: navegador de verdade (Playwright)
