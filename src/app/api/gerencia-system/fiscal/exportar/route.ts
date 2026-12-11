import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	ExportacaoGrandeError,
	montarZipNfes,
	NenhumaNotaError,
} from '@/lib/nfe-exportar';

// Baixa os arquivos das notas no eNotas: pode levar algum tempo.
export const maxDuration = 60;

const STATUS_VALIDOS = new Set([
	'autorizada',
	'cancelada',
	'rejeitada',
	'processando',
]);
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

function ultimoDiaDoMes(mes: string): string {
	const [ano, m] = mes.split('-').map(Number);
	const dia = new Date(Date.UTC(ano, m, 0)).getUTCDate();
	return `${mes}-${String(dia).padStart(2, '0')}`;
}

/**
 * GET /api/gerencia-system/fiscal/exportar?mes=YYYY-MM
 *   ou ?de=YYYY-MM-DD&ate=YYYY-MM-DD, e opcionalmente &status=autorizada,cancelada
 * Devolve um ZIP com XML/, DANFE/ e indice.csv. Admin fiscal ou contador.
 */
export async function GET(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const params = request.nextUrl.searchParams;
	const mes = params.get('mes');
	let de = params.get('de') ?? '';
	let ate = params.get('ate') ?? '';
	if (mes) {
		if (!MES.test(mes)) {
			return NextResponse.json(
				{ error: 'Mês inválido (YYYY-MM).' },
				{ status: 400 },
			);
		}
		de = `${mes}-01`;
		ate = ultimoDiaDoMes(mes);
	}
	if (!DIA.test(de) || !DIA.test(ate) || de > ate) {
		return NextResponse.json(
			{ error: 'Informe o mês ou o período (de/ate em YYYY-MM-DD).' },
			{ status: 400 },
		);
	}
	const statuses = (params.get('status') ?? 'autorizada,cancelada')
		.split(',')
		.map((s) => s.trim())
		.filter((s) => STATUS_VALIDOS.has(s));
	if (statuses.length === 0) {
		return NextResponse.json({ error: 'Status inválido.' }, { status: 400 });
	}

	try {
		const r = await montarZipNfes(auth.companyId, de, ate, statuses);
		const nome = mes ? `nfes-${mes}` : `nfes-${de}_a_${ate}`;
		return new Response(Buffer.from(r.zip), {
			headers: {
				'Content-Type': 'application/zip',
				'Content-Disposition': `attachment; filename="${nome}.zip"`,
				'Cache-Control': 'no-store',
				// Pendências para a tela avisar (arquivos que o eNotas não entregou)
				'X-Notas-Total': String(r.total),
				'X-Notas-Sem-Xml': String(r.semXml.length),
				'X-Notas-Sem-Pdf': String(r.semPdf.length),
			},
		});
	} catch (err) {
		if (err instanceof NenhumaNotaError) {
			return NextResponse.json(
				{ error: 'Nenhuma nota neste período.' },
				{ status: 404 },
			);
		}
		if (err instanceof ExportacaoGrandeError) {
			return NextResponse.json({ error: err.message }, { status: 413 });
		}
		console.error('Erro ao exportar NF-e:', err);
		return NextResponse.json(
			{ error: 'Não foi possível gerar o arquivo. Tente novamente.' },
			{ status: 500 },
		);
	}
}
