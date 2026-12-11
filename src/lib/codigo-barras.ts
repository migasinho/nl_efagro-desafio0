/**
 * Normaliza código de barras para comparação e armazenamento consistente.
 * Remove espaços e caracteres não alfanuméricos.
 */
export function normalizarCodigoBarras(
	codigo: string | null | undefined,
): string | null {
	if (!codigo || typeof codigo !== 'string') return null;
	const normalizado = codigo.trim().replace(/[^a-zA-Z0-9]/g, '');
	return normalizado === '' ? null : normalizado;
}
