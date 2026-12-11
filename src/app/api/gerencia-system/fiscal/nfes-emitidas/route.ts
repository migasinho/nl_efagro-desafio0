import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	getDadosFiscaisEmpresa,
	getNfesEmitidas,
	getNfesEmitidasByPedido,
	type NfeEmitidaRow,
} from '@/lib/fiscal-db';
import { sincronizarNfe } from '@/lib/nfe-sync';

/**
 * A emissão no eNotas é assíncrona: a nota nasce "processando". Ao listar,
 * consulta o eNotas para as pendentes e grava status, chave, XML e PDF.
 */
async function sincronizarPendentes(
	companyId: string,
	rows: NfeEmitidaRow[],
): Promise<boolean> {
	const pendentes = rows
		.filter(
			(r) =>
				(r.status === 'processando' || r.status === 'cancelando') &&
				r.id_enotas,
		)
		.slice(0, 10);
	if (pendentes.length === 0) return false;
	const dados = await getDadosFiscaisEmpresa(companyId);
	if (!dados?.id_enotas) return false;
	const empresaId = dados.id_enotas;
	const resultados = await Promise.allSettled(
		pendentes.map((r) => sincronizarNfe(r, empresaId)),
	);
	return resultados.some((x) => x.status === 'fulfilled');
}

export async function GET(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const pedidoId = request.nextUrl.searchParams.get('pedidoId');
	const carregar = () =>
		pedidoId
			? getNfesEmitidasByPedido(companyId, pedidoId)
			: getNfesEmitidas(companyId);
	let rows = await carregar();
	if (await sincronizarPendentes(companyId, rows).catch(() => false)) {
		rows = await carregar();
	}
	const list = rows.map((r) => ({
		id: r.id,
		pedidoId: r.pedido_id,
		faturaId: r.fatura_id,
		chaveReferenciada: r.chave_referenciada,
		tipoOperacao: r.tipo_operacao,
		chaveAcesso: r.chave_acesso,
		numero: r.numero,
		serie: r.serie,
		xmlUrl: r.xml_url,
		pdfUrl: r.pdf_url,
		status: r.status,
		motivoStatus: r.motivo_status,
		valorTotal: r.valor_total,
		nomeCliente: r.nome_cliente,
		dataEmissao: r.data_emissao.toISOString(),
		createdAt: r.created_at.toISOString(),
	}));
	return NextResponse.json(list);
}
