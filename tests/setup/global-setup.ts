// Roda UMA vez antes de toda a suíte do Vitest, antes de qualquer teste importar o prisma.
import { config } from 'dotenv';
import { assertBancoLocal } from './trava-banco-local';

export default function globalSetup() {
	// override: true → o .env.test vence qualquer DATABASE_URL que já esteja no ambiente.
	config({ path: '.env.test', override: true });
	assertBancoLocal(process.env.DATABASE_URL);
	assertBancoLocal(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
}
