import { redirect } from 'next/navigation';

/**
 * Raiz do sistema interno de gestão (Fraga Legumes).
 * Não há mais loja pública: a raiz envia direto para o dashboard.
 * O middleware redireciona para /login quando não há sessão.
 */
export default function RootPage() {
	redirect('/dashboard');
}
