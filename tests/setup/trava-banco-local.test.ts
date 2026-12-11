import { describe, expect, it } from 'vitest';
import { assertBancoLocal } from './trava-banco-local';

describe('assertBancoLocal (trava de segurança)', () => {
	it('aceita banco em localhost', () => {
		expect(() =>
			assertBancoLocal('postgresql://teste:x@localhost:54329/efagro_test'),
		).not.toThrow();
	});

	it('aceita banco em 127.0.0.1', () => {
		expect(() =>
			assertBancoLocal('postgresql://teste:x@127.0.0.1:54329/efagro_test'),
		).not.toThrow();
	});

	it('bloqueia banco do Supabase', () => {
		expect(() =>
			assertBancoLocal(
				'postgresql://postgres:x@db.abcdefgh.supabase.co:5432/postgres',
			),
		).toThrow();
	});

	it('bloqueia quando a variável não existe', () => {
		expect(() => assertBancoLocal(undefined)).toThrow();
	});

	it('não cai no truque de "localhost" escrito em outro lugar da URL', () => {
		expect(() =>
			assertBancoLocal(
				'postgresql://localhost:x@db.abcdefgh.supabase.co:5432/localhost',
			),
		).toThrow();
	});
});
