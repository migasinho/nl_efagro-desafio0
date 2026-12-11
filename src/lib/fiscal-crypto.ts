import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * Criptografia simétrica AES-256-GCM para dados sensíveis fiscais
 * (senha do certificado e o próprio .pfx armazenados no nosso lado).
 *
 * Saída em base64 contendo: iv(12) || authTag(16) || ciphertext.
 * A chave vem de FISCAL_ENCRYPTION_KEY (32 bytes), em hex (64 chars) ou
 * base64 (44 chars). Nunca registre a chave no banco.
 */
const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;

function getKey(): Buffer {
	const raw = process.env.FISCAL_ENCRYPTION_KEY;
	if (!raw) {
		throw new Error('FISCAL_ENCRYPTION_KEY não configurada');
	}
	const key = /^[0-9a-fA-F]{64}$/.test(raw)
		? Buffer.from(raw, 'hex')
		: Buffer.from(raw, 'base64');
	if (key.length !== 32) {
		throw new Error(
			'FISCAL_ENCRYPTION_KEY deve ter 32 bytes (hex de 64 chars ou base64 de 44)',
		);
	}
	return key;
}

export function encrypt(buffer: Buffer): string {
	const key = getKey();
	const iv = randomBytes(IV_LEN);
	const cipher = createCipheriv(ALGO, key, iv);
	const enc = Buffer.concat([cipher.update(buffer), cipher.final()]);
	const tag = cipher.getAuthTag();
	return Buffer.concat([iv, tag, enc]).toString('base64');
}

export function decryptToBuffer(packed: string): Buffer {
	const key = getKey();
	const data = Buffer.from(packed, 'base64');
	if (data.length < IV_LEN + TAG_LEN + 1) {
		throw new Error('Conteúdo criptografado inválido');
	}
	const iv = data.subarray(0, IV_LEN);
	const tag = data.subarray(IV_LEN, IV_LEN + TAG_LEN);
	const enc = data.subarray(IV_LEN + TAG_LEN);
	const decipher = createDecipheriv(ALGO, key, iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(enc), decipher.final()]);
}

export function encryptString(value: string): string {
	return encrypt(Buffer.from(value, 'utf8'));
}

export function decryptToString(packed: string): string {
	return decryptToBuffer(packed).toString('utf8');
}
