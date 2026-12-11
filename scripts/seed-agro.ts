// Seed inicial do sistema agro: garante uma Company e um usuário admin.
// Uso:  npx tsx scripts/seed-agro.ts
// Envs opcionais: SEED_COMPANY (nome), SEED_EMAIL, SEED_SENHA, SEED_NOME.
import bcrypt from 'bcryptjs';
import prisma from '../src/lib/prisma';
import { DEFAULT_PERMISSIONS_BY_CARGO } from '../src/lib/default-permissions';

const COMPANY = process.env.SEED_COMPANY || 'Fraga Legumes';
const EMAIL = (process.env.SEED_EMAIL || 'admin@efagro.com').toLowerCase().trim();
const SENHA = process.env.SEED_SENHA || 'adminefagro2026';
const NOME = process.env.SEED_NOME || 'Administrador';

async function main() {
	// 1. Garante a empresa
	let company = await prisma.company.findFirst();
	if (!company) {
		company = await prisma.company.create({
			data: { name: COMPANY, status: 'active', plan: 'PRATA' },
		});
		console.log('✅ Company criada:', company.name, company.id);
	} else {
		console.log('• Company já existe:', company.name, company.id);
	}

	// 2. Garante o admin vinculado à empresa
	const existing = await prisma.user_System.findFirst({ where: { email: EMAIL } });
	if (existing) {
		if (!existing.companyId) {
			await prisma.user_System.update({
				where: { id: existing.id },
				data: { companyId: company.id },
			});
			console.log('• Admin já existia — vinculado à empresa.');
		} else {
			console.log('• Admin já existe e está vinculado.');
		}
		return;
	}

	const senha = await bcrypt.hash(SENHA, 10);
	const admin = await prisma.user_System.create({
		data: {
			nome: NOME,
			email: EMAIL,
			cargo: 'administrador',
			senha,
			ativo: true,
			data_criacao: new Date(),
			data_edicao: new Date(),
			permissoes: DEFAULT_PERMISSIONS_BY_CARGO.administrador as object,
			companyId: company.id,
		},
	});
	console.log('✅ Admin criado:', admin.email, '(senha:', SENHA + ')');
}

main()
	.catch((e) => {
		console.error('Erro no seed:', e);
		process.exit(1);
	})
	.finally(() => prisma.$disconnect());
