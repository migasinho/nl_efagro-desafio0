import chromium from '@sparticuz/chromium-min';
import { type NextRequest, NextResponse } from 'next/server';
import puppeteer, { type LaunchOptions } from 'puppeteer-core';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';
import { TIMEZONE_RELATORIOS } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const esc = (value: unknown): string =>
	String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

const fmtDate = (value: Date) =>
	value.toLocaleDateString('pt-BR', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		timeZone: TIMEZONE_RELATORIOS,
	});

const fmtNumber = (value: unknown, digits = 0) =>
	Number(value ?? 0).toLocaleString('pt-BR', {
		minimumFractionDigits: digits,
		maximumFractionDigits: 3,
	});

const fmtCurrency = (value: unknown) =>
	Number(value ?? 0).toLocaleString('pt-BR', {
		style: 'currency',
		currency: 'BRL',
	});

const statusLabel: Record<string, string> = {
	RASCUNHO: 'A despachar',
	DESPACHADA: 'Despachado',
	FATURADA_PARCIAL: 'Faturado parcialmente',
	FATURADA: 'Faturado',
	CANCELADA: 'Cancelado',
};

const labelQuantidade = (item: {
	unidade: string;
	quantidade: unknown;
	qtdKg: unknown;
}) => {
	const quantidade = item.quantidade ?? item.qtdKg;
	const digits = item.unidade === 'kg' ? 1 : 0;
	return `${fmtNumber(quantidade, digits)} ${item.unidade}`;
};

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const venda = await prisma.venda.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			cliente: true,
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});
	if (!venda) {
		return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404 });
	}

	const empresaNome = process.env.NEXT_PUBLIC_COMPANY_SYSTEM ?? 'Fraga Legumes';
	const idCurto = venda.id.slice(0, 8).toUpperCase();
	const itensRows = venda.itens
		.map(
			(item) => `
        <tr>
          <td>${esc(item.produto.nome)}</td>
          <td class="num">${esc(labelQuantidade(item))}</td>
          <td class="num">${fmtNumber(item.qtdKg, 1)} kg</td>
          <td class="num">${fmtCurrency(item.precoUnitarioEstimado)}</td>
          <td class="num">${fmtCurrency(item.totalEstimado)}</td>
        </tr>`,
		)
		.join('');

	const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Pedido ${idCurto}</title><style>
  @page { margin: 1.5cm; }
  * { box-sizing: border-box; }
  body { color: #1f2937; font-family: Arial, sans-serif; font-size: 12px; line-height: 1.45; margin: 0; }
  header { border-bottom: 2px solid #15803d; display: flex; justify-content: space-between; margin-bottom: 18px; padding-bottom: 12px; }
  h1 { color: #166534; font-size: 25px; margin: 3px 0; }
  .company, .muted { color: #6b7280; } .meta { text-align: right; } .box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 16px; padding: 13px 15px; }
  h2 { color: #166534; font-size: 12px; letter-spacing: .04em; margin: 0 0 8px; text-transform: uppercase; }
  p { margin: 2px 0; } table { border-collapse: collapse; width: 100%; } th { background: #166534; border: 1px solid #14532d; color: white; text-align: left; } th, td { border: 1px solid #d1d5db; padding: 8px 9px; } tr:nth-child(even) td { background: #f9fafb; } .num { text-align: right; }
  .total { color: #166534; font-size: 16px; font-weight: bold; text-align: right; margin-top: 14px; }
  footer { color: #9ca3af; font-size: 10px; margin-top: 30px; text-align: center; }
</style></head><body>
  <header><div><div class="company">${esc(empresaNome)}</div><h1>Pedido</h1><div class="muted">Nº ${idCurto}</div></div><div class="meta"><p><strong>Data do pedido:</strong> ${fmtDate(venda.dataSaida)}</p><p><strong>Situação:</strong> ${esc(statusLabel[venda.status] ?? venda.status)}</p></div></header>
  <section class="box"><h2>Cliente</h2><p><strong>${esc(venda.cliente.nome)}</strong></p>${venda.cliente.telefone ? `<p>Telefone: ${esc(venda.cliente.telefone)}</p>` : ''}${venda.localVenda ? `<p>Local / destino: ${esc(venda.localVenda)}</p>` : ''}</section>
  <section><h2>Itens do pedido</h2><table><thead><tr><th>Produto</th><th class="num">Quantidade</th><th class="num">Equivale</th><th class="num">Preço unit.</th><th class="num">Total</th></tr></thead><tbody>${itensRows || '<tr><td colspan="5" class="muted">Sem itens</td></tr>'}</tbody></table><div class="total">Valor total estimado: ${fmtCurrency(venda.valorEstimado)}</div></section>
  ${venda.observacoes ? `<section class="box" style="margin-top:16px"><h2>Observações</h2><p>${esc(venda.observacoes).replace(/\n/g, '<br>')}</p></section>` : ''}
  <footer>${esc(empresaNome)} · Pedido ${idCurto}</footer>
</body></html>`;

	let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
	try {
		const chromiumPackUrl =
			'https://github.com/Sparticuz/chromium/releases/download/v123.0.0/chromium-v123.0.0-pack.tar';
		const launchOptions: LaunchOptions & { ignoreHTTPSErrors?: boolean } = {
			args: chromium.args,
			defaultViewport: { width: 1240, height: 1754, deviceScaleFactor: 1 },
			executablePath: await chromium.executablePath(chromiumPackUrl),
			headless: true,
			ignoreHTTPSErrors: true,
		};
		browser = await puppeteer.launch(launchOptions);
		const page = await browser.newPage();
		await page.setContent(html, { waitUntil: 'networkidle0' });
		const pdf = await page.pdf({ format: 'A4', printBackground: true });

		return new NextResponse(Buffer.from(pdf), {
			headers: {
				'Content-Type': 'application/pdf',
				'Content-Disposition': `inline; filename="Pedido_${idCurto}.pdf"`,
			},
		});
	} catch (error) {
		console.error('[API PEDIDO PDF] Erro:', error);
		return NextResponse.json({ error: 'Falha ao gerar o PDF do pedido.' }, { status: 500 });
	} finally {
		await browser?.close();
	}
}
