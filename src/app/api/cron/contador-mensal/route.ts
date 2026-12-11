import { type NextRequest, NextResponse } from 'next/server';
import { enviarResumoMensal, mesAnterior } from '@/lib/contador-envio';
import { listarEnviosMensaisAtivos } from '@/lib/fiscal-db';

// Um ZIP por empresa: dá tempo de sobra para poucas empresas.
export const maxDuration = 300;

/**
 * GET /api/cron/contador-mensal — cron da Vercel (vercel.json).
 * Autentica pelo Bearer CRON_SECRET (a Vercel envia esse header). Para cada
 * empresa com envio mensal ligado, envia o mês fechado que ainda não foi
 * enviado. Idempotente: rodar de novo no mesmo mês não reenvia.
 */
export async function GET(request: NextRequest) {
	const segredo = process.env.CRON_SECRET || process.env.CRON_SECRET_KEY;
	if (!segredo) {
		return NextResponse.json(
			{ error: 'CRON_SECRET não configurado.' },
			{ status: 500 },
		);
	}
	if (request.headers.get('authorization') !== `Bearer ${segredo}`) {
		return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
	}

	const periodo = mesAnterior();
	const contadores = await listarEnviosMensaisAtivos();
	const resultados = [];
	for (const c of contadores) {
		if (c.ultimo_envio_periodo === periodo) {
			resultados.push({
				companyId: c.company_id,
				periodo,
				ok: true,
				pulado: true,
			});
			continue;
		}
		const r = await enviarResumoMensal(c.company_id, periodo);
		resultados.push({ companyId: c.company_id, ...r });
	}
	return NextResponse.json({ periodo, resultados });
}
