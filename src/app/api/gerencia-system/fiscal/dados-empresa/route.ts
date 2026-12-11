import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	type DadosFiscaisEmpresaRow,
	getDadosFiscaisEmpresa,
	upsertDadosFiscaisEmpresa,
} from '@/lib/fiscal-db';

function toCamelCase(obj: DadosFiscaisEmpresaRow) {
	return {
		id: obj.id,
		companyId: obj.company_id,
		razaoSocial: obj.razao_social,
		nomeFantasia: obj.nome_fantasia,
		cnpj: obj.cnpj,
		inscricaoEstadual: obj.inscricao_estadual,
		inscricaoMunicipal: obj.inscricao_municipal,
		codigoRegimeTributario: obj.codigo_regime_tributario,
		logradouro: obj.logradouro,
		numero: obj.numero,
		complemento: obj.complemento,
		bairro: obj.bairro,
		municipio: obj.municipio,
		uf: obj.uf,
		cep: obj.cep,
		codigoMunicipio: obj.codigo_municipio,
		codigoPais: obj.codigo_pais,
		telefone: obj.telefone,
		email: obj.email,
		ambiente: obj.ambiente,
		serie: obj.serie,
		numeroNotaAtual: obj.numero_nota_atual,
		tipoCertificado: obj.tipo_certificado,
		certificadoUrl: obj.certificado_url,
		validadeCertificado: obj.validade_certificado?.toISOString() ?? null,
		serialNumberCertificado: obj.serial_number_certificado,
		cscId: obj.csc_id,
		cscToken: obj.csc_token,
		modeloDocumento: obj.modelo_documento,
		idEnotas: obj.id_enotas,
		emissaoNfeAtiva: obj.emissao_nfe_ativa,
		ativo: obj.ativo,
		createdAt: obj.created_at.toISOString(),
		updatedAt: obj.updated_at.toISOString(),
	};
}

export async function GET() {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const row = await getDadosFiscaisEmpresa(companyId);
	if (!row) {
		return NextResponse.json(null);
	}
	return NextResponse.json(toCamelCase(row));
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const body = await request.json();
	const data: Partial<Record<keyof DadosFiscaisEmpresaRow, unknown>> = {};
	const map: Record<string, string> = {
		razaoSocial: 'razao_social',
		nomeFantasia: 'nome_fantasia',
		inscricaoEstadual: 'inscricao_estadual',
		inscricaoMunicipal: 'inscricao_municipal',
		codigoRegimeTributario: 'codigo_regime_tributario',
		codigoMunicipio: 'codigo_municipio',
		codigoPais: 'codigo_pais',
		numeroNotaAtual: 'numero_nota_atual',
		tipoCertificado: 'tipo_certificado',
		validadeCertificado: 'validade_certificado',
		serialNumberCertificado: 'serial_number_certificado',
		cscId: 'csc_id',
		cscToken: 'csc_token',
		modeloDocumento: 'modelo_documento',
		idEnotas: 'id_enotas',
		emissaoNfeAtiva: 'emissao_nfe_ativa',
		createdAt: 'created_at',
		updatedAt: 'updated_at',
	};
	for (const [k, v] of Object.entries(body)) {
		const dbKey = (map[k] ?? k) as keyof DadosFiscaisEmpresaRow;
		if (v !== undefined && v !== null) {
			if (k === 'validadeCertificado' && typeof v === 'string') {
				data.validade_certificado = new Date(v) as unknown;
			} else {
				(data as Record<string, unknown>)[dbKey] = v;
			}
		}
	}
	const row = await upsertDadosFiscaisEmpresa(companyId, data);
	return NextResponse.json(toCamelCase(row));
}
