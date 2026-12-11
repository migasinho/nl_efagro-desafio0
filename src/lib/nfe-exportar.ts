import { strToU8, zipSync } from 'fflate';
import { consultarNfe } from '@/lib/enotas-client';
import {
	atualizarNfeEmitidaDoEnotas,
	getDadosFiscaisEmpresa,
	getNfesPorPeriodo,
	type NfeEmitidaRow,
} from '@/lib/fiscal-db';
import { interpretarNfeEnotas } from '@/lib/nfe-validacao';

/** Limite por exportação: cabe em uma função serverless de 60s. */
export const MAX_NOTAS_POR_ZIP = 300;
const CONCORRENCIA = 6;

// Os arquivos só podem vir dos hosts do eNotas (evita SSRF por URL gravada).
const HOSTS_PERMITIDOS = new Set([
	'api.notagateway.com.br',
	'api.enotasgw.com.br',
]);

export class NenhumaNotaError extends Error {}
export class ExportacaoGrandeError extends Error {
	constructor(public total: number) {
		super(
			`O período tem ${total} notas; o limite por arquivo é ${MAX_NOTAS_POR_ZIP}. Escolha um período menor.`,
		);
	}
}

export interface ResultadoZip {
	zip: Uint8Array;
	total: number;
	semXml: string[];
	semPdf: string[];
}

async function baixar(url: string | null): Promise<Uint8Array | null> {
	if (!url) return null;
	try {
		const u = new URL(url);
		if (u.protocol !== 'https:' || !HOSTS_PERMITIDOS.has(u.hostname)) {
			return null;
		}
		const res = await fetch(u, { signal: AbortSignal.timeout(20000) });
		if (!res.ok) return null;
		return new Uint8Array(await res.arrayBuffer());
	} catch {
		return null;
	}
}

const csv = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function nomeArquivo(n: NfeEmitidaRow): string {
	return n.chave_acesso || `serie${n.serie}-nota${n.numero}`;
}

function linhaIndice(n: NfeEmitidaRow, xml: boolean, pdf: boolean): string {
	const data = new Date(n.data_emissao).toLocaleString('pt-BR', {
		timeZone: 'America/Sao_Paulo',
	});
	return [
		n.numero,
		n.serie,
		n.chave_referenciada
			? 'Devolução'
			: n.tipo_operacao === 'Entrada'
				? 'Entrada'
				: 'Saída',
		n.chave_acesso,
		data,
		n.nome_cliente,
		n.valor_total != null
			? Number(n.valor_total).toFixed(2).replace('.', ',')
			: '',
		n.status,
		n.protocolo,
		n.motivo_status,
		xml ? 'sim' : 'não',
		pdf ? 'sim' : 'não',
	]
		.map(csv)
		.join(';');
}

/** Roda `fn` sobre os itens com no máximo `limite` execuções simultâneas. */
async function emLotes<T, R>(
	itens: T[],
	limite: number,
	fn: (item: T) => Promise<R>,
): Promise<R[]> {
	const saida: R[] = new Array(itens.length);
	let proximo = 0;
	const trabalhadores = Array.from(
		{ length: Math.min(limite, itens.length) },
		async () => {
			while (proximo < itens.length) {
				const i = proximo++;
				saida[i] = await fn(itens[i]);
			}
		},
	);
	await Promise.all(trabalhadores);
	return saida;
}

/**
 * Monta o ZIP do período: XML/<chave>.xml, DANFE/<chave>.pdf e indice.csv.
 * Notas sem link de XML/PDF são reconsultadas no eNotas antes do download.
 */
export async function montarZipNfes(
	companyId: string,
	de: string,
	ate: string,
	statuses: string[],
	{ somenteXml = false }: { somenteXml?: boolean } = {},
): Promise<ResultadoZip> {
	const notas = await getNfesPorPeriodo(companyId, de, ate, statuses);
	if (notas.length === 0) throw new NenhumaNotaError();
	if (notas.length > MAX_NOTAS_POR_ZIP) {
		throw new ExportacaoGrandeError(notas.length);
	}
	const dados = await getDadosFiscaisEmpresa(companyId);
	const empresaId = dados?.id_enotas ?? null;

	const baixadas = await emLotes(notas, CONCORRENCIA, async (n) => {
		let { xml_url, pdf_url, chave_acesso } = n;
		if ((!xml_url || !pdf_url) && empresaId && n.id_enotas) {
			try {
				const r = interpretarNfeEnotas(
					(await consultarNfe(empresaId, n.id_enotas)) as Record<
						string,
						unknown
					>,
				);
				xml_url = xml_url ?? r.xmlUrl;
				pdf_url = pdf_url ?? r.pdfUrl;
				chave_acesso = chave_acesso ?? r.chaveAcesso;
				// Só completa links/chave; o status da nota não muda aqui.
				await atualizarNfeEmitidaDoEnotas(n.id, {
					status: n.status,
					numero: null,
					chave_acesso: r.chaveAcesso,
					xml_url: r.xmlUrl,
					pdf_url: r.pdfUrl,
					protocolo: r.protocolo,
					motivo_status: n.motivo_status,
				});
			} catch {
				// segue com o que houver
			}
		}
		const nota = { ...n, chave_acesso, xml_url, pdf_url };
		const [xml, pdf] = await Promise.all([
			baixar(xml_url),
			somenteXml ? Promise.resolve(null) : baixar(pdf_url),
		]);
		return { nota, xml, pdf };
	});

	const arquivos: Record<string, Uint8Array> = {};
	const linhas = [
		'Número;Série;Tipo;Chave de acesso;Emissão;Cliente;Valor;Status;Protocolo;Motivo;XML no ZIP;DANFE no ZIP',
	];
	const semXml: string[] = [];
	const semPdf: string[] = [];
	for (const { nota, xml, pdf } of baixadas) {
		const nome = nomeArquivo(nota);
		if (xml) arquivos[`XML/${nome}.xml`] = xml;
		else semXml.push(nome);
		if (pdf) arquivos[`DANFE/${nome}.pdf`] = pdf;
		else if (!somenteXml) semPdf.push(nome);
		linhas.push(linhaIndice(nota, !!xml, !!pdf));
	}
	// BOM UTF-8 + ';' para o Excel brasileiro abrir corretamente.
	arquivos['indice.csv'] = strToU8(`﻿${linhas.join('\r\n')}\r\n`);

	return {
		zip: zipSync(arquivos, { level: 6 }),
		total: notas.length,
		semXml,
		semPdf,
	};
}
