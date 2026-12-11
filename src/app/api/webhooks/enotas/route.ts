import { NextResponse } from 'next/server';
import {
	getDadosFiscaisEmpresaPorEnotasId,
	getNfeEmitidaPorIdEnotas,
} from '@/lib/fiscal-db';
import { sincronizarNfe } from '@/lib/nfe-sync';

/**
 * POST /api/webhooks/enotas — callback do eNotas quando a NF-e muda de status
 * (Autorizada, Negada, Cancelada, CancelamentoNegado). Responde 200 sempre que
 * processa (o eNotas reenvia em caso de falha, até 15 vezes).
 *
 * O corpo é tratado só como um aviso: o status real vem de uma nova consulta
 * ao eNotas, que só roda para notas que já existem no nosso banco e cuja
 * empresa confere. Assim um POST forjado não consegue alterar nada.
 */
export async function POST(request: Request) {
	const corpo = (await request.json().catch(() => null)) as Record<
		string,
		unknown
	> | null;
	const empresaId = typeof corpo?.empresaId === 'string' ? corpo.empresaId : '';
	const ids = [corpo?.nfeIdExterno, corpo?.nfeId].filter(
		(v): v is string => typeof v === 'string' && v.length > 0,
	);
	const chave =
		typeof corpo?.nfeChaveAcesso === 'string'
			? corpo.nfeChaveAcesso.replace(/\D/g, '')
			: '';
	if (!corpo || !empresaId || (ids.length === 0 && !chave)) {
		return NextResponse.json({ ok: true, ignorado: true });
	}

	try {
		const empresa = await getDadosFiscaisEmpresaPorEnotasId(empresaId);
		if (!empresa) return NextResponse.json({ ok: true, ignorado: true });
		const nfe = await getNfeEmitidaPorIdEnotas(empresa.company_id, ids, chave);
		if (!nfe) return NextResponse.json({ ok: true, ignorado: true });
		await sincronizarNfe(nfe, empresaId);
		return NextResponse.json({ ok: true });
	} catch (err) {
		console.error('Erro no webhook do eNotas:', err);
		// 500 faz o eNotas tentar de novo mais tarde.
		return NextResponse.json({ ok: false }, { status: 500 });
	}
}
