-- Linhas existentes continuam legíveis: não inventamos eventos históricos.

-- CreateEnum
CREATE TYPE "TipoLiquidacaoContaReceber" AS ENUM ('PAGAMENTO', 'ABATIMENTO');

-- CreateEnum
CREATE TYPE "FormaPagamentoContaReceber" AS ENUM ('DINHEIRO', 'CHEQUE', 'DEPOSITO', 'CARTAO', 'PIX');

-- AlterTable
ALTER TABLE "contas_receber"
ADD COLUMN "valorAbatido" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "liquidacoes_contas_receber" (
    "id" TEXT NOT NULL,
    "contaReceberId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "tipo" "TipoLiquidacaoContaReceber" NOT NULL,
    "formaPagamento" "FormaPagamentoContaReceber",
    "chaveIdempotencia" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "liquidacoes_contas_receber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "liquidacoes_contas_receber_contaReceberId_data_idx"
ON "liquidacoes_contas_receber"("contaReceberId", "data");

-- CreateIndex
CREATE INDEX "liquidacoes_contas_receber_companyId_data_idx"
ON "liquidacoes_contas_receber"("companyId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "liquidacoes_contas_receber_companyId_chaveIdempotencia_key"
ON "liquidacoes_contas_receber"("companyId", "chaveIdempotencia");

-- AddForeignKey
ALTER TABLE "liquidacoes_contas_receber"
ADD CONSTRAINT "liquidacoes_contas_receber_contaReceberId_fkey"
FOREIGN KEY ("contaReceberId") REFERENCES "contas_receber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
