import { describe, expect, it } from 'vitest';
import { getPrecoParaQuantidade } from './preco-por-quantidade';

// Tabela de exemplo: quanto mais o cliente compra, mais barato o kg.
const faixas = [
	{ quantidadeMin: 10, quantidadeMax: 49, preco: 9 },
	{ quantidadeMin: 50, quantidadeMax: 99, preco: 8 },
	{ quantidadeMin: 100, quantidadeMax: null, preco: 7 }, // 100 kg ou mais
];
const PRECO_PADRAO = 10;

describe('getPrecoParaQuantidade', () => {
	it('usa o preço padrão quando o produto não tem faixas', () => {
		expect(getPrecoParaQuantidade(undefined, 30, PRECO_PADRAO)).toBe(10);
		expect(getPrecoParaQuantidade(null, 30, PRECO_PADRAO)).toBe(10);
		expect(getPrecoParaQuantidade([], 30, PRECO_PADRAO)).toBe(10);
	});

	it('usa o preço padrão quando a quantidade é menor que todas as faixas', () => {
		expect(getPrecoParaQuantidade(faixas, 5, PRECO_PADRAO)).toBe(10);
	});

	it('usa o preço da faixa em que a quantidade cai', () => {
		expect(getPrecoParaQuantidade(faixas, 30, PRECO_PADRAO)).toBe(9);
		expect(getPrecoParaQuantidade(faixas, 70, PRECO_PADRAO)).toBe(8);
	});

	it('inclui os limites da faixa (mínimo e máximo valem)', () => {
		expect(getPrecoParaQuantidade(faixas, 10, PRECO_PADRAO)).toBe(9);
		expect(getPrecoParaQuantidade(faixas, 49, PRECO_PADRAO)).toBe(9);
		expect(getPrecoParaQuantidade(faixas, 50, PRECO_PADRAO)).toBe(8);
	});

	it('faixa sem máximo (null) vale para qualquer quantidade acima do mínimo', () => {
		expect(getPrecoParaQuantidade(faixas, 100, PRECO_PADRAO)).toBe(7);
		expect(getPrecoParaQuantidade(faixas, 5000, PRECO_PADRAO)).toBe(7);
	});

	it('quando duas faixas se sobrepõem, usa a de maior quantidade mínima', () => {
		const sobrepostas = [
			{ quantidadeMin: 1, quantidadeMax: null, preco: 9 },
			{ quantidadeMin: 20, quantidadeMax: 40, preco: 6 },
		];
	 expect(getPrecoParaQuantidade(sobrepostas, 30, PRECO_PADRAO)).toBe(6);
	});
});
