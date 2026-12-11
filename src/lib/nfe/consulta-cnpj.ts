/**
 * Dados públicos de um CNPJ (Receita, via BrasilAPI; CNPJá de reserva) para
 * preencher o cadastro do cliente e completar o destinatário da NF-e. Só a
 * empresa: o quadro de sócios não entra. A inscrição estadual não vem da
 * Receita (é cadastro estadual) e continua sendo digitada.
 *
 * Puro (sem servidor): quem consulta é `consulta-cnpj-servidor.ts`.
 */

import { maskCep, maskCnpj, maskPhone } from '@/lib/agro-masks';

export interface DadosCnpj {
	cnpj: string;
	razaoSocial: string;
	nomeFantasia: string;
	situacao: string;
	logradouro: string;
	numero: string;
	complemento: string;
	bairro: string;
	cidade: string;
	uf: string;
	cep: string;
	codigoMunicipio: string;
	telefone: string;
	email: string;
}

const t = (v: unknown) =>
	typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
const digitos = (v: unknown) => t(v).replace(/\D/g, '');
const semAcento = (v: unknown) =>
	t(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/** Dígito verificador do CNPJ (pesos 5..2,9..2 e 6..2,9..2). */
export function cnpjValido(v: unknown): boolean {
	const d = digitos(v);
	if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
	const dv = (n: number) => {
		let soma = 0;
		let peso = n - 7;
		for (let i = 0; i < n; i++) {
			soma += Number(d[i]) * peso;
			peso = peso === 2 ? 9 : peso - 1;
		}
		const r = soma % 11;
		return r < 2 ? 0 : 11 - r;
	};
	return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}

/** Resposta da BrasilAPI → campos do sistema. */
export function dadosDoCnpj(bruto: unknown, cnpj: string): DadosCnpj | null {
	if (!bruto || typeof bruto !== 'object') return null;
	const r = bruto as Record<string, unknown>;
	const razaoSocial = t(r.razao_social);
	if (!razaoSocial) return null;
	const logradouro = [t(r.descricao_tipo_de_logradouro), t(r.logradouro)]
		.filter(Boolean)
		.join(' ');
	return {
		cnpj,
		razaoSocial,
		nomeFantasia: t(r.nome_fantasia),
		situacao: t(r.descricao_situacao_cadastral),
		logradouro,
		numero: t(r.numero),
		complemento: t(r.complemento),
		bairro: t(r.bairro),
		cidade: t(r.municipio),
		uf: t(r.uf).toUpperCase(),
		cep: digitos(r.cep),
		codigoMunicipio: t(r.codigo_municipio_ibge),
		telefone: digitos(r.ddd_telefone_1),
		email: t(r.email).toLowerCase(),
	};
}

/** Resposta da CNPJá (open.cnpja.com/office/{cnpj}) → mesmos campos. */
export function dadosDoCnpja(bruto: unknown, cnpj: string): DadosCnpj | null {
	if (!bruto || typeof bruto !== 'object') return null;
	const r = bruto as Record<string, unknown>;
	const empresa = (r.company ?? {}) as Record<string, unknown>;
	const razaoSocial = t(empresa.name);
	if (!razaoSocial) return null;
	const end = (r.address ?? {}) as Record<string, unknown>;
	const telefone = Array.isArray(r.phones)
		? (r.phones[0] as Record<string, unknown> | undefined)
		: undefined;
	const email = Array.isArray(r.emails)
		? (r.emails[0] as Record<string, unknown> | undefined)
		: undefined;
	const status = (r.status ?? {}) as Record<string, unknown>;
	return {
		cnpj,
		razaoSocial,
		nomeFantasia: t(r.alias),
		situacao: t(status.text).toUpperCase(),
		logradouro: t(end.street),
		numero: t(end.number),
		complemento: t(end.details),
		bairro: t(end.district),
		cidade: t(end.city),
		uf: t(end.state).toUpperCase(),
		cep: digitos(end.zip),
		codigoMunicipio: t(end.municipality),
		telefone: `${t(telefone?.area)}${t(telefone?.number)}`.replace(/\D/g, ''),
		email: t(email?.address).toLowerCase(),
	};
}

/** Campos do cadastro do cliente que a consulta do CNPJ preenche. */
export interface ClienteEnderecoCnpj {
	nome?: string | null;
	cnpj?: string | null;
	tipoPessoa?: string | null;
	telefone?: string | null;
	email?: string | null;
	cep?: string | null;
	logradouro?: string | null;
	numero?: string | null;
	complemento?: string | null;
	bairro?: string | null;
	municipio?: string | null;
	uf?: string | null;
	codigoMunicipio?: string | null;
}

/** O logradouro da NF-e tem até 60 caracteres. */
const LOGRADOURO_MAX = 60;

/**
 * Dados do CNPJ no formato do cadastro (com as máscaras da tela).
 * `sobrescrever`: na tela, quem digitou o CNPJ quer o endereço da Receita
 * (troca o endereço inteiro); na emissão, só completa o que está vazio.
 * Nome, telefone e e-mail nunca são trocados quando já existem — o nome do
 * cliente costuma ser o apelido usado no dia a dia.
 */
export function camposDoClienteComCnpj(
	atual: ClienteEnderecoCnpj,
	dados: DadosCnpj,
	{ sobrescrever }: { sobrescrever: boolean },
): Partial<Record<keyof ClienteEnderecoCnpj, string>> {
	const novo: Partial<Record<keyof ClienteEnderecoCnpj, string>> = {};
	const vazio = (v: unknown) => !t(v);
	const por = (
		campo: keyof ClienteEnderecoCnpj,
		valor: string,
		sempre = sobrescrever,
	) => {
		if (!valor) return;
		if (sempre || vazio(atual[campo])) novo[campo] = valor;
	};
	por('nome', dados.razaoSocial, false);
	por('cnpj', maskCnpj(dados.cnpj), false);
	if (atual.tipoPessoa !== 'J') novo.tipoPessoa = 'J';
	por('telefone', dados.telefone ? maskPhone(dados.telefone) : '', false);
	por('email', dados.email, false);

	// Endereço vai junto (um CEP de um lugar com a rua de outro não serve).
	const endereco: Partial<Record<keyof ClienteEnderecoCnpj, string>> = {
		cep: dados.cep ? maskCep(dados.cep) : '',
		logradouro: dados.logradouro.slice(0, LOGRADOURO_MAX).trim(),
		numero: dados.numero,
		complemento: dados.complemento,
		bairro: dados.bairro,
		municipio: dados.cidade,
		uf: dados.uf,
		codigoMunicipio: /^\d{7}$/.test(dados.codigoMunicipio)
			? dados.codigoMunicipio
			: '',
	};
	const campos = Object.keys(endereco) as Array<keyof ClienteEnderecoCnpj>;
	const enderecoVazio = campos.every((c) => vazio(atual[c]));
	// Completar só os buracos de um endereço de OUTRA cidade misturaria dois
	// lugares (ex.: o código IBGE da sede num cliente cadastrado na filial).
	if (
		!sobrescrever &&
		!enderecoVazio &&
		!vazio(atual.municipio) &&
		semAcento(atual.municipio) !== semAcento(dados.cidade)
	) {
		return novo;
	}
	for (const c of campos) {
		const valor = endereco[c] ?? '';
		if (sobrescrever || enderecoVazio) {
			// Troca o endereço inteiro: o que a Receita não tem fica em branco
			// (não sobra complemento do endereço antigo).
			if (valor || !vazio(atual[c])) novo[c] = valor;
		} else if (vazio(atual[c]) && valor) {
			novo[c] = valor;
		}
	}
	return novo;
}
