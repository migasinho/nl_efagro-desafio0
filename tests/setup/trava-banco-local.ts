/**
 * Trava de segurança do Desafio 0.
 *
 * Os testes criam e apagam dados. Se rodarem contra o banco errado (produção no
 * Supabase), o estrago é real. Esta função deve LANÇAR um erro (throw) e assim
 * abortar a suíte inteira se a URL não apontar para um banco na própria máquina.
 *
 * @param url - valor de DATABASE_URL (pode vir undefined se a variável faltar)
 */
export function assertBancoLocal(url: string | undefined): void {
if (!url)  {
	throw new Error ('DATABASE_URL não foi definida. Crie o .env.test a partir do .env.test.example. ');
}
const host = new URL(url).hostname;
const permitidos = ['localhost', '127.0.0.1']
if (!permitidos.includes(host)) {
	throw new Error(`testes bloqueados: o banco "${host}" não é local. Use só o banco do Docker.`);
}
}