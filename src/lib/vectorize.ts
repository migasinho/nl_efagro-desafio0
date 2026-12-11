import sharp from 'sharp';

const VECTORIZER_API_URL = 'https://vectorizer.ai/api/v1/vectorize';
const NEXTLAYER_API_URL = 'https://nextlayer.dev/api/vectorize';
const NEXTLAYER_LEGACY_API_URL = 'https://nextlayer.dev/api/vectorize-legacy';

export async function isImageColor(imageBuffer: Buffer): Promise<boolean> {
	try {
		const stats = await sharp(imageBuffer).stats();
		if (stats.channels.length < 3) {
			return false;
		}
		const [r, g, b] = stats.channels.map((c) => c.stdev);
		const tolerance = 1;
		const isGrayscale =
			Math.abs(r - g) < tolerance &&
			Math.abs(r - b) < tolerance &&
			Math.abs(g - b) < tolerance;
		return !isGrayscale;
	} catch (error) {
		console.error('[lib/vectorize] Erro ao analisar imagem com sharp:', error);
		return true;
	}
}

export interface VectorizeResult {
	svgContent: string;
	isColor: boolean;
}

export async function vectorizeImageBuffer(
	imageBuffer: Buffer,
	filename: string,
): Promise<VectorizeResult> {
	const isColor = await isImageColor(imageBuffer);
	console.log(
		`[lib/vectorize] Análise de '${filename}': É colorido? ${isColor}`,
	);

	if (isColor) {
		const API_KEY_ID = process.env.VECTORIZER_AI_API_KEY_ID;
		const SECRET_KEY = process.env.VECTORIZER_AI_API_SECRET_KEY;
		if (!API_KEY_ID || !SECRET_KEY) {
			throw new Error('Chaves da API Vectorizer.AI não configuradas.');
		}

		const authString = Buffer.from(`${API_KEY_ID}:${SECRET_KEY}`).toString(
			'base64',
		);
		const formData = new FormData();
		formData.append('image', new Blob([new Uint8Array(imageBuffer)]), filename);
		formData.append('output.file_format', 'svg');
		formData.append('output.svg.version', 'svg_1_1');

		const response = await fetch(VECTORIZER_API_URL, {
			method: 'POST',
			headers: { Authorization: `Basic ${authString}` },
			body: formData,
		});

		if (!response.ok) {
			const errorBody = await response.text();
			console.error(
				`[lib/vectorize] Vectorizer.AI falhou (${response.status}):`,
				errorBody,
			);
			throw new Error(
				`API Vectorizer.AI falhou para ${filename} com status ${response.status}. Resposta: ${errorBody}`,
			);
		}

		const svgContent = await response.text();
		return { svgContent, isColor: true };
	}

	const formData = new FormData();
	formData.append('file', new Blob([new Uint8Array(imageBuffer)]), filename);
	formData.append('turdsize', '2');

	const response = await fetch(NEXTLAYER_API_URL, {
		method: 'POST',
		body: formData,
	});

	if (!response.ok) {
		throw new Error(`API NextLayer falhou para ${filename}`);
	}

	const svgContent = await response.text();
	return { svgContent, isColor: false };
}

export async function vectorizeLegacyBuffer(
	imageBuffer: Buffer,
	filename: string,
): Promise<string> {
	const formData = new FormData();
	formData.append('file', new Blob([new Uint8Array(imageBuffer)]), filename);
	formData.append('turdsize', '2');

	const response = await fetch(NEXTLAYER_LEGACY_API_URL, {
		method: 'POST',
		body: formData,
	});

	if (!response.ok) {
		throw new Error(`API NextLayer Legacy falhou para ${filename}`);
	}

	return await response.text();
}
