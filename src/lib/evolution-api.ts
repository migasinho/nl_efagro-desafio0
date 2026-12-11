// Cliente para Evolution API
const EVOLUTION_API_BASE_URL =
	process.env.EVOLUTION_API_BASE_URL || 'http://localhost:8080';
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY || '';
const INSTANCE_NAME = process.env.INSTANCE_NAME || 'joaoomni';

export interface EvolutionMessage {
	key: {
		remoteJid: string;
		fromMe: boolean;
		id: string;
	};
	message?: any;
	messageTimestamp?: number;
	pushName?: string;
	status?: string;
}

export interface EvolutionChat {
	id: string;
	remoteJid?: string;
	name?: string;
	pushName?: string;
	profilePicUrl?: string;
	contact?: {
		name?: string;
		pushName?: string;
		profilePicUrl?: string;
	};
	lastMessage?: {
		message: string | any;
		timestamp?: number;
		messageTimestamp?: number;
		pushName?: string;
	};
	unreadCount?: number;
	updatedAt?: string | number;
}

class EvolutionAPI {
	private baseUrl: string;
	private apiKey: string;
	private instanceName: string;

	constructor() {
		this.baseUrl = EVOLUTION_API_BASE_URL;
		this.apiKey = EVOLUTION_API_KEY;
		this.instanceName = INSTANCE_NAME;
	}

	private getHeaders() {
		return {
			'Content-Type': 'application/json',
			apikey: this.apiKey,
		};
	}

	async fetchChats(): Promise<EvolutionChat[]> {
		try {
			// Endpoint correto segundo documentação: POST /chat/findChats/{instance}
			const response = await fetch(
				`${this.baseUrl}/chat/findChats/${this.instanceName}`,
				{
					method: 'POST', // ← Método correto é POST!
					headers: this.getHeaders(),
					body: JSON.stringify({}), // Body vazio
				},
			);

			if (!response.ok) {
				console.warn('⚠️ Não foi possível buscar chats da Evolution API');
				return [];
			}

			const data = await response.json();

			// A resposta pode vir em diferentes formatos
			if (Array.isArray(data)) {
				return data;
			} else if (data.chats && Array.isArray(data.chats)) {
				return data.chats;
			} else if (data.data && Array.isArray(data.data)) {
				return data.data;
			}

			return [];
		} catch (_error) {
			console.warn('⚠️ Erro ao buscar chats, usando apenas dados do banco');
			return [];
		}
	}

	async fetchMessages(chatId: string, limit = 50): Promise<EvolutionMessage[]> {
		try {
			const response = await fetch(
				`${this.baseUrl}/chat/findMessages/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						where: {
							key: {
								remoteJid: chatId,
							},
						},
						limit,
					}),
				},
			);

			if (!response.ok) {
				return [];
			}

			const data = await response.json();

			// Formato correto da Evolution API v2: data.messages.records
			if (data.messages?.records && Array.isArray(data.messages.records)) {
				return data.messages.records;
			}

			// Outros formatos possíveis (fallback)
			if (Array.isArray(data)) return data;
			if (data.messages && Array.isArray(data.messages)) return data.messages;
			if (data.data && Array.isArray(data.data)) return data.data;

			return [];
		} catch (_error) {
			return [];
		}
	}

	async sendText(chatId: string, text: string) {
		try {
			// Extrair apenas o número do telefone (remover @s.whatsapp.net ou outros sufixos)
			const phoneNumber = chatId.split('@')[0];

			const response = await fetch(
				`${this.baseUrl}/message/sendText/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						number: phoneNumber,
						text,
					}),
				},
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error(
					`Erro ao enviar mensagem (${response.status}):`,
					errorText,
				);
				throw new Error(
					`Evolution API erro: ${response.statusText} - ${errorText}`,
				);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao enviar mensagem:', error);
			throw error;
		}
	}

	async sendMedia(
		chatId: string,
		mediaUrl: string,
		mediaType: 'image' | 'video' | 'audio' | 'document',
		caption?: string,
		fileName?: string,
	) {
		try {
			// Extrair apenas o número do telefone (remover @s.whatsapp.net ou outros sufixos)
			const phoneNumber = chatId.split('@')[0];

			const endpoint =
				mediaType === 'image'
					? 'sendMedia'
					: mediaType === 'audio'
						? 'sendWhatsAppAudio'
						: 'sendMedia';

			const response = await fetch(
				`${this.baseUrl}/message/${endpoint}/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						number: phoneNumber,
						mediatype: mediaType,
						media: mediaUrl,
						caption,
						fileName,
					}),
				},
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error(`Erro ao enviar mídia (${response.status}):`, errorText);
				throw new Error(
					`Evolution API erro: ${response.statusText} - ${errorText}`,
				);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao enviar mídia:', error);
			throw error;
		}
	}

	async getProfilePicture(chatId: string): Promise<string | null> {
		try {
			const response = await fetch(
				`${this.baseUrl}/chat/fetchProfilePictureUrl/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						number: chatId.split('@')[0], // Remover @s.whatsapp.net
					}),
				},
			);

			if (!response.ok) {
				return null;
			}

			const data = await response.json();
			return data.profilePictureUrl || data.profilePicUrl || null;
		} catch (_error) {
			return null;
		}
	}

	async fetchContact(chatId: string): Promise<any> {
		try {
			const response = await fetch(
				`${this.baseUrl}/chat/fetchProfile/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						number: chatId.split('@')[0],
					}),
				},
			);

			if (!response.ok) {
				return null;
			}

			const data = await response.json();
			return data;
		} catch (_error) {
			return null;
		}
	}

	async connectInstance() {
		try {
			const response = await fetch(
				`${this.baseUrl}/instance/connect/${this.instanceName}`,
				{
					method: 'GET',
					headers: this.getHeaders(),
				},
			);

			if (!response.ok) {
				throw new Error(`Evolution API erro: ${response.statusText}`);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao conectar instância:', error);
			throw error;
		}
	}

	async getInstanceStatus() {
		try {
			const url = `${this.baseUrl}/instance/connectionState/${this.instanceName}`;
			console.log('🔍 [EvolutionAPI] Buscando status da instância:', url);

			const response = await fetch(url, {
				method: 'GET',
				headers: this.getHeaders(),
			});

			console.log(
				'🔍 [EvolutionAPI] Status da resposta:',
				response.status,
				response.statusText,
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error('❌ [EvolutionAPI] Erro na resposta:', errorText);
				throw new Error(`Evolution API erro: ${response.statusText}`);
			}

			const data = await response.json();
			console.log(
				'✅ [EvolutionAPI] Dados retornados:',
				JSON.stringify(data, null, 2),
			);

			return data;
		} catch (error) {
			console.error(
				'❌ [EvolutionAPI] Erro ao buscar status da instância:',
				error,
			);
			throw error;
		}
	}

	async createInstance() {
		try {
			const response = await fetch(`${this.baseUrl}/instance/create`, {
				method: 'POST',
				headers: this.getHeaders(),
				body: JSON.stringify({
					instanceName: this.instanceName,
					qrcode: true,
					integration: 'WHATSAPP-BAILEYS',
				}),
			});

			if (!response.ok) {
				throw new Error(`Evolution API erro: ${response.statusText}`);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao criar instância:', error);
			throw error;
		}
	}

	async getWebhook() {
		try {
			const response = await fetch(
				`${this.baseUrl}/webhook/find/${this.instanceName}`,
				{
					method: 'GET',
					headers: this.getHeaders(),
				},
			);

			if (!response.ok) {
				return null;
			}

			const result = await response.json();
			return result;
		} catch (_error) {
			return null;
		}
	}

	async setWebhook(webhookUrl: string) {
		// Payload correto esperado pela Evolution API
		const payload = {
			webhook: {
				url: webhookUrl,
				enabled: true,
				webhookByEvents: false,
				webhookBase64: false,
				events: ['MESSAGES_UPSERT', 'MESSAGES_UPDATE', 'CONNECTION_UPDATE'],
			},
		};

		const response = await fetch(
			`${this.baseUrl}/webhook/set/${this.instanceName}`,
			{
				method: 'POST',
				headers: this.getHeaders(),
				body: JSON.stringify(payload),
			},
		);

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(
				`Evolution API erro: ${response.statusText} - ${errorText}`,
			);
		}

		const result = await response.json();
		return result;
	}

	async markAsRead(chatId: string, messageId: string) {
		try {
			const response = await fetch(
				`${this.baseUrl}/chat/markMessageAsRead/${this.instanceName}`,
				{
					method: 'POST',
					headers: this.getHeaders(),
					body: JSON.stringify({
						remoteJid: chatId,
						id: messageId,
						fromMe: false,
					}),
				},
			);

			if (!response.ok) {
				throw new Error(`Evolution API erro: ${response.statusText}`);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao marcar como lida:', error);
			throw error;
		}
	}
}

export const evolutionAPI = new EvolutionAPI();
