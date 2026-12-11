/**
 * Modo do tenant — controla se este Vercel project é:
 *  - 'full': sistema completo de gestão + Profissão Laser (legado)
 *  - 'course_only': apenas Profissão Laser via /curso (sem DB local)
 *
 * Setado via env `NEXT_PUBLIC_TENANT_MODE` no projeto Vercel do tenant.
 */
export type TenantMode = 'full' | 'course_only';

export const TENANT_MODE: TenantMode =
	(process.env.NEXT_PUBLIC_TENANT_MODE as TenantMode | undefined) ?? 'full';

export const isCourseOnly = (): boolean => TENANT_MODE === 'course_only';
export const isFull = (): boolean => TENANT_MODE === 'full';
