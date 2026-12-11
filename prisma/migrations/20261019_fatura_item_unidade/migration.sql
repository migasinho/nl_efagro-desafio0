-- FaturaItem passa a guardar a unidade em que o cliente comprou (ex.: bandeja),
-- para a NF-e sair em BDJ com quantidade e preço por bandeja em vez de kg.
-- Migração aditiva + backfill a partir da venda de origem.

-- AlterTable
ALTER TABLE "fatura_itens"
  ADD COLUMN IF NOT EXISTS "unidade" TEXT NOT NULL DEFAULT 'kg',
  ADD COLUMN IF NOT EXISTS "quantidade" DECIMAL(14,3),
  ADD COLUMN IF NOT EXISTS "pesoBandejaG" DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS "precoUnidade" DECIMAL(14,4);

-- Backfill: itens que vieram de venda em BJ/CX herdam a unidade da venda.
-- O preço por unidade sai do total (fonte de verdade), para quantidade × preço fechar.
UPDATE "fatura_itens" fi
SET "unidade"      = vi."unidade",
    "quantidade"   = vi."quantidade",
    "pesoBandejaG" = vi."pesoBandejaG",
    "precoUnidade" = ROUND(fi."total" / vi."quantidade", 4)
FROM "venda_itens" vi
WHERE fi."vendaItemId" = vi."id"
  AND fi."quantidade" IS NULL
  AND vi."unidade" <> 'kg'
  AND vi."quantidade" IS NOT NULL
  AND vi."quantidade" > 0;

-- Demais itens continuam em kg.
UPDATE "fatura_itens"
SET "unidade"      = 'kg',
    "quantidade"   = "qtdKg",
    "precoUnidade" = "precoUnitario"
WHERE "quantidade" IS NULL;
