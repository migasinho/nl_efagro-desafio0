import { generateJsonViaOpenRouter } from '@/lib/ai/openrouter';
import { searchProductImage } from '@/lib/image-search';

export interface GeneratedVariation {
	cor: string;
	quantidade_sugerida: number;
	custo_materia_sugerido: number;
}

export interface GeneratedProduct {
	nome: string;
	categoria: string;
	descricao: string;
	preco_sugerido: number;
	preco_min: number;
	preco_max: number;
	sku_sugerido: string;
	tags: string[];
	variacoes: GeneratedVariation[];
	/** URL de imagem real buscada na web (Pexels) — null se não disponível */
	imagem_sugerida_url?: string | null;
	imagem_sugerida_thumb?: string | null;
	imagem_sugerida_fonte?: string | null;
}

/**
 * Enriquece o produto gerado com uma imagem real buscada na web.
 * Usa tags + nome para montar uma query mais precisa.
 */
async function attachImage(
	product: GeneratedProduct,
): Promise<GeneratedProduct> {
	const query = [product.nome, ...(product.tags ?? []).slice(0, 2)]
		.filter(Boolean)
		.join(' ');
	const image = await searchProductImage(query);
	if (!image) {
		return {
			...product,
			imagem_sugerida_url: null,
			imagem_sugerida_thumb: null,
			imagem_sugerida_fonte: null,
		};
	}
	return {
		...product,
		imagem_sugerida_url: image.url,
		imagem_sugerida_thumb: image.thumbnailUrl,
		imagem_sugerida_fonte: image.provider,
	};
}

const SYSTEM_PROMPT = `Você é um assistente que cadastra produtos para empresas brasileiras de personalização a laser (MDF, acrílico, metal, couro). A partir de uma descrição ou imagem, extraia dados estruturados do produto para cadastro em sistema ERP.

Regras:
- Nome curto e descritivo (máx 60 caracteres).
- Categoria em 1-2 palavras (ex: "Chaveiros", "Canecas", "Homenagens").
- Descrição em 1-2 frases, voltadas para venda.
- Preço sugerido em reais, baseado em valores médios de mercado brasileiro para personalização.
- SKU sugerido: 3 letras + 4 números (ex: "CHA-1234").
- Variações: 2-5 cores/materiais mais comuns para o produto, com quantidade inicial sugerida (10-50) e custo de matéria-prima estimado em reais. Inclua variações realistas de acordo com o produto (ex: canecas branca/preta/mágica; chaveiros MDF/acrílico/metal).
- Tags: 3-5 palavras-chave em português.

Responda APENAS com JSON válido no formato:
{
  "nome": string,
  "categoria": string,
  "descricao": string,
  "preco_sugerido": number,
  "preco_min": number,
  "preco_max": number,
  "sku_sugerido": string,
  "tags": string[],
  "variacoes": [{ "cor": string, "quantidade_sugerida": number, "custo_materia_sugerido": number }]
}`;

export async function generateFromText(
	description: string,
	segmento?: string | null,
): Promise<GeneratedProduct> {
	const contextSegmento = segmento
		? `O negócio é do segmento: ${segmento}.`
		: '';

	const parsed = await generateJsonViaOpenRouter<GeneratedProduct>({
		systemPrompt: SYSTEM_PROMPT,
		userPrompt: `${contextSegmento}\n\nDescrição do produto: "${description}"`,
	});

	return attachImage(parsed);
}

export async function generateFromImage(
	imageBase64: string,
	imageMime: string,
	segmento?: string | null,
	hint?: string,
): Promise<GeneratedProduct> {
	const contextSegmento = segmento
		? `O negócio é do segmento: ${segmento}.`
		: '';
	const hintText = hint ? `Observação do usuário: "${hint}".` : '';

	const parsed = await generateJsonViaOpenRouter<GeneratedProduct>({
		systemPrompt: SYSTEM_PROMPT,
		userPrompt: `${contextSegmento}\n${hintText}\n\nIdentifique o produto na imagem e retorne os dados estruturados em JSON.`,
		imageBase64,
		imageMime,
	});

	return attachImage(parsed);
}
