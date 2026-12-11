import { LogOut } from 'lucide-react';
import { redirect } from 'next/navigation';
import type React from 'react';
import { logout } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const metadata = { title: 'Área do contador' };

/**
 * Layout próprio do contador: não monta o EstoqueProvider nem o
 * getInitialData do /dashboard (que carregam dados da operação inteira).
 * O usuário é relido do banco a cada carga: desativar o acesso vale na hora.
 */
export default async function ContadorLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await getSession();
	if (!session) redirect('/login');

	const me = await prisma.user_System.findUnique({
		where: { id: session.userId },
		select: { nome: true, cargo: true, ativo: true, companyId: true },
	});
	if (me && (me.cargo ?? '').toLowerCase() !== 'contador') {
		redirect('/dashboard');
	}

	const empresa =
		me?.ativo && me.companyId
			? await prisma.company.findUnique({
					where: { id: me.companyId },
					select: { name: true },
				})
			: null;

	return (
		<div className="min-h-screen bg-background">
			<header className="border-b bg-card">
				<div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold">
							Área do contador
							{empresa?.name ? ` · ${empresa.name}` : ''}
						</p>
						<p className="truncate text-xs text-muted-foreground">
							{me?.nome ?? session.nome}
						</p>
					</div>
					<form action={logout}>
						<Button type="submit" variant="outline" size="sm">
							<LogOut className="mr-1 h-4 w-4" />
							Sair
						</Button>
					</form>
				</div>
			</header>
			<main className="mx-auto max-w-6xl px-4 py-6">
				{me?.ativo ? (
					children
				) : (
					<p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
						Seu acesso está desativado. Fale com o administrador da empresa.
					</p>
				)}
			</main>
		</div>
	);
}
