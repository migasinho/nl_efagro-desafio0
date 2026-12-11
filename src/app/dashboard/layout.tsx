import { redirect } from 'next/navigation';
import type React from 'react';
import { AuthProvider } from '@/components/auth-context';
import { DashboardShell } from '@/components/dashboard-shell';
import { EstoqueProvider } from '@/components/estoque-context';
import { FloatingElementsGate } from '@/components/floating-elements-gate';
import { NavigationProvider } from '@/components/navigation-context';
import PresenceReporter from '@/components/presence-reporter';
import { SidebarPreferencesProvider } from '@/components/sidebar-preferences-context';
import { SidebarProvider } from '@/components/ui/sidebar';
import { getSession } from '@/lib/auth';
import { getInitialData } from '@/lib/initial-data';

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await getSession();

	if (!session) {
		redirect('/login');
	}
	// O contador tem área própria e não pode carregar os dados do dashboard.
	if ((session.cargo ?? '').toLowerCase() === 'contador') {
		redirect('/contador');
	}

	const user = {
		id: session.userId,
		email: session.email,
		nome: session.nome,
		cargo: session.cargo,
	};

	// 🚀 OTIMIZAÇÃO: Buscar TODOS os dados no servidor ANTES de renderizar
	const initialData = await getInitialData(user.id);

	// Determinar componente inicial baseado nas permissões
	let initialComponent = 'dashboard';
	if (initialData.company?.only_profissao === true) {
		initialComponent = 'profissao-laser';
	} else if (initialData.permissoes?.dashboard?.canView === false) {
		initialComponent = 'estoque';
	}

	return (
		<AuthProvider initialUser={user}>
			<PresenceReporter />
			<EstoqueProvider
				initialDataLoaded
				initialProdutos={initialData.produtos}
				initialPedidos={initialData.pedidos}
				initialCarrinhosAbandonados={initialData.carrinhosAbandonados}
				initialPerdas={initialData.perdas}
				initialCustos={initialData.custos}
				initialTransacoes={initialData.transacoes}
				initialContasBancarias={initialData.contasBancarias}
				initialPagamentosAgendados={initialData.pagamentosAgendados}
				initialPagamentosFornecedores={initialData.pagamentosFornecedores}
				initialUsuarios={initialData.usuarios}
				initialPermissoes={initialData.permissoes}
				initialPasswordActionAtiva={initialData.passwordActionAtiva}
				initialLojas={initialData.lojas}
				initialEstoquesLoja={initialData.estoquesLoja}
				initialArquivosEstoqueLoja={initialData.arquivosEstoqueLoja}
				initialMovimentacoesEstoqueLoja={initialData.movimentacoesEstoqueLoja}
				initialCompany={initialData.company}
			>
				<NavigationProvider initialComponent={initialComponent}>
					<SidebarPreferencesProvider>
						<SidebarProvider>
							<DashboardShell>{children}</DashboardShell>
							<FloatingElementsGate />
						</SidebarProvider>
					</SidebarPreferencesProvider>
				</NavigationProvider>
			</EstoqueProvider>
		</AuthProvider>
	);
}
