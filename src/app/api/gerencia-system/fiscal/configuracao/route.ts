import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	type ConfiguracaoFiscalRow,
	getConfiguracaoFiscal,
	upsertConfiguracaoFiscal,
} from '@/lib/fiscal-db';

function toCamelCase(obj: ConfiguracaoFiscalRow) {
	return {
		id: obj.id,
		companyId: obj.company_id,
		tipoEmissao: obj.tipo_emissao,
		formaPagamentoPadrao: obj.forma_pagamento_padrao,
		tipoImpressao: obj.tipo_impressao,
		ncmPadrao: obj.ncm_padrao,
		cfopSaidaEstado: obj.cfop_saida_estado,
		cfopSaidaForaEstado: obj.cfop_saida_fora_estado,
		cfopEntradaEstado: obj.cfop_entrada_estado,
		cfopEntradaForaEstado: obj.cfop_entrada_fora_estado,
		aliquotaIcmsPadrao:
			obj.aliquota_icms_padrao != null
				? Number(obj.aliquota_icms_padrao)
				: null,
		aliquotaIpiPadrao:
			obj.aliquota_ipi_padrao != null ? Number(obj.aliquota_ipi_padrao) : null,
		aliquotaPisPadrao:
			obj.aliquota_pis_padrao != null ? Number(obj.aliquota_pis_padrao) : null,
		aliquotaCofinsPadrao:
			obj.aliquota_cofins_padrao != null
				? Number(obj.aliquota_cofins_padrao)
				: null,
		icmsSituacaoTributaria: obj.icms_situacao_tributaria,
		icmsOrigem: obj.icms_origem,
		pisSituacaoTributaria: obj.pis_situacao_tributaria,
		cofinsSituacaoTributaria: obj.cofins_situacao_tributaria,
		percentualAproximadoTributos:
			obj.percentual_aproximado_tributos != null
				? Number(obj.percentual_aproximado_tributos)
				: null,
		ibsCbsClassificacao: obj.ibs_cbs_classificacao,
		backupAutomatico: obj.backup_automatico,
		diasRetencaoBackup: obj.dias_retencao_backup,
		observacoes: obj.observacoes,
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
	const row = await getConfiguracaoFiscal(companyId);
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
	const map: Record<string, string> = {
		tipoEmissao: 'tipo_emissao',
		formaPagamentoPadrao: 'forma_pagamento_padrao',
		tipoImpressao: 'tipo_impressao',
		ncmPadrao: 'ncm_padrao',
		cfopSaidaEstado: 'cfop_saida_estado',
		cfopSaidaForaEstado: 'cfop_saida_fora_estado',
		cfopEntradaEstado: 'cfop_entrada_estado',
		cfopEntradaForaEstado: 'cfop_entrada_fora_estado',
		aliquotaIcmsPadrao: 'aliquota_icms_padrao',
		aliquotaIpiPadrao: 'aliquota_ipi_padrao',
		aliquotaPisPadrao: 'aliquota_pis_padrao',
		aliquotaCofinsPadrao: 'aliquota_cofins_padrao',
		icmsSituacaoTributaria: 'icms_situacao_tributaria',
		icmsOrigem: 'icms_origem',
		pisSituacaoTributaria: 'pis_situacao_tributaria',
		cofinsSituacaoTributaria: 'cofins_situacao_tributaria',
		percentualAproximadoTributos: 'percentual_aproximado_tributos',
		ibsCbsClassificacao: 'ibs_cbs_classificacao',
		backupAutomatico: 'backup_automatico',
		diasRetencaoBackup: 'dias_retencao_backup',
	};
	const data: Partial<Record<keyof ConfiguracaoFiscalRow, unknown>> = {};
	for (const [k, v] of Object.entries(body)) {
		// Só persiste chaves conhecidas (evita tentar gravar colunas
		// inexistentes como "id"/"companyId"/"createdAt" que o form
		// reenvia junto por ter vindo do GET).
		const dbKey = map[k];
		if (dbKey && v !== undefined && v !== null) {
			(data as Record<string, unknown>)[dbKey as keyof ConfiguracaoFiscalRow] =
				v;
		}
	}
	const row = await upsertConfiguracaoFiscal(companyId, data);
	return NextResponse.json(toCamelCase(row));
}
