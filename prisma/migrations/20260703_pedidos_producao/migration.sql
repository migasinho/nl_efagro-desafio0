-- Pedido do Dia (unidades BJ/CX) + Controle de Produção por funcionário
-- Migração aditiva (apenas ADD COLUMN nullable / com default) — segura.

-- AlterTable
ALTER TABLE "beneficiamentos" ADD COLUMN     "funcionarioNome" TEXT;

-- AlterTable
ALTER TABLE "venda_itens" ADD COLUMN     "pesoBandejaG" DECIMAL(10,2),
ADD COLUMN     "quantidade" DECIMAL(14,3),
ADD COLUMN     "unidade" TEXT NOT NULL DEFAULT 'kg';
