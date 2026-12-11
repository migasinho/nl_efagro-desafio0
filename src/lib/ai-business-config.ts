/**
 * Tipos e defaults para configuração de negócio da IA de atendimento.
 * Esses valores alimentam o prompt do agente no workflow n8n.
 */

export interface AIBusinessConfig {
	/** Descrição curta do que a empresa faz. Ex: "Gravação a Laser" */
	companyDescription: string;
	/** Categorias de produtos separadas por vírgula */
	productCategories: string;
	/** Mensagem de boas-vindas personalizada (opcional, sobrescreve a padrão) */
	greetingMessage: string;
	/** Método de pagamento. Ex: "PIX", "PIX e Cartão" */
	paymentMethod: string;
	/** Condições de pagamento. Ex: "50% sinal + 50% após pedido pronto" */
	paymentTerms: string;
	/** Cidade/região para retirada no local. Ex: "Ouro Fino/MG" */
	localPickupCity: string;
	/** Política de frete para outras cidades */
	deliveryPolicy: string;
	/** Localização da empresa */
	businessLocation: string;
	/** Horário de atendimento */
	businessHours: string;
	/** Se a empresa emite nota fiscal */
	issuesInvoice: boolean;
	/** URL de marketplace (Mercado Livre, etc.) — opcional */
	marketplaceUrl: string;
	/** Política de troca/devolução */
	exchangePolicy: string;
	/** Se personalização/gravação está inclusa no valor */
	engravingIncluded: boolean;
	/** Formatos de arquivo aceitos para logos/artes */
	acceptedFormats: string;
	/** Ordem de prioridade para transferência a atendente humano */
	humanTransferPriority: string;
	/** Descrição do tom de voz desejado para a IA */
	toneOfVoice: string;
}

export const DEFAULT_AI_BUSINESS_CONFIG: AIBusinessConfig = {
	companyDescription: '',
	productCategories: '',
	greetingMessage: '',
	paymentMethod: 'PIX',
	paymentTerms:
		'50% de sinal para iniciar a produção e 50% após o pedido pronto, antes do envio',
	localPickupCity: '',
	deliveryPolicy: 'Frete por conta do cliente',
	businessLocation: '',
	businessHours: 'Horário comercial',
	issuesInvoice: true,
	marketplaceUrl: '',
	exchangePolicy:
		'Solicitar foto e descrição do problema para análise caso a caso',
	engravingIncluded: true,
	acceptedFormats:
		'PNG, JPG, AI, SVG ou PDF. Fundo transparente e alta resolução para melhor resultado',
	humanTransferPriority: '',
	toneOfVoice:
		'Humano, empático, entusiasmado com vendas, profissional. Máximo 2 frases + 1 pergunta por mensagem. Português BR, simples e direto.',
};
