-- Motivo devolvido pela SEFAZ/eNotas quando a NF-e é rejeitada.
ALTER TABLE "NfeEmitida"
  ADD COLUMN IF NOT EXISTS "motivo_status" TEXT;

-- Padroniza o status de nota autorizada ("emitida" era usado no fluxo por venda).
UPDATE "NfeEmitida" SET "status" = 'autorizada' WHERE "status" = 'emitida';
