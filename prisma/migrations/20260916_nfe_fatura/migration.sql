-- Repointa NfeEmitida do antigo pedido_id (modelo Pedido não existe mais no
-- fork agro) para a Fatura. Migração aditiva: só adiciona a coluna/relação.

-- AlterTable
ALTER TABLE "NfeEmitida" ADD COLUMN "fatura_id" TEXT;

-- CreateIndex
CREATE INDEX "NfeEmitida_fatura_id_idx" ON "NfeEmitida"("fatura_id");

-- AddForeignKey
ALTER TABLE "NfeEmitida"
ADD CONSTRAINT "NfeEmitida_fatura_id_fkey"
FOREIGN KEY ("fatura_id") REFERENCES "faturas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
