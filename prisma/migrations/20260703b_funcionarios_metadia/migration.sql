-- Funcionários (quadro de produção) + MetaDia (meta + rodapé por dia). Aditivo (CREATE TABLE).
-- CreateTable
CREATE TABLE "funcionarios" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "funcionarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meta_dia" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "metaProducaoKg" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "camaraFria" TEXT,
    "percas" TEXT,
    "tocoMiudas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meta_dia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "funcionarios_companyId_idx" ON "funcionarios"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "meta_dia_companyId_data_key" ON "meta_dia"("companyId", "data");

