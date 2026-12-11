/**
 * Normalização canônica de slug do tenant.
 *
 * ⚠️ IMPORTANTE: Esta função precisa ser byte-a-byte idêntica à
 * `normalizeCompanySlug` em `profissao-laser-API/src/utils/normalize.ts`.
 * Qualquer divergência quebra lookups `pl_tenant.slug = ?` na API central.
 *
 * Exemplos:
 *   "Meta Laser"      → "metalaser"
 *   "Dr. João's Co."  → "drjoaosco"
 *   "Clínica Belêza"  → "clinicabeleza"
 *
 * ⚠️ Atenção: `resolveUniqueSlug()` na API adiciona sufixo numérico em caso de
 * colisão (ex.: "metalaser2"). Portanto, em runtime preferir sempre
 * `process.env.TENANT_SLUG` se existir — e usar esta função só como fallback.
 */
export function normalizeCompanySlug(name: string): string {
	return name
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]/g, '')
		.trim();
}

/**
 * Retorna o slug do tenant atual. Prioriza env var (autoritativo) e faz
 * fallback pra normalização do nome da empresa.
 */
export function resolveTenantSlug(companyName: string): string {
	const envSlug = process.env.TENANT_SLUG?.trim();
	if (envSlug) return envSlug;
	return normalizeCompanySlug(companyName);
}
