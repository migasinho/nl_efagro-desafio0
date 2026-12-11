/**
 * Versão server-only do `tenant-mode.ts`. Usa `process.env.TENANT_MODE`
 * (sem prefixo NEXT_PUBLIC) — útil em Server Components/Route Handlers
 * para evitar leak da decisão de modo via bundle do client quando a
 * env pública não estiver definida.
 *
 * Em produção, ambas (`TENANT_MODE` e `NEXT_PUBLIC_TENANT_MODE`) devem
 * ser setadas no projeto Vercel do tenant — em modo course_only é
 * necessário porque o middleware Edge usa a versão pública.
 */
import 'server-only';

export type TenantMode = 'full' | 'course_only';

export function getTenantModeServer(): TenantMode {
	const v = process.env.TENANT_MODE ?? process.env.NEXT_PUBLIC_TENANT_MODE;
	return v === 'course_only' ? 'course_only' : 'full';
}

export const isCourseOnlyServer = (): boolean =>
	getTenantModeServer() === 'course_only';

export const isFullServer = (): boolean => getTenantModeServer() === 'full';
