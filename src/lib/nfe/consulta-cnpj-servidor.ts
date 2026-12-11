/**
 * Consulta o CNPJ na BrasilAPI (Receita) e, sem resposta, na CNPJá pública.
 *
 * Defesa contra SSRF: hosts fixos, o CNPJ só entra na URL depois de validado
 * (14 dígitos com DV certo) e redirecionamento não é seguido.
 */

import 'server-only';
import {
	cnpjValido,
	type DadosCnpj,
	dadosDoCnpj,
	dadosDoCnpja,
} from '@/lib/nfe/consulta-cnpj';

const HOSTS_PERMITIDOS = new Set(['brasilapi.com.br', 'open.cnpja.com']);

class ErroConsulta extends Error {}

/** 404/400 vira null (não encontrado); o resto vira ErroConsulta. */
async function getJsonFixo(url: string): Promise<unknown | null> {
	const alvo = new URL(url);
	if (alvo.protocol !== 'https:' || !HOSTS_PERMITIDOS.has(alvo.hostname)) {
		throw new ErroConsulta('destino não permitido');
	}
	let resposta: Response;
	try {
		resposta = await fetch(alvo, {
			method: 'GET',
			// Sem User-Agent o Node manda o dele e a BrasilAPI responde 403.
			headers: {
				Accept: 'application/json',
				'User-Agent': 'nl-agro/1.0 (+https://nextlayer.dev)',
			},
			redirect: 'error',
			cache: 'no-store',
			signal: AbortSignal.timeout(8_000),
		});
	} catch (erro) {
		throw new ErroConsulta(
			erro instanceof Error && erro.name === 'TimeoutError'
				? 'tempo esgotado'
				: 'serviço fora do ar',
		);
	}
	if (resposta.status === 404 || resposta.status === 400) return null;
	if (resposta.status === 429)
		throw new ErroConsulta('limite de consultas atingido');
	if (!resposta.ok)
		throw new ErroConsulta(`serviço respondeu ${resposta.status}`);
	try {
		return await resposta.json();
	} catch {
		throw new ErroConsulta('resposta inválida');
	}
}

export type ResultadoCnpj =
	| { ok: true; dados: DadosCnpj }
	| { ok: false; status: number; error: string };

export async function consultarCnpj(
	cnpjBruto: unknown,
): Promise<ResultadoCnpj> {
	const cnpj = String(cnpjBruto ?? '').replace(/\D/g, '');
	if (!cnpjValido(cnpj)) {
		return {
			ok: false,
			status: 400,
			error: 'CNPJ inválido. Confira os 14 números.',
		};
	}
	const fontes = [
		async () => {
			const b = await getJsonFixo(
				`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`,
			);
			return b ? dadosDoCnpj(b, cnpj) : null;
		},
		async () => {
			const b = await getJsonFixo(`https://open.cnpja.com/office/${cnpj}`);
			return b ? dadosDoCnpja(b, cnpj) : null;
		},
	];
	let falha: string | null = null;
	for (const fonte of fontes) {
		try {
			const dados = await fonte();
			if (dados) return { ok: true, dados };
		} catch (erro) {
			falha = erro instanceof ErroConsulta ? erro.message : 'falha na consulta';
		}
	}
	if (falha) {
		return {
			ok: false,
			status: 502,
			error: `Não foi possível consultar o CNPJ agora (${falha}).`,
		};
	}
	return { ok: false, status: 404, error: 'CNPJ não encontrado na Receita.' };
}
