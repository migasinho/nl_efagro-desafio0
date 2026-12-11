import OpenAI from 'openai';

/**
 * Cliente compartilhado para OpenRouter (gateway multi-modelo compatível com a API OpenAI).
 * Usa a env OPENROUTER_API_KEY que já existe no projeto.
 */

const SITE_URL =
	process.env.NEXT_PUBLIC_APP_URL ||
	process.env.NEXT_PUBLIC_API_URL ||
	'https://porteira.nextlayer.dev';

export const OPENROUTER_DEFAULT_MODEL = 'google/gemini-2.5-flash';

export function getOpenRouterClient(): OpenAI {
	const apiKey = process.env.OPENROUTER_API_KEY;
	if (!apiKey) {
		throw new Error('OPENROUTER_API_KEY não configurada');
	}
	return new OpenAI({
		baseURL: 'https://openrouter.ai/api/v1',
		apiKey,
		defaultHeaders: {
			'HTTP-Referer': SITE_URL,
			'X-Title': 'Porteira System',
		},
	});
}

interface GenerateJsonOptions {
	systemPrompt: string;
	userPrompt: string;
	imageBase64?: string;
	imageMime?: string;
	model?: string;
}

/**
 * Chama o modelo e retorna um JSON parseado.
 * Usa `response_format: { type: 'json_object' }` para forçar saída JSON válida.
 * O schema deve estar descrito no `systemPrompt` para o modelo seguir.
 */
export async function generateJsonViaOpenRouter<T = unknown>(
	options: GenerateJsonOptions,
): Promise<T> {
	const client = getOpenRouterClient();

	const userContent: Array<
		| { type: 'text'; text: string }
		| { type: 'image_url'; image_url: { url: string } }
	> = [{ type: 'text', text: options.userPrompt }];

	if (options.imageBase64) {
		const mime = options.imageMime ?? 'image/png';
		userContent.push({
			type: 'image_url',
			image_url: { url: `data:${mime};base64,${options.imageBase64}` },
		});
	}

	const completion = await client.chat.completions.create({
		model: options.model ?? OPENROUTER_DEFAULT_MODEL,
		messages: [
			{ role: 'system', content: options.systemPrompt },
			{ role: 'user', content: userContent as never },
		],
		response_format: { type: 'json_object' },
	});

	const text = completion.choices[0]?.message?.content ?? '';
	const cleaned = text
		.trim()
		.replace(/^```(?:json)?\s*/i, '')
		.replace(/```$/i, '')
		.trim();

	try {
		return JSON.parse(cleaned) as T;
	} catch (err) {
		console.error('[openrouter] Falha ao parsear JSON:', text);
		throw new Error(
			`Resposta inválida do modelo (não é JSON): ${err instanceof Error ? err.message : String(err)}`,
		);
	}
}
