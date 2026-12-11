/**
 * Utilitários para validação e normalização de datas do Omni/ZAPI
 */

/**
 * Valida e normaliza um timestamp para uma data válida
 * @param timestamp - Timestamp em qualquer formato (número, string, Date)
 * @returns Date válida ou data atual se inválida
 */
export function validateAndNormalizeDate(timestamp: any): Date {
	try {
		if (!timestamp) {
			return new Date();
		}

		// Se for número, tratar como timestamp Unix (segundos ou milissegundos)
		if (typeof timestamp === 'number') {
			// Validar se o número está em um range razoável antes de converter
			// Timestamps Unix válidos estão entre 946684800 (2000-01-01) e 4102444800 (2100-01-01)
			// Em segundos: entre 946684800 e 4102444800
			// Em milissegundos: entre 946684800000 e 4102444800000

			let timestampMs: number;

			// Se for muito grande, provavelmente está em milissegundos
			if (timestamp > 1e12) {
				timestampMs = timestamp;
			} else if (timestamp > 1e10) {
				// Entre 1e10 e 1e12, pode ser milissegundos
				timestampMs = timestamp;
			} else {
				// Provavelmente está em segundos
				timestampMs = timestamp * 1000;
			}

			const date = new Date(timestampMs);

			// Validar se a data é válida e está em um range razoável
			// Entre 2000 e 2100
			const year = date.getFullYear();
			if (Number.isNaN(date.getTime()) || year < 2000 || year > 2100) {
				console.warn(
					`⚠️ [DateUtils] Data inválida ou fora do range: ${timestamp} -> ano ${year}, usando data atual`,
				);
				return new Date();
			}

			return date;
		}

		// Se for string, tentar parsear
		if (typeof timestamp === 'string') {
			// Verificar se é uma string de data ISO inválida (com sinais + no início)
			if (timestamp.startsWith('+') || timestamp.includes('+057')) {
				console.warn(
					`⚠️ [DateUtils] Data com formato inválido detectado: ${timestamp}, usando data atual`,
				);
				return new Date();
			}

			// Tentar parsear como ISO string
			const date = new Date(timestamp);

			// Validar se a data é válida e está em um range razoável
			const year = date.getFullYear();
			if (Number.isNaN(date.getTime()) || year < 2000 || year > 2100) {
				console.warn(
					`⚠️ [DateUtils] Data inválida ou fora do range: ${timestamp} -> ano ${year}, usando data atual`,
				);
				return new Date();
			}

			return date;
		}

		// Se for Date, validar e retornar
		if (timestamp instanceof Date) {
			const year = timestamp.getFullYear();
			if (Number.isNaN(timestamp.getTime()) || year < 2000 || year > 2100) {
				console.warn(
					`⚠️ [DateUtils] Data inválida ou fora do range, usando data atual`,
				);
				return new Date();
			}
			return timestamp;
		}

		// Se não conseguir processar, retornar data atual
		console.warn(
			`⚠️ [DateUtils] Formato de data não reconhecido: ${typeof timestamp}, usando data atual`,
		);
		return new Date();
	} catch (error) {
		console.warn(
			`⚠️ [DateUtils] Erro ao processar data: ${timestamp}, usando data atual`,
			error,
		);
		return new Date();
	}
}

/**
 * Extrai timestamp de diferentes formatos de resposta da ZAPI
 * @param data - Dados que podem conter timestamp
 * @returns Timestamp normalizado ou null
 */
export function extractTimestamp(data: any): number | null {
	if (!data) return null;

	// Tentar diferentes campos comuns
	const timestamp =
		data.timestamp ||
		data.messageTimestamp ||
		data.lastMessageTime ||
		data.updatedAt ||
		data.createdAt ||
		data.time ||
		data.date;

	if (!timestamp) return null;

	// Se for número, retornar direto
	if (typeof timestamp === 'number') {
		return timestamp;
	}

	// Se for string, tentar parsear
	if (typeof timestamp === 'string') {
		// Se for uma string numérica, converter
		const num = parseFloat(timestamp);
		if (!Number.isNaN(num)) {
			return num;
		}

		// Tentar parsear como data
		const date = new Date(timestamp);
		if (!Number.isNaN(date.getTime())) {
			return Math.floor(date.getTime() / 1000); // Converter para segundos
		}
	}

	// Se for Date, converter para timestamp
	if (timestamp instanceof Date) {
		return Math.floor(timestamp.getTime() / 1000);
	}

	return null;
}
