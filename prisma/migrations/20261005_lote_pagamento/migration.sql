-- Pagar roça por lote: pagamento ao fornecedor pode apontar para um lote.
ALTER TABLE "fornecedor_pagamentos" ADD COLUMN "loteId" TEXT;

CREATE INDEX "fornecedor_pagamentos_loteId_idx" ON "fornecedor_pagamentos"("loteId");

ALTER TABLE "fornecedor_pagamentos" ADD CONSTRAINT "fornecedor_pagamentos_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
