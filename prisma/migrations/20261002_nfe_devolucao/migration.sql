-- NF-e de devolução: chave da nota original referenciada (NfeEmitida.tipo_operacao = 'Entrada').
ALTER TABLE "NfeEmitida"
  ADD COLUMN IF NOT EXISTS "chave_referenciada" TEXT;
