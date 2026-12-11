import { DashboardSkeleton } from '@/components/loading-skeleton';

// Streaming do App Router: mostra o skeleton do dashboard enquanto o
// layout server-side aguarda getInitialData, em vez de travar a tela vazia.
export default function Loading() {
	return <DashboardSkeleton />;
}
