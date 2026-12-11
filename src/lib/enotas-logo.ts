import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { type Font, parse as parseFont } from 'opentype.js';
import { getDadosFiscaisEmpresa, insertNfeLog } from '@/lib/fiscal-db';
import {
	comporLogoComEmitente,
	type DadosEmitenteLogo,
	linhasDoEmitente,
} from '@/lib/nfe/logo-emitente';
import prisma from '@/lib/prisma';

const ENOTAS_BASE = 'https://api.enotasgw.com.br';

/** Sobe quando o desenho da logo composta muda: reenvia na próxima emissão. */
const LAYOUT_LOGO = 'v2';

/** A mesma logo da sidebar (arquivo fixo: o agro não persiste logo por empresa). */
const LOGO_ARQUIVO = path.join(
	process.cwd(),
	'public',
	'images',
	'fraga-legumes-icon.png',
);
const FONTE_ARQUIVO = path.join(
	process.cwd(),
	'src',
	'assets',
	'fonts',
	'Montserrat-Regular.ttf',
);

export type ResultadoLogo =
	| { status: 'enviada' }
	| { status: 'ja_enviada' }
	| { status: 'falhou'; motivo: string };

let fonteEmCache: Promise<Font> | null = null;

/** Fonte parseada uma vez; falha (arquivo fora do bundle?) não fica presa no cache. */
function carregarFonte(): Promise<Font> {
	if (!fonteEmCache) {
		fonteEmCache = (async () => {
			const buf = await fs.readFile(FONTE_ARQUIVO);
			return parseFont(
				buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
			);
		})();
		fonteEmCache.catch(() => {
			fonteEmCache = null;
		});
	}
	return fonteEmCache;
}

async function enviarLogoEnotas(
	empresaIdEnotas: string,
	png: Buffer,
): Promise<void> {
	const apiKey = process.env.ENOTASGW_API_KEY;
	if (!apiKey) throw new Error('ENOTASGW_API_KEY não configurada');
	const form = new FormData();
	form.append(
		'logotipo',
		new Blob([new Uint8Array(png)], { type: 'image/png' }),
		'logo.png',
	);
	const res = await fetch(
		`${ENOTAS_BASE}/v1/empresas/${empresaIdEnotas}/logo`,
		{
			method: 'POST',
			headers: { Authorization: `Basic ${apiKey}`, Accept: 'application/json' },
			body: form,
		},
	);
	if (!res.ok) {
		const corpo = (await res.text()).slice(0, 200);
		throw new Error(`eNotas recusou a logo (HTTP ${res.status}): ${corpo}`);
	}
}

/** Chave da última logo já enviada para esta empresa do eNotas (guardada no NfeLog). */
async function ultimaLogoEnviada(
	companyId: string,
	empresaIdEnotas: string,
): Promise<string | null> {
	const rows = (await prisma.$queryRawUnsafe(
		`SELECT "erro_mensagem" FROM "NfeLog"
		 WHERE "company_id" = $1 AND "acao" = 'logo_enviada' AND "erro_codigo" = $2
		 ORDER BY "created_at" DESC LIMIT 1`,
		companyId,
		empresaIdEnotas,
	)) as Array<{ erro_mensagem: string | null }>;
	return rows[0]?.erro_mensagem ?? null;
}

/**
 * Garante que o DANFE do eNotas sai com a logo da sidebar e, ao lado, razão
 * social, endereço e telefone do cadastro fiscal (o eNotas, havendo logotipo,
 * imprime só a imagem). Só reenvia quando a logo, os dados do emitente ou o
 * layout mudaram. Nunca lança: a emissão da nota não pode depender da logo.
 */
export async function sincronizarLogoDaEmpresa(
	companyId: string,
	empresaIdEnotas: string,
	opcoes: { forcar?: boolean } = {},
): Promise<ResultadoLogo> {
	try {
		const dados = await getDadosFiscaisEmpresa(companyId);
		if (!dados?.razao_social) {
			return { status: 'falhou', motivo: 'Dados fiscais da empresa ausentes.' };
		}
		const emitente: DadosEmitenteLogo = {
			razaoSocial: dados.razao_social,
			logradouro: dados.logradouro,
			numero: dados.numero,
			complemento: dados.complemento,
			bairro: dados.bairro,
			municipio: dados.municipio,
			uf: dados.uf,
			cep: dados.cep,
			telefone: dados.telefone,
		};
		const bruto = await fs.readFile(LOGO_ARQUIVO);
		const chave = `arquivo#${createHash('sha1')
			.update(LAYOUT_LOGO)
			.update(bruto)
			.update(JSON.stringify(linhasDoEmitente(emitente)))
			.digest('hex')
			.slice(0, 12)}`;
		if (
			!opcoes.forcar &&
			(await ultimaLogoEnviada(companyId, empresaIdEnotas)) === chave
		) {
			return { status: 'ja_enviada' };
		}
		const png = await comporLogoComEmitente(
			bruto,
			await carregarFonte(),
			emitente,
		);
		await enviarLogoEnotas(empresaIdEnotas, png);
		await insertNfeLog(companyId, {
			acao: 'logo_enviada',
			erro_codigo: empresaIdEnotas,
			erro_mensagem: chave,
		}).catch(() => undefined);
		return { status: 'enviada' };
	} catch (err) {
		const motivo =
			err instanceof Error ? err.message : 'Falha ao enviar a logo.';
		console.error('[NFe] Logo não enviada ao eNotas:', motivo);
		return { status: 'falhou', motivo };
	}
}
