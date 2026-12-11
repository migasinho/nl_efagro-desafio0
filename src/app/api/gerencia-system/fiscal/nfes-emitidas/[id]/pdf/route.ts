import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import { getDadosFiscaisEmpresa, getNfeEmitidaById } from '@/lib/fiscal-db';
import { sincronizarNfe } from '@/lib/nfe-sync';

/**
 * GET /api/gerencia-system/fiscal/nfes-emitidas/:id/pdf
 * Entrega o PDF (DANFE) da nota para visualização dentro do sistema. Busca o
 * arquivo no servidor (evita bloqueio de iframe/CORS do eNotas) e, se o link
 * ainda não foi gravado, consulta o eNotas antes.
 */
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { id } = await params;

	let nfe = await getNfeEmitidaById(id);
	if (!nfe || nfe.company_id !== auth.companyId) {
		return NextResponse.json({ error: 'NFe não encontrada' }, { status: 404 });
	}

	if (!nfe.pdf_url && nfe.id_enotas) {
		const dados = await getDadosFiscaisEmpresa(auth.companyId);
		if (dados?.id_enotas) {
			await sincronizarNfe(nfe, dados.id_enotas).catch(() => null);
			nfe = (await getNfeEmitidaById(id)) ?? nfe;
		}
	}

	if (!nfe.pdf_url) {
		return NextResponse.json(
			{
				error: 'O PDF ainda não está disponível. Tente novamente em instantes.',
			},
			{ status: 404 },
		);
	}

	const upstream = await fetch(nfe.pdf_url).catch(() => null);
	if (!upstream?.ok) {
		return NextResponse.json(
			{ error: 'Não foi possível obter o PDF no eNotas.' },
			{ status: 502 },
		);
	}

	return new NextResponse(upstream.body, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `inline; filename="nfe-${nfe.numero}.pdf"`,
			'Cache-Control': 'private, max-age=300',
		},
	});
}
