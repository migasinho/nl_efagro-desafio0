/**
 * NF-e de devolução (eNotas): nota de ENTRADA com finalidade
 * "DevolucaoMercadoria" que referencia a chave da NF-e de venda original.
 * O CFOP segue a tabela de mapeamento da documentação do eNotas.
 */

// Venda original → devolução (documentação eNotas, "Tabela de Mapeamento de CFOP").
export const CFOP_DEVOLUCAO: Record<string, string> = {
	'5101': '1201',
	'6101': '2201',
	'5102': '1202',
	'6102': '2202',
};

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec =>
	v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {};
const txt = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => Number(v) || 0;

export interface ItemOriginal {
	indice: number;
	codigo: string;
	descricao: string;
	ncm: string;
	cfop: string;
	cfopDevolucao: string | null;
	unidadeMedida: string;
	quantidade: number;
	valorUnitario: number;
	valorTotal: number;
}

/** Itens da nota original (resposta de consulta do eNotas) para a tela de devolução. */
export function itensDaNotaOriginal(original: Rec): ItemOriginal[] {
	const itens = Array.isArray(original.itens) ? original.itens : [];
	return itens.map((raw, indice) => {
		const i = rec(raw);
		const cfop = txt(i.cfop);
		return {
			indice,
			codigo: txt(i.codigo),
			descricao: txt(i.descricao),
			ncm: txt(i.ncm),
			cfop,
			cfopDevolucao: CFOP_DEVOLUCAO[cfop] ?? null,
			unidadeMedida: txt(i.unidadeMedida) || 'UN',
			quantidade: num(i.quantidade),
			valorUnitario: num(i.valorUnitario),
			valorTotal: num(i.valorTotal),
		};
	});
}

export interface ItemDevolvido {
	indice: number;
	quantidade: number;
}

export class DevolucaoInvalidaError extends Error {}

export function montarPayloadDevolucao(params: {
	original: Rec;
	itens: ItemDevolvido[];
	idExterno: string;
	ambienteEmissao: 'Producao' | 'Homologacao';
	motivo: string;
}): { payload: Rec; valorTotal: number } {
	const { original, itens, idExterno, ambienteEmissao, motivo } = params;
	const chave = txt(original.chaveAcesso).replace(/\D/g, '');
	if (chave.length !== 44) {
		throw new DevolucaoInvalidaError(
			'A nota original não tem chave de acesso.',
		);
	}
	const itensOriginais = itensDaNotaOriginal(original);
	const rawItens = Array.isArray(original.itens) ? original.itens : [];
	if (itens.length === 0) {
		throw new DevolucaoInvalidaError(
			'Selecione ao menos um item para devolver.',
		);
	}

	let valorTotal = 0;
	const itensPayload = itens.map((sel) => {
		const o = itensOriginais[sel.indice];
		if (!o)
			throw new DevolucaoInvalidaError('Item da nota original não encontrado.');
		if (!(sel.quantidade > 0) || sel.quantidade > o.quantidade + 1e-9) {
			throw new DevolucaoInvalidaError(
				`Quantidade inválida para "${o.descricao}" (máximo ${o.quantidade}).`,
			);
		}
		if (!o.cfopDevolucao) {
			throw new DevolucaoInvalidaError(
				`CFOP ${o.cfop} sem correspondente de devolução conhecido (item "${o.descricao}").`,
			);
		}
		const imp = rec(rec(rawItens[sel.indice]).impostos);
		const ibsCbs = rec(imp.ibsCbs);
		valorTotal += sel.quantidade * o.valorUnitario;
		return {
			cfop: o.cfopDevolucao,
			codigo: o.codigo || String(sel.indice + 1),
			descricao: o.descricao,
			ncm: o.ncm,
			quantidade: sel.quantidade,
			unidadeMedida: o.unidadeMedida,
			valorUnitario: o.valorUnitario,
			frete: 0,
			impostos: {
				icms: {
					situacaoTributaria: txt(rec(imp.icms).situacaoTributaria),
					origem: num(rec(imp.icms).origem),
				},
				pis: { situacaoTributaria: txt(rec(imp.pis).situacaoTributaria) },
				cofins: { situacaoTributaria: txt(rec(imp.cofins).situacaoTributaria) },
				// Sem IBS/CBS a SEFAZ rejeita (1115); reaproveita a classificação da venda.
				...(txt(ibsCbs.classificacaoTributaria)
					? {
							ibsCbs: {
								classificacaoTributaria: txt(ibsCbs.classificacaoTributaria),
							},
						}
					: {}),
			},
		};
	});

	const c = rec(original.cliente);
	const e = rec(c.endereco);
	const contribuinte = txt(c.indicadorContribuinteICMS) === 'Contribuinte';
	const payload: Rec = {
		id: idExterno,
		ambienteEmissao,
		naturezaOperacao: 'Devolucao de venda',
		tipoOperacao: 'Entrada',
		finalidade: 'DevolucaoMercadoria',
		consumidorFinal: !contribuinte,
		enviarPorEmail: Boolean(txt(c.email)),
		nfeReferenciada: [{ chaveAcesso: chave }],
		cliente: {
			tipoPessoa: txt(c.tipoPessoa) || 'J',
			indicadorContribuinteICMS:
				txt(c.indicadorContribuinteICMS) || 'NaoContribuinte',
			nome: txt(c.nome),
			email: txt(c.email) || null,
			telefone: txt(c.telefone) || null,
			cpfCnpj: txt(c.cpfCnpj),
			inscricaoEstadual: txt(c.inscricaoEstadual) || null,
			endereco: {
				uf: txt(e.uf),
				cidade: txt(e.cidade),
				logradouro: txt(e.logradouro),
				numero: txt(e.numero) || 'S/N',
				complemento: txt(e.complemento) || null,
				bairro: txt(e.bairro),
				cep: txt(e.cep),
				codigoIbgeCidade: txt(e.cidadeCodigoIBGE) || null,
			},
		},
		itens: itensPayload,
		pedido: {
			presencaConsumidor: 'NaoSeAplica',
			// Devolução não tem pagamento (exemplo oficial do eNotas).
			pagamento: { formas: [{ tipo: 'SemPagamento', valor: 0 }] },
		},
		informacoesAdicionais: motivo,
	};
	return { payload, valorTotal: Math.round(valorTotal * 100) / 100 };
}
