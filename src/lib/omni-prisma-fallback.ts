/**
 * Detecta erros de schema Prisma (ex: coluna inexistente no banco).
 * Usado para aplicar fallbacks baseados em env vars quando o banco está desatualizado.
 */
export function isPrismaSchemaError(err: unknown): boolean {
	const code = (err as { code?: string })?.code;
	const msg = String((err as Error)?.message ?? '');
	return code === 'P2022' || msg.includes('does not exist');
}
