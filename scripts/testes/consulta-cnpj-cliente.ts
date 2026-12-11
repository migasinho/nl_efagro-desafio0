/**
 * Busca de CNPJ no cadastro do cliente e na emissão da NF-e: leitura das
 * respostas da BrasilAPI e da CNPJá e a regra do que é preenchido.
 *
 * Rodar: npx tsx scripts/testes/consulta-cnpj-cliente.ts
 */
import {
	camposDoClienteComCnpj,
	cnpjValido,
	dadosDoCnpj,
	dadosDoCnpja,
} from '../../src/lib/nfe/consulta-cnpj';
import { validarClienteNfe } from '../../src/lib/nfe-validacao';

let falhas = 0;
function ok(cond: unknown, msg: string) {
	if (cond) console.log(`  ✓ ${msg}`);
	else {
		falhas++;
		console.error(`  ✗ ${msg}`);
	}
}

const CNPJ = '00000000000191';

console.log('CNPJ válido');
ok(cnpjValido(CNPJ), 'aceita CNPJ com DV certo');
ok(cnpjValido('00.000.000/0001-91'), 'aceita com máscara');
ok(!cnpjValido('00000000000192'), 'recusa DV errado');
ok(!cnpjValido('11111111111111'), 'recusa sequência repetida');

const brasilApi = {
	razao_social: 'BANCO DO BRASIL SA',
	nome_fantasia: 'DIRECAO GERAL',
	descricao_situacao_cadastral: 'ATIVA',
	descricao_tipo_de_logradouro: 'QUADRA',
	logradouro: 'SAUN QUADRA 5 LOTE B TORRES I, II E III',
	numero: 'S/N',
	complemento: 'ANDAR 1 A 16',
	bairro: 'ASA NORTE',
	municipio: 'BRASILIA',
	uf: 'df',
	cep: '70040912',
	codigo_municipio_ibge: 5300108,
	ddd_telefone_1: '6134939002',
	email: 'SECEX@BB.COM.BR',
};

console.log('BrasilAPI → dados');
const d = dadosDoCnpj(brasilApi, CNPJ);
ok(d?.razaoSocial === 'BANCO DO BRASIL SA', 'razão social');
ok(d?.uf === 'DF', 'UF em maiúsculas');
ok(d?.codigoMunicipio === '5300108', 'IBGE numérico vira texto');
ok(d?.email === 'secex@bb.com.br', 'e-mail em minúsculas');
ok(dadosDoCnpj({}, CNPJ) === null, 'sem razão social → null');

console.log('CNPJá → dados');
const c = dadosDoCnpja(
	{
		alias: 'X',
		company: { name: 'EMPRESA X LTDA' },
		status: { text: 'Ativa' },
		address: {
			street: 'Rua A',
			number: '10',
			district: 'Centro',
			city: 'Coimbra',
			state: 'mg',
			zip: '36550-000',
			municipality: 3117405,
		},
		phones: [{ area: '31', number: '35551234' }],
		emails: [{ address: 'A@X.COM' }],
	},
	CNPJ,
);
ok(c?.razaoSocial === 'EMPRESA X LTDA' && c.uf === 'MG', 'nome e UF');
ok(c?.cep === '36550000' && c.codigoMunicipio === '3117405', 'CEP e IBGE');
ok(c?.situacao === 'ATIVA' && c.telefone === '3135551234', 'situação e telefone');

if (!d) throw new Error('fixture');

console.log('Tela: CNPJ digitado troca o endereço inteiro');
const tela = camposDoClienteComCnpj(
	{
		nome: 'Banco (apelido)',
		cnpj: '00.000.000/0001-91',
		tipoPessoa: null,
		logradouro: 'Rua velha',
		complemento: 'casa 2',
		municipio: 'Belo Horizonte',
	},
	{ ...d, complemento: '' },
	{ sobrescrever: true },
);
ok(tela.nome === undefined, 'nome já digitado não é trocado');
ok(tela.tipoPessoa === 'J', 'vira pessoa jurídica');
ok(tela.logradouro === 'QUADRA SAUN QUADRA 5 LOTE B TORRES I, II E III', 'logradouro novo');
ok(tela.complemento === '', 'complemento antigo é limpo');
ok(tela.cep === '70040-912', 'CEP com máscara');
ok(tela.telefone === '(61) 3493-9002', 'telefone com máscara');
ok(tela.municipio === 'BRASILIA' && tela.codigoMunicipio === '5300108', 'cidade e IBGE');

console.log('Tela: nome vazio recebe a razão social');
const vazio = camposDoClienteComCnpj({}, d, { sobrescrever: true });
ok(vazio.nome === 'BANCO DO BRASIL SA', 'nome = razão social');

console.log('Logradouro corta em 60 (limite da NF-e)');
const longo = camposDoClienteComCnpj(
	{},
	{ ...d, logradouro: 'R'.repeat(80) },
	{ sobrescrever: true },
);
ok(longo.logradouro?.length === 60, '60 caracteres');

console.log('Emissão: só completa o que está vazio');
const emissao = camposDoClienteComCnpj(
	{
		nome: 'BB',
		cnpj: CNPJ,
		tipoPessoa: 'J',
		logradouro: 'Quadra 5',
		numero: '100',
		municipio: 'Brasília',
		uf: 'DF',
		telefone: '(61) 99999-0000',
	},
	d,
	{ sobrescrever: false },
);
ok(emissao.logradouro === undefined && emissao.numero === undefined, 'rua e número digitados ficam');
ok(emissao.telefone === undefined, 'telefone digitado fica');
ok(emissao.codigoMunicipio === '5300108', 'IBGE completado (mesma cidade, sem acento)');
ok(emissao.cep === '70040-912' && emissao.bairro === 'ASA NORTE', 'CEP e bairro completados');
ok(emissao.tipoPessoa === undefined, 'tipo J não muda');

console.log('Emissão: cidade diferente não mistura endereços');
const outraCidade = camposDoClienteComCnpj(
	{ cnpj: CNPJ, tipoPessoa: 'J', logradouro: 'Rua da filial', municipio: 'Coimbra', uf: 'MG' },
	d,
	{ sobrescrever: false },
);
ok(
	outraCidade.codigoMunicipio === undefined && outraCidade.cep === undefined,
	'nada do endereço da sede entra',
);

console.log('Emissão: cliente sem endereço recebe tudo e passa na validação');
const semEndereco = { nome: 'BB', cnpj: CNPJ, tipoPessoa: 'J' };
ok(validarClienteNfe(semEndereco).length > 0, 'antes: pendências');
const completo = {
	...semEndereco,
	...camposDoClienteComCnpj(semEndereco, d, { sobrescrever: false }),
};
ok(validarClienteNfe(completo).length === 0, 'depois: sem pendências');

if (falhas) {
	console.error(`\n${falhas} falha(s)`);
	process.exit(1);
}
console.log('\nTudo certo.');
