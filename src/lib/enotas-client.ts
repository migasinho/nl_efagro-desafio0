/**
 * Client centralizado para API eNotas Gateway v2
 * Substitui fetch duplicado nos routes fiscais
 */

const ENOTAS_BASE = 'https://api.enotasgw.com.br';

function getApiKey(): string {
	const key = process.env.ENOTASGW_API_KEY;
	if (!key) throw new Error('ENOTASGW_API_KEY não configurada');
	return key;
}

function headers(contentType = 'application/json'): Record<string, string> {
	const h: Record<string, string> = {
		Authorization: `Basic ${getApiKey()}`,
		Accept: 'application/json',
	};
	if (contentType) h['Content-Type'] = contentType;
	return h;
}

// ---------------------------------------------------------------------------
// Mapa de códigos SEFAZ → mensagem PT-BR + ação sugerida
// ---------------------------------------------------------------------------
const SEFAZ_ERROR_MAP: Record<string, { mensagem: string; acao: string }> = {
	'204': {
		mensagem: 'Duplicidade de NF-e',
		acao: 'Já existe uma nota com esta chave de acesso. Verifique a numeração.',
	},
	'207': {
		mensagem: 'CNPJ do emitente não cadastrado na SEFAZ',
		acao: 'Verifique o CNPJ da empresa emissora junto à SEFAZ do estado.',
	},
	'208': {
		mensagem: 'CNPJ do destinatário com dígito inválido',
		acao: 'Corrija o CNPJ do cliente.',
	},
	'209': {
		mensagem: 'IE do emitente inválida',
		acao: 'Verifique a Inscrição Estadual da empresa emissora.',
	},
	'210': {
		mensagem: 'IE do destinatário inválida',
		acao: 'Verifique a Inscrição Estadual do cliente.',
	},
	'218': {
		mensagem: 'NF-e já está registrada para esta chave de acesso',
		acao: 'A numeração já foi utilizada. Verifique o sequencial.',
	},
	'233': {
		mensagem: 'IE do destinatário não informada',
		acao: 'Informe a Inscrição Estadual do destinatário.',
	},
	'236': {
		mensagem: 'Chave de acesso inválida',
		acao: 'Verifique a chave de acesso informada.',
	},
	'252': {
		mensagem: 'Ambiente informado diverge do ambiente de recebimento',
		acao: 'Verifique se está usando Homologação ou Produção corretamente.',
	},
	'301': {
		mensagem: 'Uso denegado pela SEFAZ',
		acao: 'O emitente está com irregularidades fiscais. Regularize a situação junto à SEFAZ.',
	},
	'302': {
		mensagem: 'Uso denegado — destinatário irregular',
		acao: 'O destinatário está com irregularidades na SEFAZ.',
	},
	'501': {
		mensagem: 'Prazo de cancelamento excedido',
		acao: 'O prazo para cancelamento desta NF-e já expirou.',
	},
	'539': {
		mensagem: 'CPF do destinatário inválido',
		acao: 'Verifique o CPF informado para o cliente.',
	},
	'540': {
		mensagem: 'CNPJ do destinatário inválido',
		acao: 'Verifique o CNPJ informado para o cliente.',
	},
	'573': {
		mensagem: 'Duplicidade de NF-e com diferença na chave de acesso',
		acao: 'Já existe uma NF-e com este número/série. Corrija a numeração.',
	},
	'587': {
		mensagem: 'NCM inválido',
		acao: 'Verifique o código NCM dos produtos.',
	},
	'588': {
		mensagem: 'CFOP inválido',
		acao: 'Verifique o código CFOP dos itens.',
	},
	'694': {
		mensagem: 'NF-e já cancelada anteriormente',
		acao: 'Esta nota já foi cancelada.',
	},
	'770': {
		mensagem: 'Carta de Correção: texto deve ter entre 15 e 1000 caracteres',
		acao: 'Ajuste o tamanho do texto da correção.',
	},
};

// ---------------------------------------------------------------------------
// Classe de erro estruturada
// ---------------------------------------------------------------------------
export class EnotasApiError extends Error {
	statusCode: number;
	errorCode: string | null;
	details: string[];
	rawResponse: string;
	userMessage: string;
	suggestedAction: string;

	constructor(
		statusCode: number,
		rawResponse: string,
		errorCode: string | null = null,
		details: string[] = [],
	) {
		const parsed = parseSefazError(errorCode, rawResponse);
		super(parsed.mensagem);
		this.name = 'EnotasApiError';
		this.statusCode = statusCode;
		this.errorCode = errorCode;
		this.details = details;
		this.rawResponse = rawResponse;
		this.userMessage = parsed.mensagem;
		this.suggestedAction = parsed.acao;
	}
}

function parseSefazError(
	code: string | null,
	raw: string,
): { mensagem: string; acao: string } {
	if (code && SEFAZ_ERROR_MAP[code]) return SEFAZ_ERROR_MAP[code];

	// Tentar extrair do JSON de resposta
	try {
		const json = JSON.parse(raw);
		if (json.motivoStatus) {
			return {
				mensagem: json.motivoStatus,
				acao: json.codigoStatus
					? (SEFAZ_ERROR_MAP[String(json.codigoStatus)]?.acao ??
						'Verifique os dados e tente novamente.')
					: 'Verifique os dados e tente novamente.',
			};
		}
		if (json.errors && Array.isArray(json.errors)) {
			const msgs = json.errors.map(
				(e: { field?: string; message?: string }) =>
					`${e.field ? `${e.field}: ` : ''}${e.message ?? ''}`,
			);
			return {
				mensagem: `Erro de validação: ${msgs.join('; ')}`,
				acao: 'Corrija os campos indicados e tente novamente.',
			};
		}
		if (json.message) {
			return {
				mensagem: json.message,
				acao: 'Verifique os dados e tente novamente.',
			};
		}
	} catch {
		// nao é JSON
	}

	return {
		mensagem: raw.slice(0, 300) || 'Erro desconhecido na API eNotas',
		acao: 'Tente novamente ou entre em contato com o suporte.',
	};
}

// ---------------------------------------------------------------------------
// Request base
// ---------------------------------------------------------------------------
async function enotasRequest<T>(
	path: string,
	method: string,
	body?: unknown,
	isFormData = false,
): Promise<T> {
	const opts: RequestInit = {
		method,
		headers: isFormData
			? { Authorization: `Basic ${getApiKey()}`, Accept: 'application/json' }
			: headers(),
	};
	if (body) {
		opts.body = isFormData ? (body as FormData) : JSON.stringify(body);
	}
	const res = await fetch(`${ENOTAS_BASE}${path}`, opts);
	if (!res.ok) {
		const errText = await res.text();
		let errorCode: string | null = null;
		let details: string[] = [];
		try {
			const j = JSON.parse(errText);
			errorCode = j.codigoStatus ? String(j.codigoStatus) : null;
			if (j.errors) {
				details = (j.errors as Array<{ field?: string; message?: string }>).map(
					(e) => `${e.field ?? ''}: ${e.message ?? ''}`,
				);
			}
		} catch {
			// raw text
		}
		throw new EnotasApiError(res.status, errText, errorCode, details);
	}
	const contentType = res.headers.get('content-type') ?? '';
	if (contentType.includes('application/json')) {
		return res.json() as Promise<T>;
	}
	// Para respostas XML ou text
	return res.text() as unknown as T;
}

// ---------------------------------------------------------------------------
// Empresas
// ---------------------------------------------------------------------------
export interface EnotasEmpresa {
	id?: string;
	cnpj?: string;
	razaoSocial?: string;
	nomeFantasia?: string;
	[key: string]: unknown;
}

export async function consultarEmpresa(
	empresaId: string,
): Promise<EnotasEmpresa> {
	return enotasRequest<EnotasEmpresa>(`/v2/empresas/${empresaId}`, 'GET');
}

// O eNotas não expõe PUT /v2/empresas/{id} (responde 404 "no Route matched").
// Incluir e alterar são o mesmo POST /v2/empresas; quando o id já existe ele
// vai no corpo para o eNotas atualizar a empresa em vez de criar outra.
export async function incluirAlterarEmpresa(
	data: Record<string, unknown>,
	empresaId?: string,
): Promise<EnotasEmpresa | string> {
	// POST pode retornar: GUID string pura (text/plain) ou { empresaId: "..." }
	return enotasRequest<string | EnotasEmpresa>(
		'/v2/empresas',
		'POST',
		empresaId ? { ...data, id: empresaId } : data,
	);
}

export async function vincularCertificado(
	empresaId: string,
	formData: FormData,
): Promise<unknown> {
	return enotasRequest(
		`/v2/empresas/${empresaId}/certificadoDigital`,
		'POST',
		formData,
		true,
	);
}

// ---------------------------------------------------------------------------
// NF-e
// ---------------------------------------------------------------------------
export interface EmitirNfeResponse {
	id?: string;
	numero?: number;
	chaveAcesso?: string;
	xmlUrl?: string;
}

export interface ConsultarNfeResponse {
	id?: string;
	status?: string;
	motivoStatus?: string;
	codigoStatus?: number;
	numero?: number;
	serie?: number;
	chaveAcesso?: string;
	xmlUrl?: string;
	pdfUrl?: string;
	protocolo?: string;
	dataAutorizacao?: string;
	[key: string]: unknown;
}

export async function emitirNfe(
	empresaId: string,
	payload: Record<string, unknown>,
): Promise<EmitirNfeResponse> {
	return enotasRequest<EmitirNfeResponse>(
		`/v2/empresas/${empresaId}/nf-e`,
		'POST',
		payload,
	);
}

export async function consultarNfe(
	empresaId: string,
	nfeId: string,
): Promise<ConsultarNfeResponse> {
	return enotasRequest<ConsultarNfeResponse>(
		`/v2/empresas/${empresaId}/nf-e/${nfeId}`,
		'GET',
	);
}

export async function cancelarNfe(
	empresaId: string,
	nfeId: string,
	motivo?: string,
): Promise<unknown> {
	return enotasRequest(
		`/v2/empresas/${empresaId}/nf-e/${nfeId}`,
		'DELETE',
		motivo ? { motivo } : undefined,
	);
}

// ---------------------------------------------------------------------------
// Carta de Correção
// ---------------------------------------------------------------------------
export interface CartaCorrecaoPayload {
	id: string;
	ambienteEmissao: 'Homologacao' | 'Producao';
	numero: number;
	correcao: string;
	nfe: { chaveAcesso: string };
}

export interface CartaCorrecaoResponse {
	id?: string;
	status?: string;
	protocolo?: string;
	xmlUrl?: string;
	[key: string]: unknown;
}

export async function emitirCartaCorrecao(
	empresaId: string,
	payload: CartaCorrecaoPayload,
): Promise<CartaCorrecaoResponse> {
	return enotasRequest<CartaCorrecaoResponse>(
		`/v2/empresas/${empresaId}/nf-e/cartaCorrecao`,
		'POST',
		payload,
	);
}

export async function consultarCartaCorrecao(
	empresaId: string,
	ccId: string,
): Promise<CartaCorrecaoResponse> {
	return enotasRequest<CartaCorrecaoResponse>(
		`/v2/empresas/${empresaId}/nf-e/cartaCorrecao/${ccId}`,
		'GET',
	);
}

export async function xmlCartaCorrecao(
	empresaId: string,
	ccId: string,
): Promise<string> {
	return enotasRequest<string>(
		`/v2/empresas/${empresaId}/nf-e/cartaCorrecao/${ccId}/xml`,
		'GET',
	);
}

// ---------------------------------------------------------------------------
// Inutilização
// ---------------------------------------------------------------------------
export interface InutilizacaoPayload {
	id: string;
	ambienteEmissao: 'Homologacao' | 'Producao';
	serie: string;
	numeroInicial: number;
	numeroFinal: number;
	justificativa: string;
}

export interface InutilizacaoResponse {
	id?: string;
	status?: string;
	protocolo?: string;
	xmlUrl?: string;
	[key: string]: unknown;
}

export async function inutilizarNumeracao(
	empresaId: string,
	payload: InutilizacaoPayload,
): Promise<InutilizacaoResponse> {
	return enotasRequest<InutilizacaoResponse>(
		`/v2/empresas/${empresaId}/nf-e/inutilizacao`,
		'POST',
		payload,
	);
}

export async function consultarInutilizacao(
	empresaId: string,
	inutId: string,
): Promise<InutilizacaoResponse> {
	return enotasRequest<InutilizacaoResponse>(
		`/v2/empresas/${empresaId}/nf-e/inutilizacao/${inutId}`,
		'GET',
	);
}

export async function xmlInutilizacao(
	empresaId: string,
	inutId: string,
): Promise<string> {
	return enotasRequest<string>(
		`/v2/empresas/${empresaId}/nf-e/inutilizacao/${inutId}/xml`,
		'GET',
	);
}

// ---------------------------------------------------------------------------
// Listar empresas cadastradas na conta eNotas
// ---------------------------------------------------------------------------
export interface EnotasEmpresaListItem {
	id: string;
	cnpj: string;
	razaoSocial: string;
	nomeFantasia: string;
	inscricaoEstadual?: string;
}

type EnotasEmpresasListResponse =
	| EnotasEmpresaListItem[]
	| { totalRecords?: number; data?: EnotasEmpresaListItem[] };

function parseEmpresasListResponse(
	result: EnotasEmpresasListResponse,
): EnotasEmpresaListItem[] {
	if (Array.isArray(result)) return result;
	if (
		result &&
		typeof result === 'object' &&
		'data' in result &&
		Array.isArray(result.data)
	) {
		return result.data;
	}
	return [];
}

export async function listarEmpresas(): Promise<EnotasEmpresaListItem[]> {
	const result = await enotasRequest<EnotasEmpresasListResponse>(
		'/v2/empresas?pageNumber=0&pageSize=50',
		'GET',
	);
	return parseEmpresasListResponse(result);
}

export type EnotasBuscaEmpresaBy = 'razao_social' | 'nome_fantasia' | 'CNPJ';

/** Lista empresas com filtro server-side (API eNotas v2). */
export async function buscarEmpresasEnotas(params: {
	searchBy: EnotasBuscaEmpresaBy;
	searchTerm: string;
	pageNumber?: number;
	pageSize?: number;
}): Promise<EnotasEmpresaListItem[]> {
	const pageNumber = params.pageNumber ?? 0;
	const pageSize = params.pageSize ?? 10;
	const q = new URLSearchParams({
		searchBy: params.searchBy,
		searchTerm: params.searchTerm.trim(),
		pageNumber: String(pageNumber),
		pageSize: String(pageSize),
	});
	const result = await enotasRequest<EnotasEmpresasListResponse>(
		`/v2/empresas?${q.toString()}`,
		'GET',
	);
	return parseEmpresasListResponse(result);
}

// ---------------------------------------------------------------------------
// Extrair ID da empresa da resposta do POST /v2/empresas
// O eNotas pode retornar: string pura (GUID), { empresaId }, ou { id }
// ---------------------------------------------------------------------------
export function extractEnotasId(response: unknown): string | null {
	// Caso 1: String pura (GUID retornado como text/plain ou string JSON)
	if (typeof response === 'string') {
		const trimmed = response.trim().replace(/^"|"$/g, '');
		if (trimmed.length > 0) return trimmed;
	}
	// Caso 2: Objeto com empresaId ou id
	if (response && typeof response === 'object') {
		const obj = response as Record<string, unknown>;
		if (typeof obj.empresaId === 'string' && obj.empresaId)
			return obj.empresaId;
		if (typeof obj.id === 'string' && obj.id) return obj.id;
	}
	return null;
}

// ---------------------------------------------------------------------------
// Helper: resposta de erro padronizada para routes
// ---------------------------------------------------------------------------
export function enotasErrorResponse(err: unknown) {
	if (err instanceof EnotasApiError) {
		return {
			error: err.userMessage,
			errorCode: err.errorCode,
			details: err.details,
			action: err.suggestedAction,
		};
	}
	return {
		error:
			err instanceof Error
				? err.message
				: 'Erro interno ao processar requisição fiscal',
		errorCode: null,
		details: [],
		action: 'Tente novamente ou entre em contato com o suporte.',
	};
}

export function enotasErrorStatus(err: unknown): number {
	if (err instanceof EnotasApiError) {
		return err.statusCode >= 500 ? 502 : 400;
	}
	return 500;
}
