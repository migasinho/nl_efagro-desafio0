import { expect, test } from '@playwright/test';

// Usuário e senha do seed de teste (tests/seed/seed-teste.ts). Só existem no banco local.
const EMAIL = 'admin.a@teste.local';
const SENHA = 'senha-teste-123';

test('admin faz login e chega ao dashboard', async ({ page }) => {
	await page.goto('/login');

	await page.getByLabel('Email').fill(EMAIL);
	await page.getByLabel('Senha').fill(SENHA);
	await page.getByRole('button', { name: 'Entrar' }).click();

	await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
});

test('senha errada não entra', async ({ page }) => {
	await page.goto('/login');

	await page.getByLabel('Email').fill(EMAIL);
	await page.getByLabel('Senha').fill('senha-errada');
	await page.getByRole('button', { name: 'Entrar' }).click();

	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});
