// lib/empresa-domain.ts
// Helper para obter o domínio da empresa baseado na variável de ambiente

/**
 * Obtém o domínio da empresa baseado em NEXT_PUBLIC_COMPANY_SYSTEM
 * Usado para filtrar eventos WebSocket por empresa em sistemas multi-tenant
 */
export function getEmpresaDomain(): string | undefined {
	let base = process.env.NEXT_PUBLIC_COMPANY_SYSTEM?.replace(
		/\s+/g,
		'',
	).toLowerCase();

	if (base && !base.endsWith('.com')) {
		base += '.com';
	}

	return base;
}
