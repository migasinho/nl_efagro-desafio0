import path from 'node:path';
import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Carrega o .env.test aqui também, para os processos dos testes herdarem as variáveis.
// (A trava em tests/setup/global-setup.ts confere que o banco é local.)
config({ path: '.env.test', override: true, quiet: true });

export default defineConfig({
	resolve: {
		alias: {
			'@': path.resolve(__dirname, 'src'),
			'server-only': path.resolve(__dirname, 'tests/setup/vazio.ts'),
		},
	},
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
		exclude: ['tests/e2e/**', 'node_modules/**'],
		globalSetup: ['tests/setup/global-setup.ts'],
		// Testes de integração dividem o mesmo banco: rodar um arquivo por vez.
		fileParallelism: false,
	},
});
