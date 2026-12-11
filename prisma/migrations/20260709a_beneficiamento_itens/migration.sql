-- Tabela filha de beneficiamento: a saída em bandejas que a cliente conta no
-- barracão (ex.: "3 mil bandejas amarela M53, 2 mil B2 de 400, 3 mil B2 de 500").
-- Cada linha pode vir de um lote/produto diferente (multi-produto/lote).

-- CreateTable
CREATE TABLE "beneficiamento_itens" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "beneficiamentoId" TEXT NOT NULL,
    "loteId" TEXT,
    "produtoId" TEXT,
    "tipo" TEXT,
    "pesoBandejaG" DECIMAL(10,2),
    "quantidadeBandejas" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "caixasConsumidas" DECIMAL(14,3),
    "kgLiquido" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "beneficiamento_itens_pkey" PRIMARY KEY ("id")
);

-- Sessão de beneficiamento passa a aceitar multi-lote: loteId vira nullable.
-- Sessões multi-linha usam os itens; sessões single-lote continuam populando loteId.
ALTER TABLE "beneficiamentos" ALTER COLUMN "loteId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "beneficiamento_itens_companyId_idx" ON "beneficiamento_itens"("companyId");
CREATE INDEX "beneficiamento_itens_beneficiamentoId_idx" ON "beneficiamento_itens"("beneficiamentoId");
CREATE INDEX "beneficiamento_itens_loteId_idx" ON "beneficiamento_itens"("loteId");
CREATE INDEX "beneficiamento_itens_produtoId_idx" ON "beneficiamento_itens"("produtoId");

-- AddForeignKey
ALTER TABLE "beneficiamento_itens" ADD CONSTRAINT "beneficiamento_itens_beneficiamentoId_fkey" FOREIGN KEY ("beneficiamentoId") REFERENCES "beneficiamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "beneficiamento_itens" ADD CONSTRAINT "beneficiamento_itens_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "beneficiamento_itens" ADD CONSTRAINT "beneficiamento_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;