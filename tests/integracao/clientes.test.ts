// Teste de INTEGRAÇÃO: chama a rota real GET /api/clientes contra o banco local.
// Pré-requisito: banco no ar e semeado (npm run test:db:up && npm run test:db:reset).
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

// Fora do Next não existe "requisição", então simulamos o cookie da sessão.
let cookieSessao: string | undefined;
vi.mock('next/headers', () => ({
	cookies: async () => ({
		get: (nome: string) =>
			nome === 'session' && cookieSessao ? { value: cookieSessao } : undefined,
	}),
	headers: async () => new Headers(),
}));

const { GET } = await import('../../src/app/api/clientes/route');
const { encrypt } = await import('../../src/lib/auth');
const { default: prisma } = await import('../../src/lib/prisma');

/** Monta o cookie de sessão de um usuário do seed, como o login faria. */
async function logarComo(email: string) {
	const user = await prisma.user_System.findUniqueOrThrow({ where: { email } });
	cookieSessao = await encrypt({
		userId: user.id,
		email: user.email,
		nome: user.nome,
		cargo: user.cargo,
		companyId: user.companyId,
		expiresAt: new Date(Date.now() + 60 * 60 * 1000),
	});
}

function chamarRota() {
	return GET(new NextRequest('http://localhost/api/clientes'));
}

describe('GET /api/clientes', () => {
	beforeAll(async () => {
		const empresas = await prisma.company.count();
		if (empresas < 2) {
			throw new Error('Banco sem seed. Rode: npm run test:db:reset');
		}
	});

	it('sem login, responde 401', async () => {
		cookieSessao = undefined;
		const resposta = await chamarRota();
		expect(resposta.status).toBe(401);
	});

	it('admin da empresa A vê os clientes da empresa A', async () => {
		await logarComo('admin.a@teste.local');
		const resposta = await chamarRota();
		expect(resposta.status).toBe(200);
		const clientes = (await resposta.json()) as { nome: string }[];
		expect(clientes.map((c) => c.nome)).toContain('Mercado Fictício A');
	});

	it('admin da empresa A NÃO vê clientes da empresa B (isolamento)', async () => {
		await logarComo('admin.a@teste.local');
		const clientes = (await (await chamarRota()).json()) as { nome: string }[];
		expect(clientes.map((c) => c.nome)).not.toContain('Mercado Fictício B');
	});
});
