export interface SegmentoOption {
	id: string;
	label: string;
	emoji: string;
	description: string;
	exemplos: string[];
}

export const SEGMENTOS: SegmentoOption[] = [
	{
		id: 'chaveiros_laser',
		label: 'Chaveiros e Brindes',
		emoji: '🔑',
		description:
			'Chaveiros, tags, pingentes e pequenos brindes em MDF, acrílico ou metal',
		exemplos: ['Chaveiro MDF', 'Tag acrílico', 'Medalha personalizada'],
	},
	{
		id: 'canecas_copos',
		label: 'Canecas e Copos',
		emoji: '☕',
		description:
			'Canecas de cerâmica, copos térmicos, long drinks personalizados',
		exemplos: ['Caneca 325ml', 'Copo long drink', 'Garrafa térmica'],
	},
	{
		id: 'brindes_corporativos',
		label: 'Brindes Corporativos',
		emoji: '🎁',
		description: 'Kits empresariais, brindes em escala, presentes executivos',
		exemplos: ['Kit escritório', 'Agenda personalizada', 'Squeeze'],
	},
	{
		id: 'decoracao_casa',
		label: 'Decoração e Casa',
		emoji: '🏠',
		description:
			'Quadros decorativos, luminárias, topos de bolo e peças para casa',
		exemplos: ['Quadro decorativo', 'Topo de bolo', 'Luminária MDF'],
	},
	{
		id: 'homenagens_placas',
		label: 'Homenagens e Placas',
		emoji: '🏆',
		description: 'Placas de homenagem, troféus, medalhas e lembranças',
		exemplos: ['Placa homenagem', 'Troféu acrílico', 'Medalha MDF'],
	},
	{
		id: 'convites_papelaria',
		label: 'Convites e Papelaria',
		emoji: '💌',
		description: 'Convites laser, papelaria personalizada, toppers e tags',
		exemplos: ['Convite laser', 'Tag de presente', 'Topper personalizado'],
	},
	{
		id: 'joias_bijuterias',
		label: 'Joias e Bijuterias',
		emoji: '💍',
		description: 'Brincos, colares, pulseiras em acrílico, madeira ou couro',
		exemplos: ['Brinco acrílico', 'Colar MDF', 'Pulseira couro'],
	},
	{
		id: 'pet',
		label: 'Produtos Pet',
		emoji: '🐾',
		description: 'Plaquinhas de identificação, caminhas, acessórios para pets',
		exemplos: ['Placa identificação pet', 'Tag coleira', 'Comedouro'],
	},
	{
		id: 'outro',
		label: 'Outro segmento',
		emoji: '✨',
		description: 'Meu negócio não se encaixa nas opções acima',
		exemplos: [],
	},
];

export const VOLUMES_SKU = [
	{ id: 'ate_10', label: 'Até 10 produtos' },
	{ id: '10_50', label: 'De 10 a 50 produtos' },
	{ id: '50_200', label: 'De 50 a 200 produtos' },
	{ id: 'mais_200', label: 'Mais de 200 produtos' },
];

export const CANAIS_VENDA = [
	{ id: 'loja_fisica', label: 'Loja física', emoji: '🏪' },
	{ id: 'whatsapp', label: 'WhatsApp', emoji: '💬' },
	{ id: 'mercado_livre', label: 'Mercado Livre', emoji: '🛒' },
	{ id: 'shopee', label: 'Shopee', emoji: '🛍️' },
	{ id: 'instagram', label: 'Instagram', emoji: '📸' },
	{ id: 'site_proprio', label: 'Site próprio', emoji: '🌐' },
];

export const MATERIAS_PRIMAS = [
	{ id: 'mdf', label: 'MDF' },
	{ id: 'acrilico', label: 'Acrílico' },
	{ id: 'metal', label: 'Metal/Inox' },
	{ id: 'couro', label: 'Couro sintético' },
	{ id: 'ceramica', label: 'Cerâmica' },
	{ id: 'vidro', label: 'Vidro' },
	{ id: 'tecido', label: 'Tecido' },
	{ id: 'papel', label: 'Papel especial' },
];

export function getSegmentoById(
	id: string | null | undefined,
): SegmentoOption | null {
	if (!id) return null;
	return SEGMENTOS.find((s) => s.id === id) ?? null;
}
