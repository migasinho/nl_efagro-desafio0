/**
 * NF-e de fatura com itens vendidos em bandeja: tem de sair em BDJ, com a
 * quantidade e o preço por bandeja (e não em kg com preço por kg equivalente).
 *
 * Caso real: NF-e nº 20 da Morangos Coimbra (14/10/2026), que saiu em KG
 * (352 kg × 3,75 …) quando a venda foi 880 BDJ de 400 g × R$ 1,50.
 *
 * Rodar: npx tsx scripts/testes/nfe-fatura-bandeja.ts
 */
import type {
	ConfiguracaoFiscalRow,
	DadosFiscaisEmpresaRow,
} from '../../src/lib/fiscal-db';
import {
	type FaturaItemFiscal,
	montarPayloadNfeDaFatura,
	unidadeComercialNfe,
} from '../../src/lib/nfe-fatura';

let falhas = 0;
function ok(cond: unknown, msg: string) {
	if (cond) console.log(`  ✓ ${msg}`);
	else {
		falhas++;
		console.error(`  ✗ ${msg}`);
	}
}

const P400 = 'a65dfebe-82d8-480f-873d-9274cf3e9460';
const P500 = '11689e2e-1646-4360-9c3f-1b5457372c2e';
const produto = { nome: 'BATATA BAROA EMBALADA', unidadeVenda: 'kg' };

// Como a fatura grava hoje: kg + preço por kg, e agora também a unidade da venda.
const bj = (
	produtoId: string,
	bandejas: number,
	pesoG: number,
	preco: number,
): FaturaItemFiscal => {
	const qtdKg = (bandejas * pesoG) / 1000;
	const total = bandejas * preco;
	return {
		produtoId,
		qtdKg,
		precoUnitario: Math.round((total / qtdKg) * 100) / 100,
		total,
		unidade: 'BJ',
		quantidade: bandejas,
		pesoBandejaG: pesoG,
		precoUnidade: preco,
		produto,
	};
};

const itens: FaturaItemFiscal[] = [
	bj(P400, 880, 400, 1.5), // 352 kg × 3,75 = 1.320
	bj(P500, 500, 500, 1.5), // 250 kg × 3,00 = 750
	bj(P400, 500, 400, 1.5), // 200 kg × 3,75 = 750
	bj(P500, 800, 500, 1.5), // 400 kg × 3,00 = 1.200
	bj(P400, 800, 400, 1.5), // 320 kg × 3,75 = 1.200
];

const dados = { uf: 'MG', ambiente: 1 } as unknown as DadosFiscaisEmpresaRow;
const config = {
	cfop_saida_estado: 5102,
	ncm_padrao: '07149000',
	icms_situacao_tributaria: '040',
} as unknown as ConfiguracaoFiscalRow;
const cliente = {
	nome: 'MORANGOS COIMBRA',
	tipoPessoa: 'J',
	cnpj: '39.326.618/0001-81',
	cpf: null,
	email: null,
	telefone: null,
	inscricaoEstadual: null,
	indicadorContribuinteICMS: 'ContribuinteICMS',
	cep: '37561-899',
	logradouro: 'AREA RURAL RODOVIA FERNAO DIAS 381',
	numero: 'SN',
	complemento: null,
	bairro: 'CRUZ ALTA',
	municipio: 'Pouso Alegre',
	uf: 'MG',
	codigoMunicipio: null,
};

type ItemPayload = {
	descricao: string;
	quantidade: number;
	unidadeMedida: string;
	valorUnitario: number;
	ncm: string;
	cfop: string;
};

console.log('NF-e da fatura em bandejas (caso Coimbra)');
const payload = montarPayloadNfeDaFatura({
	faturaId: '7bd7fef8-0806-4258-9ca1-1e4a35d3adec',
	valorTotal: 5220,
	prazoPagamentoDias: 0,
	cliente,
	itens,
	dados,
	config,
}) as {
	itens: ItemPayload[];
	pedido: { pagamento: { formas: { valor: number }[] } };
	informacoesAdicionais: string;
};

const linhas = payload.itens;
ok(linhas.length === 2, `agrupa as 5 linhas em 2 (veio ${linhas.length})`);
ok(
	linhas.every((l) => l.unidadeMedida === 'BDJ'),
	'todas as linhas em BDJ',
);
const l400 = linhas.find((l) => l.descricao.includes('400G'));
const l500 = linhas.find((l) => l.descricao.includes('500G'));
ok(
	l400?.descricao === 'BATATA BAROA EMBALADA - BDJ 400G',
	`descrição 400 g (${l400?.descricao})`,
);
ok(
	l400?.quantidade === 2180 && l400?.valorUnitario === 1.5,
	`400 g: 2.180 BDJ × 1,50 (veio ${l400?.quantidade} × ${l400?.valorUnitario})`,
);
ok(
	l500?.quantidade === 1300 && l500?.valorUnitario === 1.5,
	`500 g: 1.300 BDJ × 1,50 (veio ${l500?.quantidade} × ${l500?.valorUnitario})`,
);
const soma = linhas.reduce((a, l) => a + l.quantidade * l.valorUnitario, 0);
ok(Math.abs(soma - 5220) < 0.001, `total dos itens = 5.220,00 (veio ${soma})`);
ok(
	payload.pedido.pagamento.formas[0].valor === 5220,
	'pagamento fecha com o total da nota',
);
ok(
	payload.informacoesAdicionais.startsWith(
		'Fatura 7bd7fef8-0806-4258-9ca1-1e4a35d3adec',
	),
	'informações adicionais mantêm o prefixo "Fatura <id>"',
);
ok(
	payload.informacoesAdicionais.includes('Peso liquido total: 1.522 kg'),
	`peso líquido total 1.522 kg (${payload.informacoesAdicionais})`,
);
ok(
	payload.informacoesAdicionais.includes('2.180 BDJ x 400 g = 872 kg'),
	'peso por grade nas informações adicionais',
);
ok(
	linhas.every((l) => l.ncm === '07149000' && l.cfop === '5102'),
	'NCM/CFOP da configuração fiscal',
);

console.log('Itens em kg continuam em KG');
const emKg = montarPayloadNfeDaFatura({
	faturaId: 'f-kg',
	valorTotal: 300,
	prazoPagamentoDias: 0,
	cliente,
	itens: [
		{
			produtoId: P400,
			qtdKg: 100,
			precoUnitario: 3,
			total: 300,
			unidade: 'kg',
			quantidade: 100,
			precoUnidade: 3,
			produto,
		},
	],
	dados,
	config,
}) as typeof payload;
ok(
	emKg.itens[0].unidadeMedida === 'KG' &&
		emKg.itens[0].quantidade === 100 &&
		emKg.itens[0].valorUnitario === 3,
	'100 KG × 3,00',
);
ok(emKg.itens[0].descricao === 'BATATA BAROA EMBALADA', 'descrição sem sufixo');
ok(emKg.informacoesAdicionais === 'Fatura f-kg', 'sem resumo de peso');

console.log('Item legado (sem unidade gravada) cai em KG como antes');
const legado = montarPayloadNfeDaFatura({
	faturaId: 'f-legado',
	valorTotal: 1320,
	prazoPagamentoDias: 0,
	cliente,
	itens: [{ produtoId: P400, qtdKg: 352, precoUnitario: 3.75, total: 1320, produto }],
	dados,
	config,
}) as typeof payload;
ok(
	legado.itens[0].unidadeMedida === 'KG' && legado.itens[0].quantidade === 352,
	'352 KG × 3,75',
);

console.log('Preço por bandeja ausente sai do total ÷ bandejas');
const semPreco = montarPayloadNfeDaFatura({
	faturaId: 'f-sem-preco',
	valorTotal: 1320,
	prazoPagamentoDias: 0,
	cliente,
	itens: [{ ...bj(P400, 880, 400, 1.5), precoUnidade: null }],
	dados,
	config,
}) as typeof payload;
ok(semPreco.itens[0].valorUnitario === 1.5, 'R$ 1,50/BDJ');

console.log('Mapa de unidades');
ok(unidadeComercialNfe('BJ') === 'BDJ', 'BJ → BDJ');
ok(unidadeComercialNfe('bandeja') === 'BDJ', 'bandeja → BDJ');
ok(unidadeComercialNfe('CX') === 'CX', 'CX → CX');
ok(unidadeComercialNfe('kg') === 'KG', 'kg → KG');
ok(unidadeComercialNfe(null) === 'KG', 'vazio → KG');

if (falhas > 0) {
	console.error(`\n${falhas} falha(s)`);
	process.exit(1);
}
console.log('\nTudo certo.');
