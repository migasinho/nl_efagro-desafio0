/**
 * Busca de imagens reais da web para produtos.
 *
 * Provedor primário: Pexels (https://www.pexels.com/api/)
 * - Requer env `PEXELS_API_KEY` (obtenha grátis em https://www.pexels.com/api/)
 * - Limite free: 200 req/hora, 20.000/mês
 * - Retorna HTTPS, sem necessidade de hotlinking restrito
 *
 * Se a API key não estiver configurada, retorna null silenciosamente
 * para que o código chamador siga funcionando sem imagem.
 */

interface PexelsPhoto {
	id: number;
	width: number;
	height: number;
	src: {
		original: string;
		large: string;
		medium: string;
		small: string;
	};
	alt: string;
}

interface PexelsSearchResponse {
	photos: PexelsPhoto[];
	total_results: number;
}

export interface ProductImageResult {
	url: string;
	thumbnailUrl: string;
	provider: 'pexels';
	sourceId: string;
	alt: string;
}

/**
 * Busca 1 imagem representativa de um produto dado uma query textual.
 * Prioriza orientação quadrada (melhor pra catálogos de produtos).
 */
export async function searchProductImage(
	query: string,
): Promise<ProductImageResult | null> {
	const apiKey = process.env.PEXELS_API_KEY;
	if (!apiKey) {
		return null;
	}

	const cleanQuery = query.trim();
	if (cleanQuery.length === 0) return null;

	try {
		const url = new URL('https://api.pexels.com/v1/search');
		url.searchParams.set('query', cleanQuery);
		url.searchParams.set('per_page', '3');
		url.searchParams.set('orientation', 'square');

		const res = await fetch(url.toString(), {
			headers: { Authorization: apiKey },
			signal: AbortSignal.timeout(8000),
		});

		if (!res.ok) {
			console.warn(`[image-search] Pexels retornou ${res.status}`);
			return null;
		}

		const data = (await res.json()) as PexelsSearchResponse;
		const photo = data.photos?.[0];
		if (!photo) return null;

		return {
			url: photo.src.large,
			thumbnailUrl: photo.src.medium,
			provider: 'pexels',
			sourceId: String(photo.id),
			alt: photo.alt || cleanQuery,
		};
	} catch (error) {
		console.warn('[image-search] Erro ao buscar imagem:', error);
		return null;
	}
}

/**
 * Busca imagens em lote (1 por query). Útil para catálogos-template.
 * Tolera falhas individuais retornando null para cada query que falhar.
 */
export async function searchProductImagesBatch(
	queries: string[],
): Promise<Array<ProductImageResult | null>> {
	if (!process.env.PEXELS_API_KEY || queries.length === 0) {
		return queries.map(() => null);
	}

	// Paraleliza com limite de concorrência 5 para não estourar rate limit
	const results: Array<ProductImageResult | null> = [];
	const batchSize = 5;
	for (let i = 0; i < queries.length; i += batchSize) {
		const batch = queries.slice(i, i + batchSize);
		const batchResults = await Promise.all(
			batch.map((q) => searchProductImage(q)),
		);
		results.push(...batchResults);
	}
	return results;
}
