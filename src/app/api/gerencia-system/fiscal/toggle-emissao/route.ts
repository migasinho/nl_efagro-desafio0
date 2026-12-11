import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAdmin } from '@/lib/fiscal-auth';
import {
	getDadosFiscaisEmpresaAny,
	updateDadosFiscaisEmpresa,
	upsertDadosFiscaisEmpresa,
} from '@/lib/fiscal-db';

export async function GET() {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const dados = await getDadosFiscaisEmpresaAny(companyId);
	return NextResponse.json({
		emissaoNfeAtiva: dados?.emissao_nfe_ativa ?? true,
	});
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const body = await request.json();
	const ativa = body.ativa ?? body.emissaoNfeAtiva ?? true;

	const existing = await getDadosFiscaisEmpresaAny(companyId);
	if (existing) {
		await updateDadosFiscaisEmpresa(companyId, { emissao_nfe_ativa: ativa });
	} else {
		await upsertDadosFiscaisEmpresa(companyId, {
			razao_social: 'Empresa',
			nome_fantasia: 'Empresa',
			cnpj: '00000000000000',
			inscricao_estadual: '000000000',
			codigo_regime_tributario: 1,
			logradouro: '',
			numero: '0',
			bairro: '',
			municipio: '',
			uf: 'SP',
			cep: '00000000',
			emissao_nfe_ativa: ativa,
		});
	}
	return NextResponse.json({ emissaoNfeAtiva: ativa });
}
