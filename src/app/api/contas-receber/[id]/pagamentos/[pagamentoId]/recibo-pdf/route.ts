import chromium from '@sparticuz/chromium-min';
import { type NextRequest, NextResponse } from 'next/server';
import puppeteer, { type LaunchOptions } from 'puppeteer-core';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const moeda = (valor: unknown) =>
	Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const data = (valor: Date) => valor.toLocaleDateString('pt-BR');
const esc = (valor: unknown) =>
	String(valor ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string; pagamentoId: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id, pagamentoId } = await params;
	const pagamento = await prisma.contaReceberPagamento.findFirst({
		where: { id: pagamentoId, contaReceberId: id, companyId: ctx.companyId },
		include: {
			contaReceber: {
				include: { fatura: { include: { cliente: { select: { nome: true, codigo: true } } } } },
			},
		},
	});
	if (!pagamento) return NextResponse.json({ error: 'Pagamento não encontrado' }, { status: 404 });

	const fatura = pagamento.contaReceber.fatura;
	const cliente = fatura.cliente;
	const empresa = process.env.NEXT_PUBLIC_COMPANY_SYSTEM ?? 'Fraga Legumes';
	const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><style>
		body{font-family:Arial,sans-serif;color:#1f2937;margin:0;padding:38px} .head{border-bottom:2px solid #15803d;padding-bottom:14px;margin-bottom:25px;display:flex;justify-content:space-between}.title{font-size:27px;font-weight:700;color:#166534}.muted{color:#6b7280;font-size:13px}.box{background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;padding:17px;margin:14px 0}.row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #e5e7eb}.row:last-child{border:0}.value{font-weight:700}.total{font-size:20px;color:#166534}.foot{margin-top:38px;color:#6b7280;font-size:12px;text-align:center}
	</style></head><body><div class="head"><div><div class="muted">${esc(empresa)}</div><div class="title">Recibo de pagamento</div></div><div class="muted">Recibo ${esc(pagamento.id.slice(0, 8).toUpperCase())}<br/>Emitido em ${data(new Date())}</div></div>
	<div class="box"><strong>Recebemos de</strong><p><b>Cliente ${cliente.codigo} — ${esc(cliente.nome)}</b></p><span class="muted">Referente à cobrança ${esc(fatura.id.slice(0, 8).toUpperCase())}${fatura.numeroNfe ? ` · NF-e ${esc(fatura.numeroNfe)}` : ''}</span></div>
	<div class="box"><div class="row"><span>Valor recebido em ${data(pagamento.dataPagamento)}</span><span class="value total">${moeda(pagamento.valor)}</span></div><div class="row"><span>Saldo após este pagamento</span><span class="value">${moeda(pagamento.saldoApos)}</span></div>${pagamento.metodo ? `<div class="row"><span>Forma de pagamento</span><span>${esc(pagamento.metodo)}</span></div>` : ''}${pagamento.observacoes ? `<div class="row"><span>Observações</span><span>${esc(pagamento.observacoes)}</span></div>` : ''}</div><div class="foot">Documento gerado pelo sistema para conferência do pagamento.</div></body></html>`;

	let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
	try {
		browser = await puppeteer.launch({
			args: chromium.args,
			defaultViewport: { width: 1240, height: 1754, deviceScaleFactor: 1 },
			executablePath: await chromium.executablePath('https://github.com/Sparticuz/chromium/releases/download/v123.0.0/chromium-v123.0.0-pack.tar'),
			headless: true,
			ignoreHTTPSErrors: true,
		} as LaunchOptions & { ignoreHTTPSErrors: boolean });
		const page = await browser.newPage();
		await page.setContent(html, { waitUntil: 'networkidle0' });
		const pdf = await page.pdf({ format: 'A4', printBackground: true });
		return new NextResponse(Buffer.from(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="Recibo_${cliente.codigo}_${pagamento.id.slice(0, 8)}.pdf"` } });
	} finally {
		if (browser) await browser.close();
	}
}
