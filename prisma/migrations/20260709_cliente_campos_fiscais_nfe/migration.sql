-- Campos fiscais no Cliente para emissão de NFe (eNotas)
-- Migração aditiva (apenas ADD COLUMN nullable / com default) — segura.

-- AlterTable
ALTER TABLE "clientes" ADD COLUMN     "cpf" TEXT,
ADD COLUMN     "tipoPessoa" TEXT,
ADD COLUMN     "inscricaoMunicipal" TEXT,
ADD COLUMN     "telefone" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "cep" TEXT,
ADD COLUMN     "logradouro" TEXT,
ADD COLUMN     "numero" TEXT,
ADD COLUMN     "complemento" TEXT,
ADD COLUMN     "bairro" TEXT,
ADD COLUMN     "municipio" TEXT,
ADD COLUMN     "uf" TEXT,
ADD COLUMN     "codigoMunicipio" TEXT,
ADD COLUMN     "indicadorContribuinteICMS" TEXT DEFAULT 'NaoContribuinte',
ADD COLUMN     "suframa" TEXT;
