/**
 * Helpers de máscara para campos do Cliente (CNPJ, CPF, CEP, telefone).
 * Padrão reaproveitado de src/components/nfe-form-section.tsx:114, 124.
 *
 * Estratégia: recebem string com qualquer caractere, retornam a string
 * formatada (ou parcial, se não tiver dígitos suficientes). Não validam DV.
 */

export const onlyDigits = (s: string) => s.replace(/\D/g, '');

export function maskCnpj(value: string): string {
	const d = onlyDigits(value).slice(0, 14);
	if (d.length <= 2) return d;
	if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
	if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
	if (d.length <= 12)
		return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
	return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function maskCpf(value: string): string {
	const d = onlyDigits(value).slice(0, 11);
	if (d.length <= 3) return d;
	if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
	if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
	return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function maskCep(value: string): string {
	const d = onlyDigits(value).slice(0, 8);
	if (d.length <= 5) return d;
	return `${d.slice(0, 5)}-${d.slice(5)}`;
}

export function maskPhone(value: string): string {
	const d = onlyDigits(value).slice(0, 11);
	if (d.length === 0) return '';
	if (d.length <= 2) return `(${d}`;
	if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
	if (d.length <= 10)
		return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
	return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/**
 * Aplica a máscara certa baseado no tipo de pessoa (F → CPF, J → CNPJ).
 * Quando `tipoPessoa` é vazio/null, não força formatação — retorna digits.
 */
export function maskDocumento(value: string, tipoPessoa: 'F' | 'J' | null | undefined): string {
	if (tipoPessoa === 'F') return maskCpf(value);
	if (tipoPessoa === 'J') return maskCnpj(value);
	return onlyDigits(value);
}
