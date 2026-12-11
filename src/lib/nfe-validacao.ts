import { consultarNfe } from '@/lib/enotas-client';
import type {
	ConfiguracaoFiscalRow,
	DadosFiscaisEmpresaRow,
} from '@/lib/fiscal-db';

const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
const texto = (v: unknown) => String(v ?? '').trim();

export interface ClienteFiscal {
	nome?: string | null;
	cnpj?: string | null;
	cpf?: string | null;
	tipoPessoa?: string | null;
	inscricaoEstadual?: string | null;
	cep?: string | null;
	logradouro?: string | null;
	numero?: string | null;
	bairro?: string | null;
	municipio?: string | null;
	uf?: string | null;
	codigoMunicipio?: string | null;
	indicadorContribuinteICMS?: string | null;
}

/** Lista o que falta/está inválido no cadastro do cliente para emitir NF-e. */
export function validarClienteNfe(c: ClienteFiscal): string[] {
	const falta: string[] = [];
	if (!texto(c.nome)) falta.push('nome');

	const doc = digitos(c.cnpj) || digitos(c.cpf);
	const juridica = c.tipoPessoa === 'J' || (!c.tipoPessoa && doc.length > 11);
	if (juridica ? doc.length !== 14 : doc.length !== 11) {
		falta.push(juridica ? 'CNPJ (14 dígitos)' : 'CPF (11 dígitos)');
	}

	const logradouro = texto(c.logradouro);
	if (logradouro.length < 2 || logradouro.length > 60) {
		falta.push('logradouro (2 a 60 caracteres)');
	}
	if (!texto(c.bairro)) falta.push('bairro');
	if (!texto(c.municipio)) falta.push('município');
	if (!/^[A-Za-z]{2}$/.test(texto(c.uf))) falta.push('UF (2 letras)');
	const cep = digitos(c.cep);
	if (cep.length !== 8 || cep === '00000000') falta.push('CEP (8 dígitos)');
	if (digitos(c.codigoMunicipio).length !== 7) {
		falta.push('código IBGE do município (7 dígitos)');
	}
	if (
		c.indicadorContribuinteICMS === 'ContribuinteICMS' &&
		digitos(c.inscricaoEstadual).length === 0
	) {
		falta.push('inscrição estadual (cliente é contribuinte de ICMS)');
	}
	return falta;
}

/** Lista o que falta no cadastro fiscal da empresa para emitir NF-e. */
export function validarEmpresaNfe(
	dados: DadosFiscaisEmpresaRow,
	config: ConfiguracaoFiscalRow | null,
): string[] {
	const falta: string[] = [];
	if (digitos(dados.cnpj).length !== 14) falta.push('CNPJ');
	if (!texto(dados.inscricao_estadual)) falta.push('inscrição estadual');
	if (!texto(dados.logradouro)) falta.push('logradouro');
	if (!texto(dados.bairro)) falta.push('bairro');
	if (!texto(dados.municipio)) falta.push('município');
	if (digitos(dados.codigo_municipio).length !== 7) {
		falta.push('código IBGE do município');
	}
	if (digitos(dados.cep).length !== 8) falta.push('CEP');
	if (!config) {
		falta.push('Configuração Fiscal (NCM, CFOP e CST)');
		return falta;
	}
	const ncm = digitos(config.ncm_padrao);
	if (ncm.length !== 8 || ncm === '00000000') falta.push('NCM padrão');
	if (!config.cfop_saida_estado) falta.push('CFOP de saída no estado');
	if (!config.cfop_saida_fora_estado)
		falta.push('CFOP de saída fora do estado');
	if (!texto(config.icms_situacao_tributaria)) falta.push('CST/CSOSN do ICMS');
	if (!texto(config.pis_situacao_tributaria)) falta.push('CST do PIS');
	if (!texto(config.cofins_situacao_tributaria)) falta.push('CST da COFINS');
	return falta;
}

/** Junta os itens faltantes em mensagens legíveis para o usuário. */
export function mensagemPendencias(
	nomeCliente: string,
	cliente: string[],
	empresa: string[],
): string | null {
	const partes: string[] = [];
	if (cliente.length > 0) {
		partes.push(
			`Cadastro do cliente "${nomeCliente}": falta ${cliente.join(', ')}`,
		);
	}
	if (empresa.length > 0) {
		partes.push(`Cadastro fiscal da empresa: falta ${empresa.join(', ')}`);
	}
	return partes.length > 0 ? `${partes.join('. ')}.` : null;
}

export type StatusNfeLocal =
	| 'autorizada'
	| 'rejeitada'
	| 'cancelada'
	| 'processando';

export interface ResultadoNfe {
	status: StatusNfeLocal;
	motivo: string | null;
	numero: number | null;
	chaveAcesso: string | null;
	xmlUrl: string | null;
	pdfUrl: string | null;
	protocolo: string | null;
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : null);

/** Traduz a resposta de consulta do eNotas para o status usado no sistema. */
export function interpretarNfeEnotas(
	info: Record<string, unknown>,
): ResultadoNfe {
	const bruto = String(info.status ?? '').toLowerCase();
	const status: StatusNfeLocal = bruto.startsWith('autorizada')
		? 'autorizada'
		: bruto.startsWith('cancelada')
			? 'cancelada'
			: bruto.startsWith('negada') || bruto.startsWith('rejeit')
				? 'rejeitada'
				: 'processando';
	const motivo =
		str(info.motivoStatus) ?? str(info.statusSefaz) ?? str(info.motivo);
	return {
		status,
		motivo: motivo
			? motivo.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim()
			: null,
		numero: typeof info.numero === 'number' ? info.numero : null,
		chaveAcesso: str(info.chaveAcesso),
		xmlUrl: str(info.linkDownloadXml) ?? str(info.xmlUrl),
		pdfUrl: str(info.linkDanfe) ?? str(info.pdfUrl),
		protocolo: str(info.protocolo),
	};
}

/**
 * A emissão no eNotas é assíncrona. Consulta a nota por alguns segundos até a
 * SEFAZ responder (autorizada ou negada). Se não responder a tempo, devolve
 * `processando` e a sincronização posterior fecha o status.
 */
export async function aguardarResultadoNfe(
	empresaId: string,
	nfeId: string,
	{ timeoutMs = 25000, intervaloMs = 2500 } = {},
): Promise<ResultadoNfe> {
	const limite = Date.now() + timeoutMs;
	let ultimo: ResultadoNfe = {
		status: 'processando',
		motivo: null,
		numero: null,
		chaveAcesso: null,
		xmlUrl: null,
		pdfUrl: null,
		protocolo: null,
	};
	while (Date.now() < limite) {
		await new Promise((r) => setTimeout(r, intervaloMs));
		try {
			const info = await consultarNfe(empresaId, nfeId);
			ultimo = interpretarNfeEnotas(info as Record<string, unknown>);
			if (ultimo.status !== 'processando') return ultimo;
		} catch {
			// nota ainda não visível no eNotas: tenta de novo
		}
	}
	return ultimo;
}
