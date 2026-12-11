import { consultarNfe } from '@/lib/enotas-client';
import {
	atualizarNfeEmitidaDoEnotas,
	type NfeEmitidaRow,
} from '@/lib/fiscal-db';
import { interpretarNfeEnotas, type ResultadoNfe } from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

/**
 * Consulta a nota no eNotas e grava status, número, chave, links e motivo.
 * Fonte de verdade é sempre a consulta (nunca o corpo de um webhook).
 * Enquanto o cancelamento pedido ainda aparece como "autorizada" no eNotas,
 * a nota segue "cancelando".
 */
export async function sincronizarNfe(
	row: NfeEmitidaRow,
	empresaEnotasId: string,
): Promise<ResultadoNfe> {
	const n = interpretarNfeEnotas(
		(await consultarNfe(empresaEnotasId, row.id_enotas as string)) as Record<
			string,
			unknown
		>,
	);
	const status =
		row.status === 'cancelando' && n.status === 'autorizada'
			? 'cancelando'
			: n.status;
	await atualizarNfeEmitidaDoEnotas(row.id, {
		status,
		numero: n.numero,
		chave_acesso: n.chaveAcesso,
		xml_url: n.xmlUrl,
		pdf_url: n.pdfUrl,
		protocolo: n.protocolo,
		motivo_status: n.status === 'rejeitada' ? n.motivo : null,
	});
	// Fluxo por fatura: reflete número e chave na fatura quando autorizada.
	if (n.status === 'autorizada' && row.fatura_id) {
		await prisma.fatura
			.update({
				where: { id: row.fatura_id },
				data: {
					numeroNfe: n.numero != null ? String(n.numero) : undefined,
					chaveNfe: n.chaveAcesso ?? undefined,
				},
			})
			.catch(() => {});
	}
	return { ...n, status: status as ResultadoNfe['status'] };
}
