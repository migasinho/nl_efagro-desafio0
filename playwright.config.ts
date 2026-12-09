import { defineConfig, devices } from '@playwright/test';

// Testes ponta a ponta (e2e): um navegador de verdade usando o sistema.
// O servidor sobe com o .env.test, ou seja, contra o banco LOCAL de teste.
const PORTA = 3100; // fora da 3000 para não colidir com o "npm run dev"

export default defineConfig({
	testDir: 'tests/e2e',
	timeout: 90_000,
	retries: 0,
	use: {
		baseURL: `http://localhost:${PORTA}`,
		trace: 'off',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: `npx dotenv -e .env.test -o -v PORT=${PORTA} -- npx tsx tests/e2e/servidor-teste.ts`,
		url: `http://localhost:${PORTA}/login`,
		timeout: 180_000, // o primeiro "next dev" compila tudo e demora
		reuseExistingServer: false,
	},
});
