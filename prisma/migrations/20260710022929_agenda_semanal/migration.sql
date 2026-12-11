-- CreateEnum
CREATE TYPE "PrioridadeTarefa" AS ENUM ('ALTA', 'MEDIA', 'BAIXA');

-- CreateEnum
CREATE TYPE "StatusTarefa" AS ENUM ('A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDO');

-- CreateTable
CREATE TABLE "tarefa_agenda" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "cor" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "prioridade" "PrioridadeTarefa" NOT NULL DEFAULT 'MEDIA',
    "status" "StatusTarefa" NOT NULL DEFAULT 'A_FAZER',
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tarefa_agenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tag_agenda" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tag_agenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarefa_agenda_tag" (
    "tarefaId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "tarefa_agenda_tag_pkey" PRIMARY KEY ("tarefaId","tagId")
);

-- CreateIndex
CREATE INDEX "tarefa_agenda_companyId_idx" ON "tarefa_agenda"("companyId");

-- CreateIndex
CREATE INDEX "tarefa_agenda_userId_idx" ON "tarefa_agenda"("userId");

-- CreateIndex
CREATE INDEX "tarefa_agenda_userId_date_idx" ON "tarefa_agenda"("userId", "date");

-- CreateIndex
CREATE INDEX "tag_agenda_userId_idx" ON "tag_agenda"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "tag_agenda_companyId_userId_nome_key" ON "tag_agenda"("companyId", "userId", "nome");

-- AddForeignKey
ALTER TABLE "tarefa_agenda" ADD CONSTRAINT "tarefa_agenda_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User_System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefa_agenda" ADD CONSTRAINT "tarefa_agenda_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tag_agenda" ADD CONSTRAINT "tag_agenda_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User_System"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tag_agenda" ADD CONSTRAINT "tag_agenda_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefa_agenda_tag" ADD CONSTRAINT "tarefa_agenda_tag_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "tarefa_agenda"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefa_agenda_tag" ADD CONSTRAINT "tarefa_agenda_tag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tag_agenda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
