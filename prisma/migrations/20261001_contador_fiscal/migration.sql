-- Contador da empresa: destinatário do resumo mensal de NF-e por e-mail.
CREATE TABLE IF NOT EXISTS "ContadorFiscal" (
  "id" TEXT NOT NULL,
  "company_id" TEXT NOT NULL,
  "nome" TEXT,
  "email" TEXT NOT NULL,
  "envio_mensal" BOOLEAN NOT NULL DEFAULT false,
  "ultimo_envio_periodo" TEXT,
  "ultimo_envio_em" TIMESTAMP(3),
  "ultimo_envio_erro" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContadorFiscal_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ContadorFiscal_company_id_key"
  ON "ContadorFiscal"("company_id");
