'use client';

import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Card compacto para mostrar um dado (label + valor + ícone) em grades
 * de "informações rápidas" no topo de telas de detalhe. Reaproveitado
 * do `DetalheVenda` (agro-vendas.tsx) para uso em ClienteDetalhe,
 * FornecedorDetalhe e ProdutoDetalhe.
 */
export function InfoCard({
	icon: Icon,
	label,
	value,
	tone,
}: {
	icon: LucideIcon;
	label: string;
	value: ReactNode;
	/** Cor do ícone (opcional) — 'muted' (default) | 'success' | 'warn' | 'danger' */
	tone?: 'muted' | 'success' | 'warn' | 'danger';
}) {
	const toneCls =
		tone === 'success'
			? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
			: tone === 'warn'
				? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
				: tone === 'danger'
					? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
					: 'bg-muted text-muted-foreground';

	return (
		<Card>
			<CardContent className="flex items-start gap-3 p-4">
				<div className={`rounded-lg p-2 ${toneCls}`}>
					<Icon className="h-4 w-4" />
				</div>
				<div className="min-w-0">
					<p className="text-xs text-muted-foreground">{label}</p>
					<p className="truncate text-sm font-medium">{value || '—'}</p>
				</div>
			</CardContent>
		</Card>
	);
}
