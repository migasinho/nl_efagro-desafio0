/**
 * Retorna o preço unitário aplicável para uma quantidade, com base nas faixas
 * de PrecoPorQuantidade. Se nenhuma faixa se aplicar, retorna o preço padrão.
 *
 * @param precosQuantidade - Array ordenado por quantidadeMin asc
 * @param quantidade - Quantidade desejada
 * @param precoPadrao - Preço base do produto (fallback)
 */
export function getPrecoParaQuantidade(
	precosQuantidade:
		| Array<{
				quantidadeMin: number;
				quantidadeMax: number | null;
				preco: number;
		  }>
		| undefined
		| null,
	quantidade: number,
	precoPadrao: number,
): number {
	if (!precosQuantidade || precosQuantidade.length === 0) {
		return precoPadrao;
	}

	// Filtrar faixas aplicáveis: quantidadeMin <= quantidade e (quantidadeMax null ou quantidade <= quantidadeMax)
	const faixasAplicaveis = precosQuantidade.filter(
		(f) =>
			quantidade >= f.quantidadeMin &&
			(f.quantidadeMax === null || quantidade <= f.quantidadeMax),
	);

	if (faixasAplicaveis.length === 0) {
		return precoPadrao;
	}

	// Pegar a faixa mais específica (maior quantidadeMin)
	const faixaEscolhida = faixasAplicaveis.reduce((best, curr) =>
		curr.quantidadeMin > best.quantidadeMin ? curr : best,
	);

	return faixaEscolhida.preco;
}
