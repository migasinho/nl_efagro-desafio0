-- Valor da compra por lote: preço pago por caixa (custo da mercadoria).
-- O total pago é derivado (precoCaixa × qtdCaixasRecebidas). Nullable pra não
-- quebrar lotes já existentes que não têm valor informado.

-- AlterTable
ALTER TABLE "lotes" ADD COLUMN "precoCaixa" DECIMAL(14,2);
