import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import { consultarCnpj } from '@/lib/nfe/consulta-cnpj-servidor';

/**
 * GET /api/clientes/consulta-cnpj?cnpj=
 * Dados públicos do CNPJ (Receita) para preencher o cadastro do cliente.
 */
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const r = await consultarCnpj(request.nextUrl.searchParams.get('cnpj'));
	if (!r.ok) {
		return NextResponse.json({ error: r.error }, { status: r.status });
	}
	return NextResponse.json(r.dados);
}
