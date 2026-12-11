import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
	consultarNfe,
	emitirNfe,
	enotasErrorResponse,
	enotasErrorStatus,
} from '@/lib/enotas-client';
import { requireFiscalAdmin } from '@/lib/fiscal-auth';
import {
	getDadosFiscaisEmpresa,
	getNfeEmitidaById,
	incrementNumeroNotaFiscal,
	salvarTentativaNfe,
} from '@/lib/fiscal-db';
import {
	DevolucaoInvalidaError,
	itensDaNotaOriginal,
	montarPayloadDevolucao,
} from '@/lib/nfe-devolucao';
import { aguardarResultadoNfe } from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

// Espera a resposta da SEFAZ (até ~25s).
export const maxDuration = 60;

const schema = z.object({
	motivo: z.string().trim().min(15).max(255),
	itens: z
		.array(
			z.object({
				indice: z.number().int().min(0),
				quantidade: z.number().positive(),
			}),
		)
		.min(1),
});

async function carregarBase(id: string, companyId: string) {
	const nfe = await getNfeEmitidaById(id);
	if (!nfe || nfe.company_id !== companyId) {
		return {
			erro: NextResponse.json({ error: 'NFe não encontrada' }, { status: 404 }),
		};
	}
	if (nfe.tipo_operacao !== 'Saida' || nfe.status !== 'autorizada') {
		return {
			erro: NextResponse.json(
				{ error: 'Só é possível devolver uma NF-e de saída autorizada.' },
				{ status: 409 },
			),
		};
	}
	if (!nfe.id_enotas) {
		return {
			erro: NextResponse.json(
				{ error: 'NFe sem identificador no eNotas.' },
				{ status: 409 },
			),
		};
	}
	const dados = await getDadosFiscaisEmpresa(companyId);
	if (!dados?.id_enotas) {
		return {
			erro: NextResponse.json(
				{ error: 'Empresa não cadastrada no eNotas.' },
				{ status: 400 },
			),
		};
	}
	return { nfe, dados };
}

/** GET: itens da nota original (para escolher o que devolver) e devoluções já emitidas. */
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { id } = await params;
	const base = await carregarBase(id, auth.companyId);
	if ('erro' in base) return base.erro;
	try {
		const original = (await consultarNfe(
			base.dados.id_enotas as string,
			base.nfe.id_enotas as string,
		)) as Record<string, unknown>;
		const anteriores = await prisma.$queryRawUnsafe<
			{
				numero: number;
				serie: number;
				status: string;
				valor_total: number | null;
			}[]
		>(
			`SELECT "numero","serie","status","valor_total" FROM "NfeEmitida"
			 WHERE "company_id" = $1 AND "chave_referenciada" = $2 AND "status" <> 'rejeitada'
			 ORDER BY "data_emissao" ASC`,
			auth.companyId,
			base.nfe.chave_acesso,
		);
		return NextResponse.json({
			numero: base.nfe.numero,
			serie: base.nfe.serie,
			chaveAcesso: base.nfe.chave_acesso,
			itens: itensDaNotaOriginal(original),
			devolucoesAnteriores: anteriores.map((a) => ({
				numero: a.numero,
				serie: a.serie,
				status: a.status,
				valorTotal: a.valor_total != null ? Number(a.valor_total) : null,
			})),
		});
	} catch (err) {
		return NextResponse.json(enotasErrorResponse(err), {
			status: enotasErrorStatus(err),
		});
	}
}

/** POST: emite a NF-e de devolução (entrada) referenciando a nota original. */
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
			{
				error:
					'Informe os itens e o motivo da devolução (15 a 255 caracteres).',
			},
			{ status: 400 },
		);
	}
	const base = await carregarBase(id, auth.companyId);
	if ('erro' in base) return base.erro;
	const { nfe, dados } = base;
	const empresaId = dados.id_enotas as string;

	try {
		const original = (await consultarNfe(
			empresaId,
			nfe.id_enotas as string,
		)) as Record<string, unknown>;
		const idExterno = `devolucao-${nfe.id}-${Date.now()}`;
		const { payload, valorTotal } = montarPayloadDevolucao({
			original,
			itens: body.data.itens,
			idExterno,
			ambienteEmissao: dados.ambiente === 2 ? 'Producao' : 'Homologacao',
			motivo: body.data.motivo,
		});

		await emitirNfe(empresaId, payload);
		const resultado = await aguardarResultadoNfe(empresaId, idExterno);
		await salvarTentativaNfe({
			company_id: auth.companyId,
			pedido_id: nfe.pedido_id,
			fatura_id: nfe.fatura_id,
			id_enotas: idExterno,
			status: resultado.status,
			numero: resultado.numero,
			serie: dados.serie,
			chave_acesso: resultado.chaveAcesso,
			xml_url: resultado.xmlUrl,
			pdf_url: resultado.pdfUrl,
			protocolo: resultado.protocolo,
			motivo_status: resultado.status === 'rejeitada' ? resultado.motivo : null,
			valor_total: valorTotal,
			nome_cliente: nfe.nome_cliente,
			tipo_operacao: 'Entrada',
			chave_referenciada: nfe.chave_acesso,
		});

		if (resultado.status === 'rejeitada') {
			return NextResponse.json(
				{
					error: `Devolução rejeitada: ${resultado.motivo ?? 'motivo não informado'}`,
					status: 'rejeitada',
					motivo: resultado.motivo,
				},
				{ status: 422 },
			);
		}
		if (resultado.status === 'autorizada') {
			await incrementNumeroNotaFiscal(auth.companyId);
		}
		return NextResponse.json({
			success: true,
			status: resultado.status,
			numero: resultado.numero,
			chaveAcesso: resultado.chaveAcesso,
			xmlUrl: resultado.xmlUrl,
			pdfUrl: resultado.pdfUrl,
		});
	} catch (err) {
		if (err instanceof DevolucaoInvalidaError) {
			return NextResponse.json({ error: err.message }, { status: 422 });
		}
		console.error('Erro ao emitir devolução:', err);
		return NextResponse.json(enotasErrorResponse(err), {
			status: enotasErrorStatus(err),
		});
	}
}
