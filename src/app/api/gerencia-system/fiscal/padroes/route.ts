import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import { getPadroesFiscais, savePadroesFiscais } from '@/lib/fiscal-db';

function toCamelCase(obj: {
	id: string;
	company_id: string;
	nome: string;
	ncm_padrao: string | null;
	cfop_saida_estado: number | null;
	cfop_saida_fora_estado: number | null;
	cfop_entrada_estado: number | null;
	cfop_entrada_fora_estado: number | null;
	principal: boolean;
	ordem: number;
}) {
	return {
		id: obj.id,
		companyId: obj.company_id,
		nome: obj.nome,
		ncmPadrao: obj.ncm_padrao,
		cfopSaidaEstado: obj.cfop_saida_estado,
		cfopSaidaForaEstado: obj.cfop_saida_fora_estado,
		cfopEntradaEstado: obj.cfop_entrada_estado,
		cfopEntradaForaEstado: obj.cfop_entrada_fora_estado,
		principal: obj.principal,
		ordem: obj.ordem,
	};
}

export async function GET() {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const rows = await getPadroesFiscais(companyId);
	return NextResponse.json(rows.map(toCamelCase));
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const body = await request.json();
	const padroes = Array.isArray(body.padroes) ? body.padroes : [];
	const mapped = padroes.slice(0, 4).map((p: Record<string, unknown>) => ({
		nome: String(p.nome ?? ''),
		ncm_padrao: p.ncmPadrao ? String(p.ncmPadrao) : undefined,
		cfop_saida_estado:
			p.cfopSaidaEstado != null ? Number(p.cfopSaidaEstado) : undefined,
		cfop_saida_fora_estado:
			p.cfopSaidaForaEstado != null ? Number(p.cfopSaidaForaEstado) : undefined,
		cfop_entrada_estado:
			p.cfopEntradaEstado != null ? Number(p.cfopEntradaEstado) : undefined,
		cfop_entrada_fora_estado:
			p.cfopEntradaForaEstado != null
				? Number(p.cfopEntradaForaEstado)
				: undefined,
		principal: Boolean(p.principal),
		ordem: p.ordem != null ? Number(p.ordem) : undefined,
	}));
	await savePadroesFiscais(companyId, mapped);
	const rows = await getPadroesFiscais(companyId);
	return NextResponse.json(rows.map(toCamelCase));
}
