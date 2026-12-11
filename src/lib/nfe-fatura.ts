/**
 * Monta o payload de NF-e (eNotas v2) a partir de uma Fatura agro.
 *
 * Os produtos agro não têm NCM/CFOP próprios — usamos os padrões fiscais da
 * empresa (`ConfiguracaoFiscal`). CFOP é escolhido comparando a UF da empresa
 * (emitente) com a UF do cliente (dentro × fora do estado).
 */

import type {
	ConfiguracaoFiscalRow,
	DadosFiscaisEmpresaRow,
} from '@/lib/fiscal-db';

export interface FaturaClienteFiscal {
	nome: string;
	tipoPessoa: string | null;
	cnpj: string | null;
	cpf: string | null;
	email: string | null;
	telefone: string | null;
	inscricaoEstadual: string | null;
	indicadorContribuinteICMS: string | null;
	cep: string | null;
	logradouro: string | null;
	numero: string | null;
	complemento: string | null;
	bairro: string | null;
	municipio: string | null;
	uf: string | null;
	codigoMunicipio: string | null;
}

export interface FaturaItemFiscal {
	produtoId: string;
	qtdKg: number;
	precoUnitario: number;
	total: number;
	/** Unidade em que o cliente comprou ("BJ" | "CX" | "kg"). */
	unidade?: string | null;
	/** Quantidade na unidade acima (ex.: 880 bandejas). */
	quantidade?: number | null;
	/** Gramas por bandeja nas linhas BJ (400, 500). */
	pesoBandejaG?: number | null;
	/** Preço por unidade acima (ex.: R$ 1,50 por bandeja). */
	precoUnidade?: number | null;
	produto?: { nome: string; unidadeVenda: string } | null;
}

const so = (v: string | null | undefined) => (v ?? '').replace(/\D/g, '');
const arred = (v: number, casas: number) => {
	const f = 10 ** casas;
	return Math.round((v + Number.EPSILON) * f) / f;
};
const fmtBr = (v: number, casas = 3) =>
	v.toLocaleString('pt-BR', { maximumFractionDigits: casas });

/**
 * Unidade comercial da NF-e (uCom) a partir da unidade em que o cliente
 * comprou. Bandeja sai como "BDJ" — é como o cliente dá entrada na nota.
 */
export function unidadeComercialNfe(unidade?: string | null): string {
	const u = (unidade ?? 'kg').trim().toLowerCase();
	if (u === 'bj' || u === 'bdj' || u.startsWith('bandeja')) return 'BDJ';
	if (u.startsWith('cx') || u.startsWith('caixa')) return 'CX';
	if (u === 'un' || u === 'und' || u.startsWith('unidade')) return 'UN';
	return 'KG';
}

/** Descrição do item na nota: em bandeja leva o peso ("... - BDJ 400G"). */
export function descricaoItemNfe(
	nome: string,
	unidadeNfe: string,
	pesoBandejaG?: number | null,
): string {
	const peso = Number(pesoBandejaG) || 0;
	if (unidadeNfe !== 'BDJ' || peso <= 0) return nome;
	const sufixo = `BDJ ${fmtBr(peso, 2).replace(/\./g, '')}G`;
	return nome.toUpperCase().includes(sufixo) ? nome : `${nome} - ${sufixo}`;
}

export interface ItemComercialNfe {
	produtoId: string;
	descricao: string;
	unidadeMedida: string;
	quantidade: number;
	valorUnitario: number;
	valorTotal: number;
	pesoBandejaG: number | null;
	qtdKg: number;
}

/**
 * Converte o item da fatura para a unidade comercial da nota. Item vendido em
 * bandeja/caixa vai na quantidade e no preço por bandeja/caixa; o kg fica só
 * como informação (peso líquido). Item em kg segue em kg.
 */
export function itemComercialNfe(it: FaturaItemFiscal): ItemComercialNfe {
	const nome = it.produto?.nome ?? 'Produto';
	const qtdKg = Number(it.qtdKg) || 0;
	const total = Number(it.total) || 0;
	const unidadeNfe = unidadeComercialNfe(it.unidade);
	const quantidade = Number(it.quantidade) || 0;

	if (unidadeNfe !== 'KG' && quantidade > 0) {
		const precoUnidade =
			Number(it.precoUnidade) > 0
				? Number(it.precoUnidade)
				: arred(total / quantidade, 4);
		const peso = Number(it.pesoBandejaG) || null;
		return {
			produtoId: it.produtoId,
			descricao: descricaoItemNfe(nome, unidadeNfe, peso),
			unidadeMedida: unidadeNfe,
			quantidade,
			valorUnitario: precoUnidade,
			valorTotal: arred(quantidade * precoUnidade, 2),
			pesoBandejaG: peso,
			qtdKg,
		};
	}

	const preco = Number(it.precoUnitario) || 0;
	return {
		produtoId: it.produtoId,
		descricao: nome,
		unidadeMedida: 'KG',
		quantidade: qtdKg,
		valorUnitario: preco,
		valorTotal: arred(qtdKg * preco, 2),
		pesoBandejaG: null,
		qtdKg,
	};
}

/**
 * Junta linhas iguais (mesmo produto, unidade, peso e preço) numa só linha da
 * nota — o cliente lança menos itens. A fatura continua com uma linha por venda.
 */
export function agruparItensNfe(itens: ItemComercialNfe[]): ItemComercialNfe[] {
	const grupos = new Map<string, ItemComercialNfe>();
	for (const it of itens) {
		const chave = [
			it.produtoId,
			it.descricao,
			it.unidadeMedida,
			it.pesoBandejaG ?? '',
			it.valorUnitario,
		].join('|');
		const atual = grupos.get(chave);
		if (!atual) {
			grupos.set(chave, { ...it });
			continue;
		}
		atual.quantidade = arred(atual.quantidade + it.quantidade, 3);
		atual.qtdKg = arred(atual.qtdKg + it.qtdKg, 3);
		atual.valorTotal = arred(atual.quantidade * atual.valorUnitario, 2);
	}
	return [...grupos.values()];
}

/** Texto de peso líquido para as informações complementares da nota. */
export function resumoPesoNfe(itens: ItemComercialNfe[]): string {
	const linhas = itens
		.filter((it) => it.unidadeMedida !== 'KG' && it.qtdKg > 0)
		.map((it) => {
			const peso = it.pesoBandejaG ? ` x ${fmtBr(it.pesoBandejaG, 2)} g` : '';
			return `${fmtBr(it.quantidade)} ${it.unidadeMedida}${peso} = ${fmtBr(it.qtdKg)} kg`;
		});
	if (linhas.length === 0) return '';
	const pesoTotal = itens.reduce((acc, it) => acc + it.qtdKg, 0);
	return `Peso liquido: ${linhas.join('; ')}. Peso liquido total: ${fmtBr(arred(pesoTotal, 3))} kg.`;
}

export function montarPayloadNfeDaFatura(params: {
	faturaId: string;
	valorTotal: number;
	prazoPagamentoDias: number;
	cliente: FaturaClienteFiscal;
	itens: FaturaItemFiscal[];
	dados: DadosFiscaisEmpresaRow;
	config: ConfiguracaoFiscalRow | null;
}): Record<string, unknown> {
	const {
		faturaId,
		valorTotal,
		prazoPagamentoDias,
		cliente,
		itens,
		dados,
		config,
	} = params;

	const mesmoEstado =
		!!dados.uf &&
		!!cliente.uf &&
		dados.uf.toUpperCase() === cliente.uf.toUpperCase();
	const cfop = mesmoEstado
		? (config?.cfop_saida_estado ?? 5102)
		: (config?.cfop_saida_fora_estado ?? 6102);
	const ncmPadrao = config?.ncm_padrao ?? '00000000';
	const cstIcms = config?.icms_situacao_tributaria || '102';
	const cstPis = config?.pis_situacao_tributaria || '07';
	const cstCofins = config?.cofins_situacao_tributaria || '07';
	const origemIcms = config?.icms_origem ?? 0;

	const itensNfe = agruparItensNfe(itens.map(itemComercialNfe));
	// O pagamento fecha com a soma das linhas da nota (quantidade × preço),
	// que é o total que a SEFAZ calcula. Sem itens, cai no total da fatura.
	const somaItens = arred(
		itensNfe.reduce((acc, it) => acc + it.valorTotal, 0),
		2,
	);
	const valorNota = itensNfe.length > 0 ? somaItens : Number(valorTotal) || 0;

	const contribuinte = cliente.indicadorContribuinteICMS ?? 'NaoContribuinte';
	const cpfCnpj =
		cliente.tipoPessoa === 'F'
			? so(cliente.cpf)
			: so(cliente.cnpj) || so(cliente.cpf);

	return {
		id: `fatura-${faturaId}`,
		ambienteEmissao: dados.ambiente === 2 ? 'Producao' : 'Homologacao',
		naturezaOperacao: 'Venda',
		tipoOperacao: 'Saida',
		finalidade: 'Normal',
		consumidorFinal: contribuinte !== 'ContribuinteICMS',
		enviarPorEmail: !!cliente.email,
		cliente: {
			tipoPessoa:
				cliente.tipoPessoa === 'J'
					? 'J'
					: cliente.tipoPessoa === 'F'
						? 'F'
						: 'J',
			nome: cliente.nome || 'Consumidor Final',
			email: cliente.email || null,
			telefone: so(cliente.telefone) || null,
			cpfCnpj: cpfCnpj || null,
			inscricaoEstadual: cliente.inscricaoEstadual || null,
			indicadorContribuinteICMS: contribuinte,
			endereco: {
				uf: cliente.uf || dados.uf || '',
				cidade: cliente.municipio || '',
				logradouro: cliente.logradouro || '',
				numero: cliente.numero || 'S/N',
				complemento: cliente.complemento || null,
				bairro: cliente.bairro || '',
				cep: so(cliente.cep) || '00000000',
				codigoIbgeCidade: cliente.codigoMunicipio || null,
			},
		},
		itens: itensNfe.map((it, idx) => ({
			cfop: String(cfop),
			codigo: it.produtoId || String(idx + 1),
			descricao: it.descricao,
			ncm: ncmPadrao,
			quantidade: it.quantidade,
			unidadeMedida: it.unidadeMedida,
			valorUnitario: it.valorUnitario,
			frete: 0,
			impostos: {
				icms: { situacaoTributaria: cstIcms, origem: origemIcms },
				pis: { situacaoTributaria: cstPis },
				cofins: { situacaoTributaria: cstCofins },
				...(config?.ibs_cbs_classificacao
					? {
							ibsCbs: { classificacaoTributaria: config.ibs_cbs_classificacao },
						}
					: {}),
			},
		})),
		pedido: {
			presencaConsumidor: 'OperacaoNaoPresencial',
			pagamento: {
				tipo: prazoPagamentoDias > 0 ? 'PagamentoAPrazo' : 'PagamentoAVista',
				formas: [{ tipo: 'Dinheiro', valor: valorNota }],
			},
		},
		informacoesAdicionais: [`Fatura ${faturaId}`, resumoPesoNfe(itensNfe)]
			.filter(Boolean)
			.join(' - '),
	};
}
