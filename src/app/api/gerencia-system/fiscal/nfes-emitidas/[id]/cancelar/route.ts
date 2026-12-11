import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
	cancelarNfe,
	enotasErrorResponse,
	enotasErrorStatus,
} from '@/lib/enotas-client';
import { requireFiscalAdmin } from '@/lib/fiscal-auth';
import {
	getDadosFiscaisEmpresa,
	getNfeEmitidaById,
	updateNfeEmitidaStatus,
} from '@/lib/fiscal-db';

// A SEFAZ exige justificativa de 15 a 255 caracteres no cancelamento.
const schema = z.object({
	motivo: z.string().trim().min(15).max(255),
});

/**
 * POST /api/gerencia-system/fiscal/nfes-emitidas/:id/cancelar
 * Solicita ao eNotas o cancelamento de uma NF-e autorizada. O cancelamento é
 * assíncrono: a nota fica `cancelando` até o GET de nfes-emitidas sincronizar
 * o status final. Não mexe em faturas, contas a receber nem estoque.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { id } = await params;

	const body = schema.safeParse(await request.json().catch(() => ({})));
	if (!body.success) {
		return NextResponse.json(
			{ error: 'Informe o motivo do cancelamento (15 a 255 caracteres).' },
			{ status: 400 },
		);
	}

	const nfe = await getNfeEmitidaById(id);
	if (!nfe || nfe.company_id !== auth.companyId) {
		return NextResponse.json({ error: 'NFe não encontrada' }, { status: 404 });
	}
	if (nfe.status !== 'autorizada') {
		return NextResponse.json(
			{
				error: `Só é possível cancelar NFe autorizada (status: ${nfe.status}).`,
			},
			{ status: 409 },
		);
	}
	if (!nfe.id_enotas) {
		return NextResponse.json(
			{ error: 'NFe sem identificador no eNotas.' },
			{ status: 409 },
		);
	}
	const dados = await getDadosFiscaisEmpresa(auth.companyId);
	if (!dados?.id_enotas) {
		return NextResponse.json(
			{ error: 'Empresa não cadastrada no eNotas.' },
			{ status: 400 },
		);
	}

	try {
		await cancelarNfe(dados.id_enotas, nfe.id_enotas, body.data.motivo);
	} catch (err) {
		console.error('Erro ao cancelar NFe:', err);
		return NextResponse.json(enotasErrorResponse(err), {
			status: enotasErrorStatus(err),
		});
	}

	await updateNfeEmitidaStatus(id, {
		status: 'cancelando',
		motivo_cancelamento: body.data.motivo,
		data_cancelamento: new Date(),
	});
	return NextResponse.json({ success: true, status: 'cancelando' });
}
