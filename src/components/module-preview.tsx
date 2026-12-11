'use client';

import { Eye } from 'lucide-react';
import { ControlePlano } from '@/components/controle-plano';
import { ControleSistema } from '@/components/controle-sistema';
import { Dashboard } from '@/components/dashboard';
import { Financeiro } from '@/components/financeiro';
import { GerenciamentoSistema } from '@/components/gerenciamento-sistema';
import { GestaoCustosMetalLaser } from '@/components/gestao-custos';
import { IACompleta } from '@/components/ia-completa';
import { Omni } from '@/components/omni';
import { Relatorios } from '@/components/relatorios';

/** Mapa de moduleId para componente React do módulo (preview read-only). */
const MODULE_COMPONENTS: Record<string, React.ComponentType | null> = {
	dashboard: Dashboard,
	custos: GestaoCustosMetalLaser,
	financeiro: Financeiro,
	relatorios: Relatorios,
	rh: ControleSistema,
	gerenciamento: GerenciamentoSistema,
	'ia-completa': IACompleta,
	omni: Omni,
	'controle-plano': ControlePlano,
};

export interface ModulePreviewProps {
	moduleId: string;
}

/**
 * Renderiza o módulo real dentro de um container com altura fixa para preview no modal.
 * O módulo é exibido em modo somente leitura (mesmo componente, sem alterar comportamento).
 */
export function ModulePreview({ moduleId }: ModulePreviewProps) {
	const Component = moduleId ? (MODULE_COMPONENTS[moduleId] ?? null) : null;

	if (!Component) {
		return (
			<div className="flex h-[420px] items-center justify-center rounded-xl border border-border/60 bg-muted/20">
				<p className="text-sm text-muted-foreground">
					Preview não disponível para este módulo.
				</p>
			</div>
		);
	}

	return (
		<div className="relative overflow-hidden rounded-xl border border-border/80 bg-background shadow-inner">
			<div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/95 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-200">
				<Eye className="h-3.5 w-3.5" />
				Preview do módulo
			</div>
			<div className="h-[420px] overflow-auto pt-12 pb-4 pl-4 pr-4">
				<Component />
			</div>
		</div>
	);
}
