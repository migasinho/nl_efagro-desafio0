// Cliente para ZAPI (instância)
// ZAPI_SECURITY_TOKEN = Token de Segurança da Conta (Client-Token header)
// ZAPI_CLIENT_TOKEN = fallback (Token de Parceiro NÃO funciona aqui)
const ZAPI_BASE_URL = 'https://api.z-api.io';
const ZAPI_SECURITY_TOKEN =
	process.env.ZAPI_SECURITY_TOKEN || process.env.ZAPI_CLIENT_TOKEN || '';
const ZAPI_INSTANCE_ID = process.env.ZAPI_INSTANCE_ID || '';
const ZAPI_INSTANCE_TOKEN = process.env.ZAPI_INSTANCE_TOKEN || '';

export interface ZAPIMessage {
	phone?: string;
	message?: string;
	text?: string;
	messageId?: string;
	id?: string;
	timestamp?: number | string | Date;
	type?: string;
	fromMe?: boolean;
	status?: string;
	caption?: string;
	fileName?: string;
	name?: string;
	mimeType?: string;
	mediaUrl?: string;
	url?: string;
	pushName?: string;
	from?: string;
	conversation?: string;
	body?: string;
}

export interface ZAPIChat {
	phone: string;
	name?: string;
	pushName?: string;
	profilePicture?: string;
	lastMessage?: string;
	lastMessageTime?: number | string | Date;
	unreadCount?: number;
	timestamp?: number | string | Date;
	updatedAt?: number | string | Date;
	createdAt?: number | string | Date;
}

export interface ZAPIInstanceStatus {
	connected: boolean;
	qrCode?: string;
	status: string;
	phoneNumber?: string;
	profileName?: string;
}

export interface ZAPIClientConfig {
	instanceId?: string;
	instanceToken?: string;
	clientToken?: string;
}

export class ZAPIClient {
	private baseUrl: string;
	private clientToken: string;
	private instanceId: string;
	private instanceToken: string;

	constructor(config?: ZAPIClientConfig) {
		this.baseUrl = ZAPI_BASE_URL;
		this.clientToken = config?.clientToken || ZAPI_SECURITY_TOKEN;
		this.instanceId = config?.instanceId || ZAPI_INSTANCE_ID;
		this.instanceToken = config?.instanceToken || ZAPI_INSTANCE_TOKEN;
	}

	private getHeaders() {
		return {
			'Content-Type': 'application/json',
			'Client-Token': this.clientToken,
		};
	}

	private getInstanceUrl(endpoint: string): string {
		return `${this.baseUrl}/instances/${this.instanceId}/token/${this.instanceToken}${endpoint}`;
	}

	/**
	 * Buscar chats/conversas
	 */
	async fetchChats(): Promise<ZAPIChat[]> {
		try {
			const response = await fetch(this.getInstanceUrl('/chats'), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				console.warn(`⚠️ [ZAPI] Erro ao buscar chats (${response.status})`);
				return [];
			}

			const data = await response.json();

			// ZAPI retorna array de chats diretamente ou em data/chats
			let chats: ZAPIChat[] = [];

			if (Array.isArray(data)) {
				chats = data;
			} else if (data.chats && Array.isArray(data.chats)) {
				chats = data.chats;
			} else if (data.data && Array.isArray(data.data)) {
				chats = data.data;
			} else if (data.result && Array.isArray(data.result)) {
				chats = data.result;
			}

			return chats;
		} catch (error) {
			console.warn('⚠️ [ZAPI] Erro ao buscar chats:', error);
			return [];
		}
	}

	/**
	 * IMPORTANTE: A ZAPI não possui endpoint para buscar mensagens antigas de um chat.
	 * As mensagens chegam apenas via WEBHOOK em tempo real.
	 * Este método retorna array vazio para manter compatibilidade com o código existente.
	 *
	 * Para obter mensagens:
	 * 1. Configure o webhook da ZAPI
	 * 2. As mensagens chegarão em tempo real via webhook
	 * 3. Serão armazenadas no banco de dados
	 * 4. A aplicação busca as mensagens do banco, não da ZAPI
	 */
	async fetchMessages(_chatId: string, _limit = 50): Promise<ZAPIMessage[]> {
		// ZAPI não possui endpoint para buscar mensagens antigas
		// Mensagens chegam apenas via webhook
		return [];
	}

	/**
	 * Enviar mensagem de texto
	 */
	async sendText(chatId: string, text: string) {
		try {
			// ZAPI usa o número do telefone (sem @s.whatsapp.net)
			const phone = chatId.split('@')[0];

			const response = await fetch(this.getInstanceUrl('/send-text'), {
				method: 'POST',
				headers: this.getHeaders(),
				body: JSON.stringify({
					phone,
					message: text,
				}),
			});

			if (!response.ok) {
				const errorText = await response.text();
				console.error(
					`Erro ao enviar mensagem (${response.status}):`,
					errorText,
				);
				throw new Error(`ZAPI erro: ${response.statusText} - ${errorText}`);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao enviar mensagem:', error);
			throw error;
		}
	}

	/**
	 * Enviar mídia (imagem, vídeo, áudio, documento)
	 * @param chatId - ID do chat (formato: numero@s.whatsapp.net)
	 * @param mediaContent - Conteúdo da mídia em base64 (sem prefixo data URI) ou URL pública
	 * @param mediaType - Tipo da mídia: image, video, audio, document
	 * @param mimeType - MIME type do arquivo (ex: image/png, audio/mp3, application/pdf)
	 * @param caption - Legenda opcional
	 * @param fileName - Nome do arquivo (obrigatório para documentos)
	 * @param isBase64 - Se true, mediaContent é base64; se false, é URL
	 */
	async sendMedia(
		chatId: string,
		mediaContent: string,
		mediaType: 'image' | 'video' | 'audio' | 'document',
		mimeType: string,
		caption?: string,
		fileName?: string,
		isBase64: boolean = true,
	) {
		try {
			// ZAPI usa o número do telefone (sem @s.whatsapp.net)
			const phone = chatId.split('@')[0];

			// Montar conteúdo da mídia: se base64, adicionar prefixo data URI
			let mediaValue: string;
			if (isBase64) {
				// Formato data URI: data:mimeType;base64,conteudo
				mediaValue = `data:${mimeType};base64,${mediaContent}`;
			} else {
				// URL pública
				mediaValue = mediaContent;
			}

			// Mapear tipos de mídia para endpoints da ZAPI (usando endpoints oficiais)
			let endpoint: string;
			let body: Record<string, any>;

			switch (mediaType) {
				case 'image':
					endpoint = '/send-image';
					body = {
						phone,
						image: mediaValue,
					};
					break;

				case 'video':
					endpoint = '/send-video';
					body = {
						phone,
						video: mediaValue,
					};
					break;

				case 'audio':
					endpoint = '/send-audio';
					body = {
						phone,
						audio: mediaValue,
					};
					break;

				case 'document':
					endpoint = '/send-document';
					body = {
						phone,
						document: mediaValue,
						fileName: fileName || 'documento',
					};
					break;

				default:
					throw new Error(`Tipo de mídia não suportado: ${mediaType}`);
			}

			// Adicionar caption se fornecido (exceto para áudio que não suporta)
			if (caption && mediaType !== 'audio') {
				body.caption = caption;
			}

			console.log(`📤 [ZAPI] Enviando ${mediaType} para ${phone}`, {
				endpoint,
				isBase64,
				mimeType,
				fileName,
				hasCaption: !!caption,
				contentLength: mediaContent.length,
			});

			const response = await fetch(this.getInstanceUrl(endpoint), {
				method: 'POST',
				headers: this.getHeaders(),
				body: JSON.stringify(body),
			});

			if (!response.ok) {
				const errorText = await response.text();
				console.error(
					`❌ [ZAPI] Erro ao enviar mídia (${response.status}):`,
					errorText,
				);
				throw new Error(`ZAPI erro: ${response.statusText} - ${errorText}`);
			}

			const result = await response.json();
			console.log(`✅ [ZAPI] ${mediaType} enviado com sucesso:`, result);

			return result;
		} catch (error) {
			console.error('❌ [ZAPI] Erro ao enviar mídia:', error);
			throw error;
		}
	}

	/**
	 * Buscar foto de perfil
	 */
	async getProfilePicture(chatId: string): Promise<string | null> {
		try {
			const phone = chatId.split('@')[0];

			const response = await fetch(
				this.getInstanceUrl(`/profile-picture/${phone}`),
				{
					method: 'GET',
					headers: this.getHeaders(),
				},
			);

			if (!response.ok) {
				return null;
			}

			const data = await response.json();
			return data.profilePicture || data.profile_picture || data.url || null;
		} catch (_error) {
			return null;
		}
	}

	/**
	 * Buscar informações do contato
	 */
	async fetchContact(chatId: string): Promise<any> {
		try {
			const phone = chatId.split('@')[0];

			const response = await fetch(this.getInstanceUrl(`/phone/${phone}`), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				return null;
			}

			return await response.json();
		} catch (_error) {
			return null;
		}
	}

	/**
	 * Verificar status da instância
	 * Z-API /status retorna: { connected: boolean, smartphoneConnected: boolean, error?: string }
	 */
	async getInstanceStatus(): Promise<ZAPIInstanceStatus> {
		try {
			const response = await fetch(this.getInstanceUrl('/status'), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				throw new Error(`ZAPI erro: ${response.statusText}`);
			}

			const data = await response.json();

			// Z-API retorna { connected: boolean, smartphoneConnected: boolean, error?: string }
			const isConnected = data.connected === true;
			const status = isConnected ? 'connected' : 'disconnected';

			return {
				connected: isConnected,
				status,
				qrCode: data.qrCode || data.qrcode || null,
				phoneNumber: data.phoneNumber || data.phone || null,
				profileName: data.profileName || data.name || null,
			};
		} catch (error) {
			console.error('Erro ao buscar status da instância:', error);
			throw error;
		}
	}

	/**
	 * Conectar instância (gerar QR Code)
	 * Z-API endpoint: GET /qr-code/image → retorna { value: "data:image/png;base64,..." }
	 */
	async connectInstance() {
		try {
			const response = await fetch(this.getInstanceUrl('/qr-code/image'), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					`ZAPI erro ao gerar QR: ${response.status} ${response.statusText} - ${errorText}`,
				);
			}

			const data = await response.json();

			return {
				qrcode: {
					base64:
						data.value || data.qrCode || data.qrcode || data.base64 || null,
				},
				status: 'connecting',
			};
		} catch (error) {
			console.error('Erro ao conectar instância:', error);
			throw error;
		}
	}

	/**
	 * Buscar QR Code atualizado (para refresh polling)
	 * Z-API endpoint: GET /qr-code/image → retorna { value: "data:image/png;base64,..." }
	 */
	async getQRCode(): Promise<string | null> {
		try {
			const response = await fetch(this.getInstanceUrl('/qr-code/image'), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				const errorText = await response.text().catch(() => '');
				console.warn(
					`⚠️ [ZAPI] QR code endpoint retornou ${response.status}: ${errorText}`,
				);
				return null;
			}

			const data = await response.json();
			const qrCode =
				data.value || data.qrCode || data.qrcode || data.base64 || null;
			if (!qrCode) {
				console.warn(
					'⚠️ [ZAPI] QR code response sem imagem:',
					JSON.stringify(data).substring(0, 200),
				);
			}
			return qrCode;
		} catch (error) {
			console.warn(
				'⚠️ [ZAPI] Erro ao buscar QR code:',
				error instanceof Error ? error.message : error,
			);
			return null;
		}
	}

	/**
	 * Restaurar sessão anterior (reconectar sem QR Code)
	 * Z-API endpoint: GET /restore-session → retorna { value: true }
	 */
	async restoreSession(): Promise<{ restored: boolean }> {
		try {
			const response = await fetch(this.getInstanceUrl('/restore-session'), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) return { restored: false };

			const data = await response.json();
			return { restored: data.value === true };
		} catch {
			return { restored: false };
		}
	}

	/**
	 * Configurar webhook
	 */
	async setWebhook(webhookUrl: string) {
		const response = await fetch(this.getInstanceUrl('/webhook'), {
			method: 'POST',
			headers: this.getHeaders(),
			body: JSON.stringify({
				webhook: webhookUrl,
				webhookByEvents: false,
			}),
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`ZAPI erro: ${response.statusText} - ${errorText}`);
		}

		return await response.json();
	}

	/**
	 * Marcar mensagem como lida
	 */
	async markAsRead(chatId: string, messageId: string) {
		try {
			const phone = chatId.split('@')[0];

			const response = await fetch(this.getInstanceUrl('/read-message'), {
				method: 'POST',
				headers: this.getHeaders(),
				body: JSON.stringify({
					phone,
					messageId,
				}),
			});

			if (!response.ok) {
				throw new Error(`ZAPI erro: ${response.statusText}`);
			}

			return await response.json();
		} catch (error) {
			console.error('Erro ao marcar como lida:', error);
			throw error;
		}
	}

	/**
	 * Baixar mídia base64
	 */
	async getMediaBase64(
		messageId: string,
		chatId?: string,
	): Promise<string | null> {
		try {
			const _phone = chatId ? chatId.split('@')[0] : null;

			const response = await fetch(this.getInstanceUrl(`/media/${messageId}`), {
				method: 'GET',
				headers: this.getHeaders(),
			});

			if (!response.ok) {
				return null;
			}

			const data = await response.json();
			return data.base64 || data.mediaBase64 || null;
		} catch (error) {
			console.error('Erro ao baixar mídia:', error);
			return null;
		}
	}
}

/**
 * Factory para criar ZAPIClient com credenciais do banco
 */
export function createZapiClient(
	instanceId: string,
	instanceToken: string,
): ZAPIClient {
	return new ZAPIClient({ instanceId, instanceToken });
}

/**
 * Instância padrão (backward-compatible) usando env vars
 */
export const zapiClient = new ZAPIClient();
