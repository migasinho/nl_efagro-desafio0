import { Skeleton } from '@/components/ui/skeleton';

/**
 * Skeletons de carregamento para os módulos agro. Padrão espelhado do
 * system_porteira: o skeleton só aparece na PRIMEIRA carga (lista vazia);
 * em refetch silencioso o React Query mantém o conteúdo anterior visível,
 * então a tela nunca "pisca" nem trava.
 */

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
	return (
		<div className="space-y-2 p-4">
			{Array.from({ length: rows }).map((_, i) => (
				<div
					key={`list-row-${i}`}
					className="flex items-center justify-between rounded-md border p-3"
				>
					<Skeleton className="h-4 w-1/3" />
					<Skeleton className="h-4 w-24" />
				</div>
			))}
		</div>
	);
}

export function CardGridSkeleton({ cards = 4 }: { cards?: number }) {
	return (
		<div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
			{Array.from({ length: cards }).map((_, i) => (
				<div key={`card-${i}`} className="space-y-3 rounded-lg border p-4">
					<Skeleton className="h-4 w-24" />
					<Skeleton className="h-8 w-32" />
					<Skeleton className="h-3 w-20" />
				</div>
			))}
		</div>
	);
}

export function TableSkeleton({
	rows = 8,
	cols = 4,
}: {
	rows?: number;
	cols?: number;
}) {
	return (
		<div className="space-y-2 p-4">
			<Skeleton className="h-10 w-full" />
			{Array.from({ length: rows }).map((_, i) => (
				<div key={`table-row-${i}`} className="flex gap-2">
					{Array.from({ length: cols }).map((_, j) => (
						<Skeleton key={`table-cell-${i}-${j}`} className="h-9 flex-1" />
					))}
				</div>
			))}
		</div>
	);
}
