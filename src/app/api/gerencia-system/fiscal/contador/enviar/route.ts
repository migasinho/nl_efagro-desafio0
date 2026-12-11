import { type NextRequest, NextResponse } from 'next/server';
import { enviarResumoMensal } from '@/lib/contador-envio';
import { requireFiscalAccess } from '@/lib/fiscal-auth';

// Monta o ZIP do mês e envia o e-mail.
export const maxDuration = 60;

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

/** POST { mes: 'YYYY-MM' } — envia agora o resumo do mês ao contador cadastrado. */
export async function POST(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const body = await request.json().catch(() => ({}));
	const mes = String(body.mes ?? '');
	if (!MES.test(mes)) {
		return NextResponse.json(
			{ error: 'Mês inválido (YYYY-MM).' },
			{ status: 400 },
		);
	}
	const r = await enviarResumoMensal(auth.companyId, mes);
	return NextResponse.json(r, { status: r.ok ? 200 : 422 });
}
