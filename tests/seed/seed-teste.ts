// Seed de TESTE: apaga tudo do banco local e cria dados 100% fictícios.
// Uso: npm run test:db:seed   (ou npm run test:db:reset, que migra + semeia)
//
// Cria duas empresas (A e B) com a mesma "forma" de dados, para que os testes
// possam provar que a empresa A não enxerga nada da empresa B.
import { assertBancoLocal } from '../setup/trava-banco-local';

// A trava roda ANTES de importar o prisma (o import abaixo é dinâmico de propósito).
assertBancoLocal(process.env.DATABASE_URL);

const { default: prisma } = await import('../../src/lib/prisma');
const { registrarMovimento } = await import('../../src/lib/estoque-ledger');
const { DEFAULT_PERMISSIONS_BY_CARGO } = await import(
	'../../src/lib/default-permissions'
);
const bcrypt = (await import('bcryptjs')).default;

/** Senha de todos os usuários fictícios. Só existe no banco local. */
export const SENHA_TESTE = 'senha-teste-123';

/** Apaga todas as tabelas (menos o controle de migrations). Repetível. */
async function limparBanco() {
	const tabelas = await prisma.$queryRaw<{ tablename: string }[]>`
		SELECT tablename FROM pg_tables
		WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
	if (tabelas.length === 0) return;
	const lista = tabelas.map((t) => `"public"."${t.tablename}"`).join(', ');
	await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${lista} RESTART IDENTITY CASCADE`);
}

async function criarEmpresa(letra: 'A' | 'B') {
	const sufixo = letra.toLowerCase();
	const senha = await bcrypt.hash(SENHA_TESTE, 10);
	const agora = new Date();

	const company = await prisma.company.create({
		data: { name: `Empresa ${letra} Fictícia`, status: 'active', plan: 'PRATA' },
	});

	const admin = await prisma.user_System.create({
		data: {
			nome: `Admin ${letra}`,
			email: `admin.${sufixo}@teste.local`,
			cargo: 'administrador',
			senha,
			ativo: true,
			data_criacao: agora,
			data_edicao: agora,
			permissoes: DEFAULT_PERMISSIONS_BY_CARGO.administrador as object,
			companyId: company.id,
		},
	});

	await prisma.user_System.create({
		data: {
			nome: `Vendedor ${letra}`,
			email: `vendedor.${sufixo}@teste.local`,
			cargo: 'vendedor',
			senha,
			ativo: true,
			data_criacao: agora,
			data_edicao: agora,
			permissoes: (DEFAULT_PERMISSIONS_BY_CARGO.vendedor ?? {}) as object,
			companyId: company.id,
		},
	});

	const produto = await prisma.produtoAgro.create({
		data: {
			companyId: company.id,
			nome: `Mandioquinha ${letra}`,
			categoria: 'raiz',
			fatorConversao: 20,
		},
	});

	const cliente = await prisma.cliente.create({
		data: {
			companyId: company.id,
			codigo: 1,
			nome: `Mercado Fictício ${letra}`,
			tipoPessoa: 'J',
			cnpj: '00000000000000',
			email: `compras.${sufixo}@teste.local`,
			municipio: 'Cidade Fictícia',
			uf: 'MG',
		},
	});

	// Estoque inicial: 500 kg já beneficiados (prontos para vender).
	await registrarMovimento(prisma, {
		companyId: company.id,
		produtoId: produto.id,
		camada: 'BENEFICIADO',
		tipo: 'ENTRADA_MANUAL',
		quantidade: 500,
		unidade: 'kg',
		origemTipo: 'ajuste',
		usuarioId: admin.id,
		observacao: 'estoque inicial do seed de teste',
	});

	// Uma venda já despachada de 100 kg.
	const venda = await prisma.venda.create({
		data: {
			companyId: company.id,
			clienteId: cliente.id,
			vendedorId: admin.id,
			status: 'DESPACHADA',
			valorEstimado: 800,
			itens: {
				create: {
					produtoId: produto.id,
					qtdKg: 100,
					quantidade: 100,
					precoUnitarioEstimado: 8,
					totalEstimado: 800,
				},
			},
		},
	});

	// Baixa de estoque da venda: exatamente um SAIDA_VENDA por venda despachada.
	await registrarMovimento(prisma, {
		companyId: company.id,
		produtoId: produto.id,
		camada: 'BENEFICIADO',
		tipo: 'SAIDA_VENDA',
		quantidade: -100,
		unidade: 'kg',
		origemTipo: 'venda',
		origemId: venda.id,
	});

	console.log(`✅ Empresa ${letra}: ${company.id}`);
	return { company, admin, produto, cliente, venda };
}

await limparBanco();
await criarEmpresa('A');
await criarEmpresa('B');
await prisma.$disconnect();
console.log(`Seed de teste pronto. Senha de todos os usuários: ${SENHA_TESTE}`);
