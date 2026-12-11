import type { Font } from 'opentype.js';
import sharp from 'sharp';

/**
 * O DANFE do eNotas, havendo logotipo, imprime SÓ a imagem no quadro
 * "Identificação do emitente": razão social, endereço e telefone somem. Para
 * a nota sair completa, a imagem enviada já leva a logo + os dados da empresa.
 * O texto vira contorno vetorial (opentype.js), sem depender de fonte do
 * sistema — na Vercel o librsvg não tem fonte nenhuma.
 */
export const LOGO_LARGURA = 680;
export const LOGO_ALTURA = 240;
const MARGEM = 10;
const LOGO_COLUNA = 210;

export interface DadosEmitenteLogo {
	razaoSocial: string;
	logradouro: string;
	numero: string;
	complemento?: string | null;
	bairro: string;
	municipio: string;
	uf: string;
	cep: string;
	telefone?: string | null;
}

type Linha = { texto: string; destaque: boolean };

function formatarCep(cep: string): string {
	const d = (cep ?? '').replace(/\D/g, '');
	return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : (cep ?? '').trim();
}

function formatarTelefone(tel?: string | null): string {
	const d = (tel ?? '').replace(/\D/g, '');
	if (d.length === 11)
		return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
	if (d.length === 10)
		return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
	return d;
}

/** Linhas do bloco de texto; `destaque` = razão social (fonte maior). */
export function linhasDoEmitente(e: DadosEmitenteLogo): Linha[] {
	const rua = [
		[e.logradouro, e.numero]
			.map((s) => (s ?? '').trim())
			.filter(Boolean)
			.join(', '),
		(e.complemento ?? '').trim(),
	]
		.filter(Boolean)
		.join(' - ');
	const cidade = [
		(e.bairro ?? '').trim(),
		[(e.municipio ?? '').trim(), (e.uf ?? '').trim()].filter(Boolean).join('/'),
	]
		.filter(Boolean)
		.join(' - ');
	const cep = formatarCep(e.cep);
	const fone = formatarTelefone(e.telefone);
	return [
		{ texto: (e.razaoSocial ?? '').trim(), destaque: true },
		{ texto: rua, destaque: false },
		{ texto: cep ? `${cidade} - CEP ${cep}` : cidade, destaque: false },
		{ texto: fone ? `Fone: ${fone}` : '', destaque: false },
	].filter((l) => l.texto.trim());
}

function larguraTexto(font: Font, texto: string, tamanho: number): number {
	const un = font.unitsPerEm || 1000;
	let w = 0;
	for (const ch of texto)
		w += (font.charToGlyph(ch).advanceWidth ?? 0) * (tamanho / un);
	return w;
}

/** Quebra em linhas que cabem em `max` px, no máximo `limite`; null se não der. */
function quebrar(
	font: Font,
	texto: string,
	tamanho: number,
	max: number,
	limite: number,
): string[] | null {
	const linhas: string[] = [];
	let atual = '';
	for (const p of texto.split(/\s+/).filter(Boolean)) {
		const tenta = atual ? `${atual} ${p}` : p;
		if (!atual || larguraTexto(font, tenta, tamanho) <= max) {
			atual = tenta;
		} else {
			linhas.push(atual);
			atual = p;
		}
	}
	if (atual) linhas.push(atual);
	if (linhas.length > limite) return null;
	if (linhas.some((l) => larguraTexto(font, l, tamanho) > max)) return null;
	return linhas;
}

function pathDoTexto(
	font: Font,
	texto: string,
	x: number,
	baseline: number,
	tamanho: number,
): string {
	const un = font.unitsPerEm || 1000;
	let d = '';
	let cx = x;
	for (const ch of texto) {
		const glyph = font.charToGlyph(ch);
		d += `${glyph.getPath(cx, baseline, tamanho).toPathData(2)} `;
		cx += (glyph.advanceWidth ?? 0) * (tamanho / un);
	}
	return d.trim();
}

interface Caixa {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * SVG (LOGO_LARGURA x LOGO_ALTURA) só com o texto do emitente, ajustado à
 * `caixa`: a maior escala em que tudo cabe (a razão social pode ocupar 2 linhas).
 */
export function svgTextoEmitente(
	font: Font,
	linhas: Linha[],
	caixa: Caixa,
): string {
	const entre = 0.3;
	for (let base = 26; base >= 10; base -= 1) {
		const blocos: Array<{ texto: string; tam: number }> = [];
		let cabe = true;
		for (const l of linhas) {
			const tam = l.destaque ? Math.round(base * 1.35) : base;
			const q = quebrar(font, l.texto, tam, caixa.w, l.destaque ? 2 : 1);
			if (!q) {
				cabe = false;
				break;
			}
			for (const t of q) blocos.push({ texto: t, tam });
		}
		if (!cabe || !blocos.length) continue;
		const altura =
			blocos.reduce((s, b) => s + b.tam * (1 + entre), 0) -
			blocos[blocos.length - 1].tam * entre;
		if (altura > caixa.h) continue;

		let y = caixa.y + (caixa.h - altura) / 2;
		let paths = '';
		for (const b of blocos) {
			paths += `<path d="${pathDoTexto(font, b.texto, caixa.x, y + b.tam * 0.8, b.tam)}"/>`;
			y += b.tam * (1 + entre);
		}
		return `<svg xmlns="http://www.w3.org/2000/svg" width="${LOGO_LARGURA}" height="${LOGO_ALTURA}" viewBox="0 0 ${LOGO_LARGURA} ${LOGO_ALTURA}"><g fill="#111111" stroke="#111111" stroke-width="0.7" stroke-linejoin="round">${paths}</g></svg>`;
	}
	throw new Error('Dados do emitente grandes demais para caber na logo.');
}

/**
 * Aparo das bordas vazias da logo (muitas vêm com folga branca ou
 * transparente) para ela usar bem o espaço. Imagem toda uniforme → fica como está.
 */
async function aparar(logoBruta: Buffer): Promise<Buffer> {
	const sobreBranco = await sharp(logoBruta)
		.flatten({ background: '#ffffff' })
		.png()
		.toBuffer();
	try {
		return await sharp(sobreBranco).trim({ threshold: 12 }).toBuffer();
	} catch {
		return sobreBranco;
	}
}

/**
 * PNG final, fundo branco. O layout se adapta ao formato da logo de cada
 * empresa: logo larga (proporção > 2) fica em cima e o texto embaixo;
 * quadrada ou alta fica à esquerda e o texto à direita.
 */
export async function comporLogoComEmitente(
	logoBruta: Buffer,
	font: Font,
	emitente: DadosEmitenteLogo,
): Promise<Buffer> {
	const logoLimpa = await aparar(logoBruta);
	const meta = await sharp(logoLimpa).metadata();
	const proporcao = (meta.width ?? 1) / (meta.height ?? 1);
	const larga = proporcao > 2;

	const areaLogo: Caixa = larga
		? { x: MARGEM, y: MARGEM, w: LOGO_LARGURA - 2 * MARGEM, h: 100 }
		: { x: MARGEM, y: MARGEM, w: LOGO_COLUNA, h: LOGO_ALTURA - 2 * MARGEM };
	const areaTexto: Caixa = larga
		? {
				x: MARGEM,
				y: MARGEM + 100 + 8,
				w: LOGO_LARGURA - 2 * MARGEM,
				h: LOGO_ALTURA - 2 * MARGEM - 108,
			}
		: {
				x: MARGEM + LOGO_COLUNA + 16,
				y: MARGEM,
				w: LOGO_LARGURA - (MARGEM + LOGO_COLUNA + 16) - MARGEM,
				h: LOGO_ALTURA - 2 * MARGEM,
			};

	const logo = await sharp(logoLimpa)
		.resize(areaLogo.w, areaLogo.h, {
			fit: 'contain',
			background: { r: 255, g: 255, b: 255, alpha: 1 },
		})
		.flatten({ background: '#ffffff' })
		.png()
		.toBuffer();
	const texto = Buffer.from(
		svgTextoEmitente(font, linhasDoEmitente(emitente), areaTexto),
	);
	return sharp({
		create: {
			width: LOGO_LARGURA,
			height: LOGO_ALTURA,
			channels: 3,
			background: '#ffffff',
		},
	})
		.composite([
			{ input: logo, left: areaLogo.x, top: areaLogo.y },
			{ input: texto, left: 0, top: 0 },
		])
		.png()
		.toBuffer();
}
