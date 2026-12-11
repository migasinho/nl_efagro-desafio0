import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import {
	consultarNfe,
	enotasErrorResponse,
	enotasErrorStatus,
} from '@/lib/enotas-client';
import {
	atualizarNfeEmitidaDoEnotas,
	getDadosFiscaisEmpresa,
	type NfeEmitidaRow,
} from '@/lib/fiscal-db';
import { interpretarNfeEnotas } from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

/**
 * POST /api/faturas/:id/nfe/consultar
 *
 * A emissão eNotas é assíncrona: `emitir` devolve só um id. Esta rota consulta
 * o eNotas e atualiza a NfeEmitida (status/chave/xml/pdf/protocolo) e reflete
 * numeroNfe/chaveNfe na fatura.
 */
export async function POST(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}

	const rows = await prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "fatura_id" = $1 AND "company_id" = $2 ORDER BY "data_emissao" DESC LIMIT 1`,
		id,
		ctx.companyId,
	);
	const nfe = rows[0];
	if (!nfe || !nfe.id_enotas) {
		return NextResponse.json(
			{ error: 'Nenhuma NF-e eNotas vinculada a esta fatura.' },
			{ status: 404 },
		);
	}

	const dados = await getDadosFiscaisEmpresa(ctx.companyId);
	if (!dados?.id_enotas) {
		return NextResponse.json(
			{ error: 'Dados fiscais da empresa não configurados.' },
			{ status: 400 },
		);
	}

	try {
		const info = await consultarNfe(dados.id_enotas, nfe.id_enotas);
		const r = interpretarNfeEnotas(info as Record<string, unknown>);
		const autorizada = r.status === 'autorizada';

		await atualizarNfeEmitidaDoEnotas(nfe.id, {
			status: r.status,
			numero: r.numero,
			chave_acesso: r.chaveAcesso,
			xml_url: r.xmlUrl,
			pdf_url: r.pdfUrl,
			protocolo: r.protocolo,
			motivo_status: r.status === 'rejeitada' ? r.motivo : null,
		});
		const novoStatus = r.status;

		// Reflete na fatura quando autorizada
		if (autorizada) {
			await prisma.fatura.update({
				where: { id },
				data: {
					numeroNfe: r.numero != null ? String(r.numero) : undefined,
					chaveNfe: r.chaveAcesso ?? undefined,
				},
			});
		}

		return NextResponse.json({
			status: novoStatus,
			numero: r.numero ?? nfe.numero,
			chaveAcesso: r.chaveAcesso ?? nfe.chave_acesso,
			xmlUrl: r.xmlUrl ?? nfe.xml_url,
			pdfUrl: r.pdfUrl ?? nfe.pdf_url,
			protocolo: r.protocolo ?? nfe.protocolo,
			motivoStatus: r.motivo,
		});
	} catch (error) {
		return NextResponse.json(enotasErrorResponse(error), {
			status: enotasErrorStatus(error),
		});
	}
}
