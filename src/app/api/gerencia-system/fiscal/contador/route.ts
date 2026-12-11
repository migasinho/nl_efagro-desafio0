import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	type ContadorFiscalRow,
	getContadorFiscal,
	upsertContadorFiscal,
} from '@/lib/fiscal-db';

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

function paraResposta(c: ContadorFiscalRow | null) {
	if (!c) return null;
	return {
		nome: c.nome,
		email: c.email,
		envioMensal: c.envio_mensal,
		ultimoEnvioPeriodo: c.ultimo_envio_periodo,
		ultimoEnvioEm: c.ultimo_envio_em?.toISOString() ?? null,
		ultimoEnvioErro: c.ultimo_envio_erro,
	};
}

export async function GET() {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	return NextResponse.json(
		paraResposta(await getContadorFiscal(auth.companyId)),
	);
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const body = await request.json().catch(() => ({}));
	const emails = String(body.email ?? '')
		.split(/[,;]/)
		.map((e) => e.trim())
		.filter(Boolean);
	if (
		emails.length === 0 ||
		emails.length > 5 ||
		!emails.every((e) => EMAIL.test(e))
	) {
		return NextResponse.json(
			{ error: 'Informe de 1 a 5 e-mails válidos, separados por vírgula.' },
			{ status: 400 },
		);
	}
	const nome =
		String(body.nome ?? '')
			.trim()
			.slice(0, 120) || null;
	const salvo = await upsertContadorFiscal(auth.companyId, {
		nome,
		email: emails.join(', '),
		envio_mensal: body.envioMensal === true,
	});
	return NextResponse.json(paraResposta(salvo));
}
