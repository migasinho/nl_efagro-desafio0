'use client';

import { Loader2 } from 'lucide-react';
import { Suspense } from 'react';
import { AppTopBar } from '@/components/app-topbar';
import { useEstoque } from '@/components/estoque-context';
import { DashboardSkeleton } from '@/components/loading-skeleton';
import { useNavigation } from '@/components/navigation-context';

interface DashboardShellProps {
	children: React.ReactNode;
}

/**
 * Wrapper do layout do dashboard. Mantém o AppTopBar sempre visível para
 * navegação. Remove padding extra quando Profissão Laser está ativo para
 * dar mais espaço ao conteúdo.
 */
export function DashboardShell({ children }: DashboardShellProps) {
	const { activeComponent } = useNavigation();
	const { canAccessByPlan, isOnlyProfissao, isLoading } = useEstoque();

	if (isLoading) {
		return (
			<div className="flex h-svh w-full items-center justify-center bg-background">
				<div className="flex flex-col items-center gap-4">
					<Loader2 className="h-8 w-8 animate-spin text-primary" />
					<p className="text-sm text-muted-foreground">Carregando dados...</p>
				</div>
			</div>
		);
	}

	const isPLFullscreen =
		activeComponent === 'profissao-laser' ||
		activeComponent === 'editor-canva' ||
		(isOnlyProfissao && !canAccessByPlan(activeComponent));

	return (
		<div
			className={`flex w-full flex-col ${isPLFullscreen ? 'h-svh overflow-hidden' : 'min-h-svh flex-1'}`}
		>
			<AppTopBar />
			<main className="flex flex-1 flex-col pt-14 min-h-0 bg-background">
				<div
					className={`flex flex-1 flex-col min-h-0 ${
						isPLFullscreen ? 'gap-0 p-0' : 'gap-4 p-4'
					}`}
				>
					<Suspense fallback={<DashboardSkeleton />}>{children}</Suspense>
				</div>
			</main>
		</div>
	);
}
