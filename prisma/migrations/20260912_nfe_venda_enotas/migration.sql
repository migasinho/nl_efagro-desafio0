-- NFe por venda: o pedido_id armazena o id da Venda sem acoplamento à Fatura.
ALTER TABLE "NfeEmitida"
  ADD COLUMN IF NOT EXISTS "pedido_id" TEXT;

CREATE INDEX IF NOT EXISTS "NfeEmitida_pedido_id_idx"
  ON "NfeEmitida"("pedido_id");

ALTER TABLE "vendas"
  ADD COLUMN IF NOT EXISTS "emissaoNfeDesativada" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "descricaoEmissaoNfe" TEXT;
