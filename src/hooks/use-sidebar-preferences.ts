'use client';

import { useSidebarPreferencesContext } from '@/components/sidebar-preferences-context';

/**
 * Consome o contexto de preferências do sidebar (SidebarPreferencesProvider).
 * Garante estado compartilhado entre AppSidebar e UserMenu para reload imediato ao salvar.
 */
export function useSidebarPreferences() {
	return useSidebarPreferencesContext();
}
