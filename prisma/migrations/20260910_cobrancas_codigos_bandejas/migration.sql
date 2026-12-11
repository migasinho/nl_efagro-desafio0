-- Códigos permanentes de cliente, catálogo de bandejas e histórico de baixas.

ALTER TABLE "clientes" ADD COLUMN "codigo" INTEGER;

WITH numerados AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "companyId" ORDER BY "createdAt", "id")::INTEGER AS codigo
  FROM "clientes"
)
UPDATE "clientes" AS cliente
SET "codigo" = numerados.codigo
FROM numerados
WHERE cliente."id" = numerados."id";

ALTER TABLE "clientes" ALTER COLUMN "codigo" SET NOT NULL;
CREATE UNIQUE INDEX "clientes_companyId_codigo_key" ON "clientes"("companyId", "codigo");

CREATE TABLE "codigos_sequencia" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "proximo" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "codigos_sequencia_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "codigos_sequencia_companyId_entidade_key" ON "codigos_sequencia"("companyId", "entidade");
INSERT INTO "codigos_sequencia" ("id", "companyId", "entidade", "proximo")
SELECT md5("companyId" || ':cliente-codigo'), "companyId", 'cliente-codigo', MAX("codigo") + 1
FROM "clientes" GROUP BY "companyId";

CREATE TABLE "tipos_bandeja" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "codigo" INTEGER NOT NULL,
  "nome" TEXT NOT NULL,
  "pesoBandejaG" DECIMAL(10,2) NOT NULL,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tipos_bandeja_pkey" PRIMARY KEY ("id")
);

-- Gera um catálogo a partir de combinações históricas confiáveis (tipo + peso).
INSERT INTO "tipos_bandeja" ("id", "companyId", "codigo", "nome", "pesoBandejaG")
SELECT
  md5("companyId" || ':' || "tipo" || ':' || "pesoBandejaG"::text),
  "companyId",
  ROW_NUMBER() OVER (PARTITION BY "companyId" ORDER BY "tipo", "pesoBandejaG")::INTEGER,
  "tipo",
  "pesoBandejaG"
FROM (
  SELECT DISTINCT "companyId", "tipo", "pesoBandejaG"
  FROM "beneficiamento_itens"
  WHERE "tipo" IS NOT NULL AND "tipo" <> '' AND "pesoBandejaG" IS NOT NULL
) AS historico;

CREATE UNIQUE INDEX "tipos_bandeja_companyId_codigo_key" ON "tipos_bandeja"("companyId", "codigo");
CREATE UNIQUE INDEX "tipos_bandeja_companyId_nome_pesoBandejaG_key" ON "tipos_bandeja"("companyId", "nome", "pesoBandejaG");
CREATE INDEX "tipos_bandeja_companyId_idx" ON "tipos_bandeja"("companyId");
INSERT INTO "codigos_sequencia" ("id", "companyId", "entidade", "proximo")
SELECT md5("companyId" || ':tipo-bandeja-codigo'), "companyId", 'tipo-bandeja-codigo', MAX("codigo") + 1
FROM "tipos_bandeja" GROUP BY "companyId";

ALTER TABLE "beneficiamento_itens" ADD COLUMN "tipoBandejaId" TEXT;
ALTER TABLE "venda_itens" ADD COLUMN "tipoBandejaId" TEXT;

UPDATE "beneficiamento_itens" AS item
SET "tipoBandejaId" = tipo."id"
FROM "tipos_bandeja" AS tipo
WHERE tipo."companyId" = item."companyId"
  AND tipo."nome" = item."tipo"
  AND tipo."pesoBandejaG" = item."pesoBandejaG";

CREATE INDEX "beneficiamento_itens_tipoBandejaId_idx" ON "beneficiamento_itens"("tipoBandejaId");
CREATE INDEX "venda_itens_tipoBandejaId_idx" ON "venda_itens"("tipoBandejaId");
ALTER TABLE "beneficiamento_itens" ADD CONSTRAINT "beneficiamento_itens_tipoBandejaId_fkey" FOREIGN KEY ("tipoBandejaId") REFERENCES "tipos_bandeja"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "venda_itens" ADD CONSTRAINT "venda_itens_tipoBandejaId_fkey" FOREIGN KEY ("tipoBandejaId") REFERENCES "tipos_bandeja"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "contas_receber_pagamentos" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "contaReceberId" TEXT NOT NULL,
  "valor" DECIMAL(14,2) NOT NULL,
  "saldoApos" DECIMAL(14,2) NOT NULL,
  "dataPagamento" DATE NOT NULL,
  "metodo" TEXT,
  "observacoes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "contas_receber_pagamentos_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "contas_receber_pagamentos_companyId_idx" ON "contas_receber_pagamentos"("companyId");
CREATE INDEX "contas_receber_pagamentos_contaReceberId_idx" ON "contas_receber_pagamentos"("contaReceberId");
ALTER TABLE "contas_receber_pagamentos" ADD CONSTRAINT "contas_receber_pagamentos_contaReceberId_fkey" FOREIGN KEY ("contaReceberId") REFERENCES "contas_receber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
