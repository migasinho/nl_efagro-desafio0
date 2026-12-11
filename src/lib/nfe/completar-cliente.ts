/**
 * Na emissão da NF-e: cliente pessoa jurídica com o endereço incompleto
 * (sem CEP, bairro, código IBGE…) é completado pelo CNPJ na Receita e o
 * cadastro fica salvo, para a próxima nota já sair sem consulta. Só preenche
 * o que está vazio; o que o usuário digitou não é trocado.
 */

import 'server-only';
import { camposDoClienteComCnpj, cnpjValido } from '@/lib/nfe/consulta-cnpj';
import { consultarCnpj } from '@/lib/nfe/consulta-cnpj-servidor';
import { type ClienteFiscal, validarClienteNfe } from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

/** Pendências que a Receita resolve (as de endereço e o nome). */
const RESOLVE_PELO_CNPJ =
	/^(nome|logradouro|bairro|município|UF|CEP|código IBGE)/;

export async function completarClientePeloCnpj<
	C extends ClienteFiscal & { id: string },
>(companyId: string, cliente: C): Promise<{ cliente: C; completou: string[] }> {
	const sem = { cliente, completou: [] as string[] };
	const cnpj = String(cliente.cnpj ?? '').replace(/\D/g, '');
	if (cliente.tipoPessoa === 'F' || !cnpjValido(cnpj)) return sem;
	if (!validarClienteNfe(cliente).some((p) => RESOLVE_PELO_CNPJ.test(p))) {
		return sem;
	}
	const r = await consultarCnpj(cnpj);
	if (!r.ok) return sem;
	const campos = camposDoClienteComCnpj(cliente, r.dados, {
		sobrescrever: false,
	});
	// O CNPJ já está lá; tipoPessoa só vai junto com o resto.
	delete campos.cnpj;
	const completou = Object.keys(campos).filter((c) => c !== 'tipoPessoa');
	if (completou.length === 0) return sem;
	await prisma.cliente.updateMany({
		where: { id: cliente.id, companyId },
		data: campos,
	});
	return { cliente: { ...cliente, ...campos }, completou };
}
