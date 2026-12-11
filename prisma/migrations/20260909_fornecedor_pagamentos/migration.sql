-- Contas a pagar do agro: pagamentos feitos a um fornecedor. O saldo devedor é
-- derivado (total comprado dos lotes − soma dos pagamentos), não armazenado.

-- CreateTable
CREATE TABLE "fornecedor_pagamentos" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "dataPagamento" DATE NOT NULL,
    "metodo" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fornecedor_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fornecedor_pagamentos_companyId_idx" ON "fornecedor_pagamentos"("companyId");

-- CreateIndex
CREATE INDEX "fornecedor_pagamentos_fornecedorId_idx" ON "fornecedor_pagamentos"("fornecedorId");

-- AddForeignKey
ALTER TABLE "fornecedor_pagamentos" ADD CONSTRAINT "fornecedor_pagamentos_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "fornecedores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
