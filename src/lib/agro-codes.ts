import { Prisma } from '@prisma/client';

type Db = Prisma.TransactionClient;

/**
 * Serializa a alocação de códigos dentro da empresa. O lock dura apenas a
 * transação atual, portanto não cria estado persistente nem bloqueia outras
 * empresas.
 */
async function lockCompanySequence(tx: Db, companyId: string, sequence: string) {
	await tx.$executeRawUnsafe(
		`SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
		companyId,
		sequence,
	);
}

async function nextCode(tx: Db, companyId: string, entidade: string) {
	await lockCompanySequence(tx, companyId, entidade);
	const sequencia = await tx.codigoSequencia.upsert({
		where: { companyId_entidade: { companyId, entidade } },
		create: { companyId, entidade, proximo: 2 },
		update: { proximo: { increment: 1 } },
	});
	return sequencia.proximo - 1;
}

export async function nextClienteCodigo(tx: Db, companyId: string) {
	return nextCode(tx, companyId, 'cliente-codigo');
}

export async function getOrCreateTipoBandeja(
	tx: Db,
	companyId: string,
	nome: string,
	pesoBandejaG: number,
) {
	const existente = await tx.tipoBandeja.findUnique({
		where: {
			companyId_nome_pesoBandejaG: { companyId, nome, pesoBandejaG },
		},
	});
	if (existente) return existente;

	await lockCompanySequence(tx, companyId, 'tipo-bandeja-codigo');
	const rechecado = await tx.tipoBandeja.findUnique({
		where: {
			companyId_nome_pesoBandejaG: { companyId, nome, pesoBandejaG },
		},
	});
	if (rechecado) return rechecado;

	return tx.tipoBandeja.create({
		data: {
			companyId,
			codigo: await nextCode(tx, companyId, 'tipo-bandeja-codigo'),
			nome,
			pesoBandejaG,
		},
	});
}
