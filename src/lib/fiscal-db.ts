/**
 * Acesso às tabelas fiscais (raw SQL - fora do Prisma)
 * DadosFiscaisEmpresa, ConfiguracaoFiscal, PadraoFiscal, NfeEmitida
 */

import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';

export interface DadosFiscaisEmpresaRow {
	id: string;
	company_id: string;
	razao_social: string;
	nome_fantasia: string;
	cnpj: string;
	inscricao_estadual: string;
	inscricao_municipal: string | null;
	codigo_regime_tributario: number;
	logradouro: string;
	numero: string;
	complemento: string | null;
	bairro: string;
	municipio: string;
	uf: string;
	cep: string;
	codigo_municipio: string | null;
	codigo_pais: string | null;
	telefone: string | null;
	email: string | null;
	ambiente: number;
	serie: number;
	numero_nota_atual: number;
	tipo_certificado: string | null;
	certificado_url: string | null;
	senha_certificado: string | null;
	validade_certificado: Date | null;
	serial_number_certificado: string | null;
	csc_id: string | null;
	csc_token: string | null;
	modelo_documento: string | null;
	id_enotas: string | null;
	emissao_nfe_ativa: boolean;
	ativo: boolean;
	created_at: Date;
	updated_at: Date;
}

export interface ConfiguracaoFiscalRow {
	id: string;
	company_id: string;
	tipo_emissao: number;
	forma_pagamento_padrao: number;
	tipo_impressao: number;
	ncm_padrao: string | null;
	cfop_saida_estado: number | null;
	cfop_saida_fora_estado: number | null;
	cfop_entrada_estado: number | null;
	cfop_entrada_fora_estado: number | null;
	aliquota_icms_padrao: number | null;
	aliquota_ipi_padrao: number | null;
	aliquota_pis_padrao: number | null;
	aliquota_cofins_padrao: number | null;
	icms_situacao_tributaria: string | null;
	icms_origem: number | null;
	pis_situacao_tributaria: string | null;
	cofins_situacao_tributaria: string | null;
	percentual_aproximado_tributos: number | null;
	ibs_cbs_classificacao: string | null;
	backup_automatico: boolean | null;
	dias_retencao_backup: number | null;
	observacoes: string | null;
	created_at: Date;
	updated_at: Date;
}

export interface PadraoFiscalRow {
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
	created_at: Date;
	updated_at: Date;
}

export async function getDadosFiscaisEmpresa(
	companyId: string,
): Promise<DadosFiscaisEmpresaRow | null> {
	const rows = await prisma.$queryRawUnsafe<DadosFiscaisEmpresaRow[]>(
		`SELECT * FROM "DadosFiscaisEmpresa" WHERE "company_id" = $1 AND "ativo" = true LIMIT 1`,
		companyId,
	);
	return rows[0] ?? null;
}

export async function getDadosFiscaisEmpresaById(
	id: string,
): Promise<DadosFiscaisEmpresaRow | null> {
	const rows = await prisma.$queryRawUnsafe<DadosFiscaisEmpresaRow[]>(
		`SELECT * FROM "DadosFiscaisEmpresa" WHERE "id" = $1 LIMIT 1`,
		id,
	);
	return rows[0] ?? null;
}

export async function getDadosFiscaisEmpresaAny(
	companyId: string,
): Promise<DadosFiscaisEmpresaRow | null> {
	const rows = await prisma.$queryRawUnsafe<DadosFiscaisEmpresaRow[]>(
		`SELECT * FROM "DadosFiscaisEmpresa" WHERE "company_id" = $1 LIMIT 1`,
		companyId,
	);
	return rows[0] ?? null;
}

export async function upsertDadosFiscaisEmpresa(
	companyId: string,
	data: Partial<Record<keyof DadosFiscaisEmpresaRow, unknown>>,
): Promise<DadosFiscaisEmpresaRow> {
	const existing = await getDadosFiscaisEmpresaAny(companyId);
	const now = new Date();

	if (existing) {
		const fields = [
			'razao_social',
			'nome_fantasia',
			'cnpj',
			'inscricao_estadual',
			'inscricao_municipal',
			'codigo_regime_tributario',
			'logradouro',
			'numero',
			'complemento',
			'bairro',
			'municipio',
			'uf',
			'cep',
			'codigo_municipio',
			'codigo_pais',
			'telefone',
			'email',
			'ambiente',
			'serie',
			'numero_nota_atual',
			'tipo_certificado',
			'certificado_url',
			'senha_certificado',
			'validade_certificado',
			'serial_number_certificado',
			'csc_id',
			'csc_token',
			'modelo_documento',
			'id_enotas',
			'emissao_nfe_ativa',
			'ativo',
		] as const;
		const values: unknown[] = [];
		const setParts: string[] = [];
		let i = 2;
		for (const f of fields) {
			if (data[f] !== undefined) {
				setParts.push(`"${f}" = $${i++}`);
				values.push(data[f]);
			}
		}
		if (setParts.length > 0) {
			setParts.push(`"updated_at" = $${i++}`);
			values.push(now);
			await prisma.$executeRawUnsafe(
				`UPDATE "DadosFiscaisEmpresa" SET ${setParts.join(', ')} WHERE "company_id" = $1`,
				companyId,
				...values,
			);
		}
		const updated = await getDadosFiscaisEmpresaAny(companyId);
		// biome-ignore lint/style/noNonNullAssertion: leitura logo após INSERT/UPDATE do mesmo registro, sempre encontrado
		return updated!;
	} else {
		const id = crypto.randomUUID();
		await prisma.$executeRawUnsafe(
			`INSERT INTO "DadosFiscaisEmpresa" (
        "id", "company_id", "razao_social", "nome_fantasia", "cnpj", "inscricao_estadual",
        "inscricao_municipal", "codigo_regime_tributario", "logradouro", "numero", "complemento",
        "bairro", "municipio", "uf", "cep", "codigo_municipio", "codigo_pais", "telefone", "email",
        "ambiente", "serie", "numero_nota_atual", "modelo_documento", "id_enotas", "emissao_nfe_ativa", "ativo"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26)`,
			id,
			companyId,
			data.razao_social ?? '',
			data.nome_fantasia ?? '',
			data.cnpj ?? '',
			data.inscricao_estadual ?? '',
			data.inscricao_municipal ?? null,
			data.codigo_regime_tributario ?? 1,
			data.logradouro ?? '',
			data.numero ?? '',
			data.complemento ?? null,
			data.bairro ?? '',
			data.municipio ?? '',
			data.uf ?? '',
			data.cep ?? '',
			data.codigo_municipio ?? null,
			data.codigo_pais ?? '1058',
			data.telefone ?? null,
			data.email ?? null,
			data.ambiente ?? 1,
			data.serie ?? 1,
			data.numero_nota_atual ?? 1,
			data.modelo_documento ?? '55',
			data.id_enotas ?? null,
			data.emissao_nfe_ativa ?? true,
			true,
		);
		const created = await getDadosFiscaisEmpresaById(id);
		// biome-ignore lint/style/noNonNullAssertion: leitura logo após INSERT/UPDATE do mesmo registro, sempre encontrado
		return created!;
	}
}

export async function updateDadosFiscaisEmpresa(
	companyId: string,
	data: Partial<Record<keyof DadosFiscaisEmpresaRow, unknown>>,
): Promise<void> {
	const keys = Object.keys(data).filter(
		(k) => !['id', 'company_id', 'created_at'].includes(k),
	);
	if (keys.length === 0) return;
	const setParts = keys.map((k, i) => `"${k}" = $${i + 2}`);
	const values = keys.map((k) => data[k as keyof DadosFiscaisEmpresaRow]);
	values.push(new Date());
	await prisma.$executeRawUnsafe(
		`UPDATE "DadosFiscaisEmpresa" SET ${setParts.join(', ')}, "updated_at" = $${values.length + 1} WHERE "company_id" = $1`,
		companyId,
		...values,
	);
}

export async function getConfiguracaoFiscal(
	companyId: string,
): Promise<ConfiguracaoFiscalRow | null> {
	const rows = await prisma.$queryRawUnsafe<ConfiguracaoFiscalRow[]>(
		`SELECT * FROM "ConfiguracaoFiscal" WHERE "company_id" = $1 LIMIT 1`,
		companyId,
	);
	return rows[0] ?? null;
}

export async function upsertConfiguracaoFiscal(
	companyId: string,
	data: Partial<Record<keyof ConfiguracaoFiscalRow, unknown>>,
): Promise<ConfiguracaoFiscalRow> {
	const existing = await getConfiguracaoFiscal(companyId);
	const now = new Date();

	if (existing) {
		const updates: string[] = [];
		const values: unknown[] = [];
		let i = 2;
		for (const [k, v] of Object.entries(data)) {
			if (['id', 'company_id', 'created_at'].includes(k)) continue;
			updates.push(`"${k}" = $${i++}`);
			values.push(v);
		}
		if (updates.length > 0) {
			updates.push(`"updated_at" = $${i++}`);
			values.push(now);
			await prisma.$executeRawUnsafe(
				`UPDATE "ConfiguracaoFiscal" SET ${updates.join(', ')} WHERE "company_id" = $1`,
				companyId,
				...values,
			);
		}
		const updated = await getConfiguracaoFiscal(companyId);
		// biome-ignore lint/style/noNonNullAssertion: leitura logo após INSERT/UPDATE do mesmo registro, sempre encontrado
		return updated!;
	} else {
		const id = crypto.randomUUID();
		await prisma.$executeRawUnsafe(
			`INSERT INTO "ConfiguracaoFiscal" (
        "id", "company_id", "tipo_emissao", "forma_pagamento_padrao", "tipo_impressao",
        "ncm_padrao", "cfop_saida_estado", "cfop_saida_fora_estado", "cfop_entrada_estado", "cfop_entrada_fora_estado",
        "aliquota_icms_padrao", "aliquota_ipi_padrao", "aliquota_pis_padrao", "aliquota_cofins_padrao",
        "icms_situacao_tributaria", "icms_origem", "pis_situacao_tributaria", "cofins_situacao_tributaria",
        "percentual_aproximado_tributos", "ibs_cbs_classificacao",
        "backup_automatico", "dias_retencao_backup", "observacoes"
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)`,
			id,
			companyId,
			data.tipo_emissao ?? 1,
			data.forma_pagamento_padrao ?? 99,
			data.tipo_impressao ?? 1,
			data.ncm_padrao ?? null,
			data.cfop_saida_estado ?? null,
			data.cfop_saida_fora_estado ?? null,
			data.cfop_entrada_estado ?? null,
			data.cfop_entrada_fora_estado ?? null,
			data.aliquota_icms_padrao ?? null,
			data.aliquota_ipi_padrao ?? null,
			data.aliquota_pis_padrao ?? null,
			data.aliquota_cofins_padrao ?? null,
			data.icms_situacao_tributaria ?? null,
			data.icms_origem ?? null,
			data.pis_situacao_tributaria ?? null,
			data.cofins_situacao_tributaria ?? null,
			data.percentual_aproximado_tributos ?? null,
			data.ibs_cbs_classificacao ?? null,
			data.backup_automatico ?? false,
			data.dias_retencao_backup ?? null,
			data.observacoes ?? null,
		);
		const created = await getConfiguracaoFiscal(companyId);
		// biome-ignore lint/style/noNonNullAssertion: leitura logo após INSERT/UPDATE do mesmo registro, sempre encontrado
		return created!;
	}
}

export async function getPadroesFiscais(
	companyId: string,
): Promise<PadraoFiscalRow[]> {
	return prisma.$queryRawUnsafe<PadraoFiscalRow[]>(
		`SELECT * FROM "PadraoFiscal" WHERE "company_id" = $1 ORDER BY "ordem" ASC`,
		companyId,
	);
}

export async function savePadroesFiscais(
	companyId: string,
	padroes: Array<{
		nome: string;
		ncm_padrao?: string;
		cfop_saida_estado?: number;
		cfop_saida_fora_estado?: number;
		cfop_entrada_estado?: number;
		cfop_entrada_fora_estado?: number;
		principal?: boolean;
		ordem?: number;
	}>,
): Promise<void> {
	await prisma.$executeRawUnsafe(
		`DELETE FROM "PadraoFiscal" WHERE "company_id" = $1`,
		companyId,
	);
	for (let i = 0; i < Math.min(padroes.length, 4); i++) {
		const p = padroes[i];
		const id = crypto.randomUUID();
		await prisma.$executeRawUnsafe(
			`INSERT INTO "PadraoFiscal" ("id", "company_id", "nome", "ncm_padrao", "cfop_saida_estado", "cfop_saida_fora_estado", "cfop_entrada_estado", "cfop_entrada_fora_estado", "principal", "ordem")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
			id,
			companyId,
			p.nome ?? '',
			p.ncm_padrao ?? null,
			p.cfop_saida_estado ?? null,
			p.cfop_saida_fora_estado ?? null,
			p.cfop_entrada_estado ?? null,
			p.cfop_entrada_fora_estado ?? null,
			p.principal ?? false,
			p.ordem ?? i + 1,
		);
	}
}

export interface NfeEmitidaRow {
	id: string;
	company_id: string;
	pedido_id: string | null; // NF-e emitida a partir de uma Venda (rota legada)
	fatura_id: string | null; // NF-e emitida a partir de uma Fatura (fluxo agro)
	tipo_operacao: string;
	chave_acesso: string | null;
	numero: number;
	serie: number;
	xml_url: string | null;
	data_emissao: Date;
	created_at: Date;
	id_enotas: string | null;
	status: string;
	protocolo: string | null;
	motivo_cancelamento: string | null;
	motivo_status: string | null;
	chave_referenciada: string | null;
	data_cancelamento: Date | null;
	valor_total: number | null;
	nome_cliente: string | null;
	pdf_url: string | null;
	updated_at: Date;
}

export async function getNfesEmitidas(
	companyId: string,
): Promise<NfeEmitidaRow[]> {
	return prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "company_id" = $1 ORDER BY "data_emissao" DESC`,
		companyId,
	);
}

export async function getNfesEmitidasByPedido(
	companyId: string,
	pedidoId: string,
): Promise<NfeEmitidaRow[]> {
	return prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "company_id" = $1 AND "pedido_id" = $2 ORDER BY "data_emissao" DESC`,
		companyId,
		pedidoId,
	);
}

export async function incrementNumeroNotaFiscal(
	companyId: string,
): Promise<number> {
	const row = await getDadosFiscaisEmpresa(companyId);
	if (!row) throw new Error('Dados fiscais não encontrados');
	const novoNumero = row.numero_nota_atual + 1;
	await prisma.$executeRawUnsafe(
		`UPDATE "DadosFiscaisEmpresa" SET "numero_nota_atual" = $2, "updated_at" = $3 WHERE "company_id" = $1`,
		companyId,
		novoNumero,
		new Date(),
	);
	return novoNumero;
}

export interface CartaCorrecaoRow {
	id: string;
	company_id: string;
	nfe_emitida_id: string;
	id_enotas: string | null;
	sequencia: number;
	texto_correcao: string;
	status: string;
	protocolo: string | null;
	data_evento: Date | null;
	xml_url: string | null;
	created_at: Date;
}

export interface InutilizacaoRow {
	id: string;
	company_id: string;
	id_enotas: string | null;
	serie: number;
	numero_inicial: number;
	numero_final: number;
	justificativa: string;
	status: string;
	protocolo: string | null;
	xml_url: string | null;
	ano: number;
	data_evento: Date | null;
	created_at: Date;
}

export interface NfeLogRow {
	id: string;
	company_id: string;
	nfe_emitida_id: string | null;
	acao: string;
	status_code: number | null;
	erro_codigo: string | null;
	erro_mensagem: string | null;
	payload_enviado: string | null;
	resposta_enotas: string | null;
	created_at: Date;
}

// ---------------------------------------------------------------------------
// NfeEmitida — funções extras
// ---------------------------------------------------------------------------

export async function getNfeEmitidaById(
	id: string,
): Promise<NfeEmitidaRow | null> {
	const rows = await prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "id" = $1 LIMIT 1`,
		id,
	);
	return rows[0] ?? null;
}

export async function getNfesByStatus(
	companyId: string,
	status: string,
): Promise<NfeEmitidaRow[]> {
	return prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "company_id" = $1 AND "status" = $2 ORDER BY "data_emissao" DESC`,
		companyId,
		status,
	);
}

export async function updateNfeEmitidaStatus(
	id: string,
	data: Partial<{
		status: string;
		protocolo: string;
		chave_acesso: string;
		xml_url: string;
		pdf_url: string;
		motivo_cancelamento: string;
		data_cancelamento: Date;
	}>,
): Promise<void> {
	const keys = Object.keys(data).filter(
		(k) => data[k as keyof typeof data] !== undefined,
	);
	if (keys.length === 0) return;
	const setParts = keys.map((k, i) => `"${k}" = $${i + 2}`);
	setParts.push(`"updated_at" = $${keys.length + 2}`);
	const values = keys.map((k) => data[k as keyof typeof data]);
	values.push(new Date());
	await prisma.$executeRawUnsafe(
		`UPDATE "NfeEmitida" SET ${setParts.join(', ')} WHERE "id" = $1`,
		id,
		...values,
	);
}

export async function insertNfeEmitida(data: {
	id: string;
	company_id: string;
	pedido_id?: string | null; // rota legada (emissão por Venda)
	fatura_id?: string | null; // fluxo agro (emissão por Fatura)
	tipo_operacao: string;
	chave_acesso: string | null;
	numero: number;
	serie: number;
	xml_url: string | null;
	id_enotas: string | null;
	status: string;
	valor_total: number | null;
	nome_cliente: string | null;
}): Promise<void> {
	await prisma.$executeRawUnsafe(
		`INSERT INTO "NfeEmitida" (
			"id", "company_id", "pedido_id", "fatura_id", "tipo_operacao", "chave_acesso",
			"numero", "serie", "xml_url", "data_emissao", "id_enotas", "status",
			"valor_total", "nome_cliente"
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
		data.id,
		data.company_id,
		data.pedido_id ?? null,
		data.fatura_id ?? null,
		data.tipo_operacao,
		data.chave_acesso,
		data.numero,
		data.serie,
		data.xml_url,
		new Date(),
		data.id_enotas,
		data.status,
		data.valor_total,
		data.nome_cliente,
	);
}

// ---------------------------------------------------------------------------
// Carta de Correção
// ---------------------------------------------------------------------------

export async function insertCartaCorrecao(data: {
	id: string;
	company_id: string;
	nfe_emitida_id: string;
	id_enotas: string | null;
	sequencia: number;
	texto_correcao: string;
	status: string;
}): Promise<void> {
	await prisma.$executeRawUnsafe(
		`INSERT INTO "CartaCorrecao" (
			"id", "company_id", "nfe_emitida_id", "id_enotas", "sequencia",
			"texto_correcao", "status"
		) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		data.id,
		data.company_id,
		data.nfe_emitida_id,
		data.id_enotas,
		data.sequencia,
		data.texto_correcao,
		data.status,
	);
}

export async function getCartasCorrecao(
	companyId: string,
	nfeEmitidaId?: string,
): Promise<CartaCorrecaoRow[]> {
	if (nfeEmitidaId) {
		return prisma.$queryRawUnsafe<CartaCorrecaoRow[]>(
			`SELECT * FROM "CartaCorrecao" WHERE "company_id" = $1 AND "nfe_emitida_id" = $2 ORDER BY "sequencia" ASC`,
			companyId,
			nfeEmitidaId,
		);
	}
	return prisma.$queryRawUnsafe<CartaCorrecaoRow[]>(
		`SELECT * FROM "CartaCorrecao" WHERE "company_id" = $1 ORDER BY "created_at" DESC`,
		companyId,
	);
}

export async function updateCartaCorrecao(
	id: string,
	data: Partial<{
		status: string;
		protocolo: string;
		xml_url: string;
		data_evento: Date;
	}>,
): Promise<void> {
	const keys = Object.keys(data).filter(
		(k) => data[k as keyof typeof data] !== undefined,
	);
	if (keys.length === 0) return;
	const setParts = keys.map((k, i) => `"${k}" = $${i + 2}`);
	const values = keys.map((k) => data[k as keyof typeof data]);
	await prisma.$executeRawUnsafe(
		`UPDATE "CartaCorrecao" SET ${setParts.join(', ')} WHERE "id" = $1`,
		id,
		...values,
	);
}

export async function getCartaCorrecaoById(
	id: string,
): Promise<CartaCorrecaoRow | null> {
	const rows = await prisma.$queryRawUnsafe<CartaCorrecaoRow[]>(
		`SELECT * FROM "CartaCorrecao" WHERE "id" = $1 LIMIT 1`,
		id,
	);
	return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Inutilização
// ---------------------------------------------------------------------------

export async function insertInutilizacao(data: {
	id: string;
	company_id: string;
	id_enotas: string | null;
	serie: number;
	numero_inicial: number;
	numero_final: number;
	justificativa: string;
	status: string;
	ano: number;
}): Promise<void> {
	await prisma.$executeRawUnsafe(
		`INSERT INTO "Inutilizacao" (
			"id", "company_id", "id_enotas", "serie", "numero_inicial",
			"numero_final", "justificativa", "status", "ano"
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
		data.id,
		data.company_id,
		data.id_enotas,
		data.serie,
		data.numero_inicial,
		data.numero_final,
		data.justificativa,
		data.status,
		data.ano,
	);
}

export async function getInutilizacoes(
	companyId: string,
): Promise<InutilizacaoRow[]> {
	try {
		return await prisma.$queryRawUnsafe<InutilizacaoRow[]>(
			`SELECT * FROM "Inutilizacao" WHERE "company_id" = $1 ORDER BY "created_at" DESC`,
			companyId,
		);
	} catch (e) {
		if (
			e instanceof Prisma.PrismaClientKnownRequestError &&
			e.code === 'P2010' &&
			String(e.message).includes('does not exist')
		) {
			return [];
		}
		throw e;
	}
}

export async function getInutilizacaoById(
	id: string,
): Promise<InutilizacaoRow | null> {
	const rows = await prisma.$queryRawUnsafe<InutilizacaoRow[]>(
		`SELECT * FROM "Inutilizacao" WHERE "id" = $1 LIMIT 1`,
		id,
	);
	return rows[0] ?? null;
}

export async function updateInutilizacao(
	id: string,
	data: Partial<{
		status: string;
		protocolo: string;
		xml_url: string;
		data_evento: Date;
	}>,
): Promise<void> {
	const keys = Object.keys(data).filter(
		(k) => data[k as keyof typeof data] !== undefined,
	);
	if (keys.length === 0) return;
	const setParts = keys.map((k, i) => `"${k}" = $${i + 2}`);
	const values = keys.map((k) => data[k as keyof typeof data]);
	await prisma.$executeRawUnsafe(
		`UPDATE "Inutilizacao" SET ${setParts.join(', ')} WHERE "id" = $1`,
		id,
		...values,
	);
}

// ---------------------------------------------------------------------------
// NfeLog — auditoria de interações com eNotas
// ---------------------------------------------------------------------------

export async function insertNfeLog(
	companyId: string,
	data: {
		nfe_emitida_id?: string;
		acao: string;
		status_code?: number;
		erro_codigo?: string;
		erro_mensagem?: string;
		payload_enviado?: string;
		resposta_enotas?: string;
	},
): Promise<void> {
	await prisma.$executeRawUnsafe(
		`INSERT INTO "NfeLog" (
			"id", "company_id", "nfe_emitida_id", "acao", "status_code",
			"erro_codigo", "erro_mensagem", "payload_enviado", "resposta_enotas"
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
		crypto.randomUUID(),
		companyId,
		data.nfe_emitida_id ?? null,
		data.acao,
		data.status_code ?? null,
		data.erro_codigo ?? null,
		data.erro_mensagem ?? null,
		data.payload_enviado ?? null,
		data.resposta_enotas ?? null,
	);
}

export async function atualizarNfeEmitidaDoEnotas(
	id: string,
	data: {
		status: string;
		numero: number | null;
		chave_acesso: string | null;
		xml_url: string | null;
		pdf_url: string | null;
		protocolo: string | null;
		motivo_status: string | null;
	},
): Promise<void> {
	await prisma.$executeRawUnsafe(
		`UPDATE "NfeEmitida" SET
			"status" = $2,
			"numero" = COALESCE($3, "numero"),
			"chave_acesso" = COALESCE($4, "chave_acesso"),
			"xml_url" = COALESCE($5, "xml_url"),
			"pdf_url" = COALESCE($6, "pdf_url"),
			"protocolo" = COALESCE($7, "protocolo"),
			"motivo_status" = $8,
			"updated_at" = now()
		WHERE "id" = $1`,
		id,
		data.status,
		data.numero,
		data.chave_acesso,
		data.xml_url,
		data.pdf_url,
		data.protocolo,
		data.motivo_status,
	);
}

/**
 * Grava a tentativa de emissão. Reemitir uma nota negada reutiliza o mesmo id
 * externo no eNotas; nesse caso atualiza a linha existente em vez de duplicar.
 */
export async function salvarTentativaNfe(data: {
	company_id: string;
	pedido_id: string | null;
	fatura_id: string | null;
	id_enotas: string;
	status: string;
	numero: number | null;
	serie: number;
	chave_acesso: string | null;
	xml_url: string | null;
	pdf_url: string | null;
	protocolo: string | null;
	motivo_status: string | null;
	valor_total: number | null;
	nome_cliente: string | null;
	/** Saida (padrão) ou Entrada (devolução). */
	tipo_operacao?: 'Saida' | 'Entrada';
	/** Devolução: chave da NF-e original. */
	chave_referenciada?: string | null;
}): Promise<string> {
	const existentes = await prisma.$queryRawUnsafe<{ id: string }[]>(
		`SELECT "id" FROM "NfeEmitida" WHERE "company_id" = $1 AND "id_enotas" = $2 ORDER BY "data_emissao" DESC LIMIT 1`,
		data.company_id,
		data.id_enotas,
	);
	const existente = existentes[0];
	if (existente) {
		await prisma.$executeRawUnsafe(
			`UPDATE "NfeEmitida" SET
				"status" = $2, "numero" = COALESCE($3, "numero"), "serie" = $4,
				"chave_acesso" = $5, "xml_url" = $6, "pdf_url" = $7, "protocolo" = $8,
				"motivo_status" = $9, "valor_total" = $10, "data_emissao" = now(),
				"chave_referenciada" = COALESCE($11, "chave_referenciada"),
				"updated_at" = now()
			WHERE "id" = $1`,
			existente.id,
			data.status,
			data.numero,
			data.serie,
			data.chave_acesso,
			data.xml_url,
			data.pdf_url,
			data.protocolo,
			data.motivo_status,
			data.valor_total,
			data.chave_referenciada ?? null,
		);
		return existente.id;
	}
	const id = crypto.randomUUID();
	await prisma.$executeRawUnsafe(
		`INSERT INTO "NfeEmitida" (
			"id", "company_id", "pedido_id", "fatura_id", "tipo_operacao", "chave_acesso",
			"numero", "serie", "xml_url", "pdf_url", "data_emissao", "id_enotas", "status",
			"protocolo", "motivo_status", "valor_total", "nome_cliente", "chave_referenciada"
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now(),$11,$12,$13,$14,$15,$16,$17)`,
		id,
		data.company_id,
		data.pedido_id,
		data.fatura_id,
		data.tipo_operacao ?? 'Saida',
		data.chave_acesso,
		data.numero ?? 0,
		data.serie,
		data.xml_url,
		data.pdf_url,
		data.id_enotas,
		data.status,
		data.protocolo,
		data.motivo_status,
		data.valor_total,
		data.nome_cliente,
		data.chave_referenciada ?? null,
	);
	return id;
}

/**
 * Notas da empresa emitidas entre duas datas (inclusive), no fuso de Brasília,
 * filtradas por status. `de`/`ate` no formato YYYY-MM-DD.
 */
export async function getNfesPorPeriodo(
	companyId: string,
	de: string,
	ate: string,
	statuses: string[],
): Promise<NfeEmitidaRow[]> {
	return prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida"
		 WHERE "company_id" = $1
		   AND "status" = ANY($4::text[])
		   AND (("data_emissao" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo')::date
		       BETWEEN $2::date AND $3::date
		 ORDER BY "data_emissao" ASC`,
		companyId,
		de,
		ate,
		statuses,
	);
}

// ---------------------------------------------------------------------------
// ContadorFiscal — destinatário do resumo mensal
// ---------------------------------------------------------------------------

export interface ContadorFiscalRow {
	id: string;
	company_id: string;
	nome: string | null;
	email: string;
	envio_mensal: boolean;
	ultimo_envio_periodo: string | null;
	ultimo_envio_em: Date | null;
	ultimo_envio_erro: string | null;
}

export async function getContadorFiscal(
	companyId: string,
): Promise<ContadorFiscalRow | null> {
	const rows = await prisma.$queryRawUnsafe<ContadorFiscalRow[]>(
		`SELECT * FROM "ContadorFiscal" WHERE "company_id" = $1 LIMIT 1`,
		companyId,
	);
	return rows[0] ?? null;
}

export async function upsertContadorFiscal(
	companyId: string,
	data: { nome: string | null; email: string; envio_mensal: boolean },
): Promise<ContadorFiscalRow> {
	await prisma.$executeRawUnsafe(
		`INSERT INTO "ContadorFiscal" ("id","company_id","nome","email","envio_mensal")
		 VALUES ($1,$2,$3,$4,$5)
		 ON CONFLICT ("company_id") DO UPDATE SET
		   "nome" = EXCLUDED."nome",
		   "email" = EXCLUDED."email",
		   "envio_mensal" = EXCLUDED."envio_mensal",
		   "updated_at" = now()`,
		crypto.randomUUID(),
		companyId,
		data.nome,
		data.email,
		data.envio_mensal,
	);
	// biome-ignore lint/style/noNonNullAssertion: leitura logo após o upsert
	return (await getContadorFiscal(companyId))!;
}

/** Registra o resultado do último envio (o período só avança no sucesso e nunca retrocede). */
export async function marcarEnvioContador(
	companyId: string,
	resultado: { periodo: string; erro: string | null },
): Promise<void> {
	await prisma.$executeRawUnsafe(
		`UPDATE "ContadorFiscal" SET
			"ultimo_envio_periodo" = CASE WHEN $3::text IS NULL AND $2 >= COALESCE("ultimo_envio_periodo", '') THEN $2 ELSE "ultimo_envio_periodo" END,
			"ultimo_envio_em" = CASE WHEN $3::text IS NULL THEN now() ELSE "ultimo_envio_em" END,
			"ultimo_envio_erro" = $3,
			"updated_at" = now()
		 WHERE "company_id" = $1`,
		companyId,
		resultado.periodo,
		resultado.erro,
	);
}

export async function listarEnviosMensaisAtivos(): Promise<
	ContadorFiscalRow[]
> {
	return prisma.$queryRawUnsafe<ContadorFiscalRow[]>(
		`SELECT * FROM "ContadorFiscal" WHERE "envio_mensal" = true AND "email" <> ''`,
	);
}

/** Empresa pelo id dela no eNotas (webhook). */
export async function getDadosFiscaisEmpresaPorEnotasId(
	idEnotas: string,
): Promise<DadosFiscaisEmpresaRow | null> {
	const rows = await prisma.$queryRawUnsafe<DadosFiscaisEmpresaRow[]>(
		`SELECT * FROM "DadosFiscaisEmpresa" WHERE "id_enotas" = $1 LIMIT 1`,
		idEnotas,
	);
	return rows[0] ?? null;
}

/** Nota da empresa por um dos ids externos do eNotas (webhook). */
export async function getNfeEmitidaPorIdEnotas(
	companyId: string,
	ids: string[],
	chaveAcesso = '',
): Promise<NfeEmitidaRow | null> {
	const rows = await prisma.$queryRawUnsafe<NfeEmitidaRow[]>(
		`SELECT * FROM "NfeEmitida" WHERE "company_id" = $1
		   AND ("id_enotas" = ANY($2::text[]) OR ($3 <> '' AND "chave_acesso" = $3))
		 ORDER BY "data_emissao" DESC LIMIT 1`,
		companyId,
		ids,
		chaveAcesso,
	);
	return rows[0] ?? null;
}
