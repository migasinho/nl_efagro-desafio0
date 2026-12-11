/**
 * Router de Intenção Inteligente para IA
 * Analisa mensagens do usuário e determina o tipo de intenção e modelo recomendado
 */

export type IntentType =
	| 'chat'
	| 'generate_image'
	| 'edit_image'
	| 'analyze_image'
	| 'mixed';

export interface IntentResult {
	type: IntentType;
	model: string;
	confidence: number;
	parameters?: {
		style?: string;
		aspectRatio?: string;
		variations?: number;
		[key: string]: any;
	};
}

// Palavras-chave para detecção de intenções
const IMAGE_GENERATION_KEYWORDS = [
	'gerar imagem',
	'criar imagem',
	'gerar foto',
	'criar foto',
	'gerar arte',
	'criar arte',
	'desenhar',
	'ilustrar',
	'gerar uma imagem',
	'criar uma imagem',
	'faça uma imagem',
	'me mostre uma imagem',
	'gere uma imagem',
	'crie uma imagem',
	'imagem de',
	'foto de',
	'arte de',
	'desenho de',
	'ilustração de',
	'picture of',
	'image of',
	'generate image',
	'create image',
	'draw',
	'illustrate',
	'make an image',
	'make a picture',
	'cria uma foto',
	'faz uma imagem',
	'gera uma foto',
];

const IMAGE_ANALYSIS_KEYWORDS = [
	'analisar imagem',
	'descrever imagem',
	'interpretar imagem',
	'o que tem nesta imagem',
	'o que está na imagem',
	'descreva esta imagem',
	'analise esta imagem',
	'explique esta imagem',
	'identifique esta imagem',
	'extrair informações da imagem',
	'descrever foto',
	'analisar foto',
	'describe image',
	'analyze image',
	'what is in this image',
	'what does this image show',
	'o que vejo nesta imagem',
	'leia esta imagem',
	'interprete esta imagem',
];

const IMAGE_EDIT_KEYWORDS = [
	// Comandos explícitos de edição
	'editar imagem',
	'edite a imagem',
	'edite esta imagem',
	'editar esta imagem',
	'modificar imagem',
	'modifique a imagem',
	'alterar imagem',
	'altere a imagem',
	'mudar imagem',
	'mude a imagem',
	'transformar imagem',
	'transforme a imagem',
	'edit image',
	'modify image',
	'change image',
	'transform image',
	// Operações específicas
	'remover fundo',
	'remova o fundo',
	'tirar fundo',
	'tire o fundo',
	'trocar cor',
	'troque a cor',
	'mudar cor',
	'mude a cor',
	'adicionar texto',
	'adicione texto',
	'colocar texto',
	'coloque texto',
	'remove background',
	'change color',
	'add text',
	// Comandos naturais em PT-BR
	'deixa',
	'deixe',
	'torna',
	'torne',
	'faça',
	'faz',
	'mude',
	'coloca',
	'coloque',
	'bota',
	'bote',
	'passa',
	'passe',
	'tira',
	'tire',
	'remove',
	'adiciona',
	'adicione',
	'troca',
	'troque',
	'muda',
	'ajusta',
	'ajuste',
	'corta',
	'corte',
	'aumenta',
	'aumente',
	'diminui',
	'diminua',
	'escurece',
	'escureça',
	'clareia',
	'clareie',
	'redimensiona',
	'redimensione',
	'girar',
	'rotacionar',
	'espelhar',
	'inverter',
	'saturação',
	'brilho',
	'contraste',
	'nitidez',
];

// Modelos disponíveis por tipo de intenção
// Modelos confirmados pelo usuário via OpenRouter
const MODELS = {
	chat: {
		default: 'google/gemini-2.5-flash', // Melhor que flash-lite para qualidade
		fast: 'google/gemini-2.5-flash-lite', // Mantém para títulos/tarefas rápidas
		complex: 'google/gemini-3.1-pro-preview', // Raciocínio avançado
		alternative: 'openai/gpt-4o-mini',
	},
	generate_image: {
		default: 'google/gemini-3.1-flash-image-preview',
		fast: 'google/gemini-3.1-flash-image-preview',
		alternative: 'google/gemini-3.1-flash-image-preview',
	},
	edit_image: {
		default: 'google/gemini-3.1-flash-image-preview',
		fast: 'google/gemini-3.1-flash-image-preview',
		alternative: 'google/gemini-3.1-flash-image-preview',
	},
	analyze_image: {
		default: 'google/gemini-2.5-flash', // Melhor análise que flash-lite
		detailed: 'google/gemini-3.1-pro-preview', // Análise detalhada premium
		alternative: 'anthropic/claude-3.5-sonnet',
	},
	research: {
		default: 'google/gemini-2.5-flash:online', // Melhor que flash-lite:online
	},
};

// Estilos de imagem disponíveis
const IMAGE_STYLES = [
	'realistic',
	'anime',
	'cartoon',
	'3d',
	'oil painting',
	'watercolor',
	'pencil sketch',
	'digital art',
	'photorealistic',
	'abstract',
	'cinematic',
	'minimalist',
	'surrealist',
];

// Proporções de imagem disponíveis
const ASPECT_RATIOS = [
	'1:1', // Quadrado
	'16:9', // Widescreen
	'9:16', // Vertical
	'4:3', // Padrão
	'3:4', // Vertical padrão
	'21:9', // Ultra wide
];

/**
 * Extrai parâmetros de geração de imagem do texto
 */
function extractImageGenerationParams(text: string): {
	style?: string;
	aspectRatio?: string;
	variations?: number;
} {
	const params: {
		style?: string;
		aspectRatio?: string;
		variations?: number;
	} = {};

	// Detectar estilo
	const lowerText = text.toLowerCase();
	for (const style of IMAGE_STYLES) {
		if (lowerText.includes(style)) {
			params.style = style;
			break;
		}
	}

	// Detectar proporção
	for (const ratio of ASPECT_RATIOS) {
		if (lowerText.includes(ratio)) {
			params.aspectRatio = ratio;
			break;
		}
	}

	// Detectar variações (ex: "3 variações", "várias versões")
	const variationsMatch = text.match(
		/(\d+)\s*(variações|versões|versions|variations)/i,
	);
	if (variationsMatch) {
		params.variations = parseInt(variationsMatch[1], 10);
	} else if (lowerText.includes('variações') || lowerText.includes('versões')) {
		params.variations = 3; // Padrão
	}

	return params;
}

/**
 * Detecta se o texto contém palavras-chave de geração de imagem
 */
function hasImageGenerationIntent(text: string): boolean {
	const lowerText = text.toLowerCase();
	return IMAGE_GENERATION_KEYWORDS.some((keyword) =>
		lowerText.includes(keyword.toLowerCase()),
	);
}

/**
 * Detecta se o texto contém palavras-chave de análise de imagem
 */
function hasImageAnalysisIntent(text: string): boolean {
	const lowerText = text.toLowerCase();
	return IMAGE_ANALYSIS_KEYWORDS.some((keyword) =>
		lowerText.includes(keyword.toLowerCase()),
	);
}

/**
 * Detecta se o texto contém palavras-chave de edição de imagem
 */
function hasImageEditIntent(text: string): boolean {
	const lowerText = text.toLowerCase();
	return IMAGE_EDIT_KEYWORDS.some((keyword) =>
		lowerText.includes(keyword.toLowerCase()),
	);
}

/**
 * Calcula a confiança da detecção de intenção
 */
function calculateConfidence(
	hasIntent: boolean,
	hasAttachments: boolean,
	textLength: number,
): number {
	if (!hasIntent && !hasAttachments) {
		return 0.5; // Baixa confiança para chat genérico
	}

	let confidence = 0.7; // Base

	if (hasIntent) {
		confidence += 0.2; // Intenção explícita
	}

	if (hasAttachments) {
		confidence += 0.1; // Anexo presente
	}

	// Texto mais longo geralmente indica intenção mais clara
	if (textLength > 50) {
		confidence += 0.1;
	}

	return Math.min(confidence, 1.0);
}

/**
 * Router principal de intenção
 */
export function routeIntent(
	message: string,
	hasImageAttachment: boolean = false,
	hasFileAttachment: boolean = false,
): IntentResult {
	const trimmedMessage = message.trim();
	const hasImageGen = hasImageGenerationIntent(trimmedMessage);
	const hasImageAnalysis = hasImageAnalysisIntent(trimmedMessage);
	const hasImageEdit = hasImageEditIntent(trimmedMessage);
	const hasAttachments = hasImageAttachment || hasFileAttachment;

	// Caso 1: Edição de imagem (com anexo de imagem e palavras-chave de edição)
	if (hasImageAttachment && hasImageEdit) {
		return {
			type: 'edit_image',
			model: MODELS.edit_image.default,
			confidence: calculateConfidence(true, true, trimmedMessage.length),
		};
	}

	// Caso 1.5: Edição contextual — referência a imagem anterior
	// Palavras que indicam referência a algo anterior
	const contextualReferences = [
		'ela',
		'esse',
		'essa',
		'aquela',
		'aquele',
		'a imagem',
		'a foto',
		'a arte',
		'o logo',
		'a logo',
		'o desenho',
		'a marca',
		'essa imagem',
		'essa foto',
		'a última',
		'anterior',
		'gerada',
		'criada',
		'editada',
		// Cores (indicam edição visual)
		'vermelho',
		'vermelha',
		'azul',
		'verde',
		'amarelo',
		'amarela',
		'laranja',
		'roxo',
		'roxa',
		'rosa',
		'preto',
		'preta',
		'branco',
		'branca',
		'cinza',
		'dourado',
		'dourada',
		'prata',
		// Tamanho
		'maior',
		'menor',
		'tamanho',
		'grande',
		'pequeno',
		'pequena',
	];
	const hasContextualRef = contextualReferences.some((ref) =>
		trimmedMessage.toLowerCase().includes(ref),
	);

	if (!hasImageAttachment && hasImageEdit && hasContextualRef) {
		return {
			type: 'edit_image',
			model: MODELS.edit_image.default,
			confidence: calculateConfidence(true, false, trimmedMessage.length),
		};
	}

	// Caso 2: Geração de imagem (com ou sem anexo)
	if (hasImageGen && !hasImageAnalysis) {
		const params = extractImageGenerationParams(trimmedMessage);
		return {
			type: 'generate_image',
			model: MODELS.generate_image.default,
			confidence: calculateConfidence(
				true,
				hasAttachments,
				trimmedMessage.length,
			),
			parameters: params,
		};
	}

	// Caso 3: Análise de imagem (com anexo de imagem ou palavras-chave)
	if (
		(hasImageAttachment && hasImageAnalysis) ||
		(hasImageAttachment && !hasImageGen && !hasImageEdit)
	) {
		return {
			type: 'analyze_image',
			model: MODELS.analyze_image.default,
			confidence: calculateConfidence(true, true, trimmedMessage.length),
		};
	}

	// Caso 4: Análise de imagem apenas por palavras-chave (sem anexo)
	if (hasImageAnalysis && !hasImageGen) {
		return {
			type: 'analyze_image',
			model: MODELS.analyze_image.default,
			confidence: calculateConfidence(true, false, trimmedMessage.length),
		};
	}

	// Caso 5: Misto (gera e analisa)
	if (hasImageGen && hasImageAnalysis) {
		// Priorizar geração se houver palavras-chave de geração
		const params = extractImageGenerationParams(trimmedMessage);
		return {
			type: 'mixed',
			model: MODELS.generate_image.default, // Usar modelo de geração como padrão
			confidence: calculateConfidence(
				true,
				hasAttachments,
				trimmedMessage.length,
			),
			parameters: params,
		};
	}

	// Caso 6: Chat genérico (padrão)
	return {
		type: 'chat',
		model: MODELS.chat.default,
		confidence: calculateConfidence(
			false,
			hasAttachments,
			trimmedMessage.length,
		),
	};
}

/**
 * Obtém modelo recomendado baseado no tipo de intenção e complexidade
 */
export function getRecommendedModel(
	intentType: IntentType,
	complexity: 'simple' | 'medium' | 'complex' = 'medium',
): string {
	switch (intentType) {
		case 'generate_image':
			return MODELS.generate_image.default;
		case 'edit_image':
			return MODELS.edit_image.default;
		case 'analyze_image':
			return complexity === 'complex'
				? MODELS.analyze_image.detailed
				: MODELS.analyze_image.default;
		case 'mixed':
			return MODELS.generate_image.default;
		default:
			if (complexity === 'complex') {
				return MODELS.chat.complex;
			}
			if (complexity === 'simple') {
				return MODELS.chat.fast;
			}
			return MODELS.chat.default;
	}
}

/**
 * Exporta modelos para uso externo
 */
export const IA_MODELS = MODELS;
