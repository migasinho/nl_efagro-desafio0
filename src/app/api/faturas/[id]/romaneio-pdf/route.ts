// Caminho: src/app/api/faturas/[id]/romaneio-pdf/route.ts
// Gera o PDF do romaneio (para o cliente) em outra aba: inline, via puppeteer.

import chromium from '@sparticuz/chromium-min';
import { type NextRequest, NextResponse } from 'next/server';
import puppeteer, { type LaunchOptions } from 'puppeteer-core';
import { requireAgroContext } from '@/lib/agro-context';
import { getAppBaseUrl } from '@/lib/get-app-url';
import prisma from '@/lib/prisma';

// forceNodejsRuntime evita edge (puppeteer precisa de Node completo)
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fmtNumber = (v: unknown): string => {
	if (v === null || v === undefined || v === '') return '0';
	const n = typeof v === 'string' ? Number(v) : (v as number);
	if (Number.isNaN(n)) return String(v);
	return n.toLocaleString('pt-BR', {
		minimumFractionDigits: 0,
		maximumFractionDigits: 3,
	});
};

const fmtCurrency = (v: unknown): string => {
	if (v === null || v === undefined || v === '') return 'R$ 0,00';
	const n = typeof v === 'string' ? Number(v) : (v as number);
	if (Number.isNaN(n)) return 'R$ 0,00';
	return n.toLocaleString('pt-BR', {
		style: 'currency',
		currency: 'BRL',
	});
};

const fmtDate = (v: string | Date | null | undefined): string => {
	if (!v) return '—';
	const d = typeof v === 'string' ? new Date(v) : v;
	if (Number.isNaN(d.getTime())) return '—';
	return d.toLocaleDateString('pt-BR', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
	});
};

// Documento formatado conforme tipo de pessoa
const fmtDocumento = (cliente: {
	cnpj?: string | null;
	cpf?: string | null;
	tipoPessoa?: string | null;
}): string => {
	const doc =
		cliente.tipoPessoa === 'F' ? (cliente.cpf ?? '') : (cliente.cnpj ?? '');
	if (!doc) return '—';
	return doc;
};

const esc = (s: unknown): string => {
	if (s === null || s === undefined) return '';
	return String(s)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
};

const enderecoCliente = (c: {
	logradouro?: string | null;
	numero?: string | null;
	complemento?: string | null;
	bairro?: string | null;
	municipio?: string | null;
	uf?: string | null;
	cep?: string | null;
}): string => {
	const partes: string[] = [];
	if (c.logradouro) {
		partes.push(`${c.logradouro}${c.numero ? ', ' + c.numero : ''}`.trim());
	}
	if (c.complemento) partes.push(c.complemento);
	if (c.bairro) partes.push(c.bairro);
	const cidade = [c.municipio, c.uf].filter(Boolean).join(' - ');
	if (cidade) partes.push(cidade);
	if (c.cep) partes.push(`CEP ${c.cep}`);
	return partes.length ? partes.join(' • ') : '—';
};

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
		cliente: true,
		itens: {
			include: {
				produto: { select: { nome: true, unidadeVenda: true } },
				vendaItem: {
					include: {
						venda: { select: { dataSaida: true } },
						tipoBandeja: { select: { codigo: true, nome: true, pesoBandejaG: true } },
					},
				},
			},
		},
		contasReceber: {
			include: {
				liquidacoes: { orderBy: [{ data: 'asc' }, { createdAt: 'asc' }] },
				pagamentos: { orderBy: { dataPagamento: 'asc' } },
			},
		},
		},
	});

	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}

	const cliente = fatura.cliente;
	const itens = fatura.itens ?? [];
	const idCurto = fatura.id.slice(0, 8).toUpperCase();
	const empresaNome = process.env.NEXT_PUBLIC_COMPANY_SYSTEM ?? 'Fraga Legumes';
	const logoUrl = `${getAppBaseUrl(request)}/images/fraga-legumes-icon.png`;
	const periodo =
		fatura.periodoInicio || fatura.periodoFim
			? `${fmtDate(fatura.periodoInicio)} — ${fmtDate(fatura.periodoFim)}`
			: '—';

	// Quantidade e preço na unidade do cliente (ex.: 880 BDJ × R$ 1,50), igual à
	// NF-e. Itens antigos sem unidade gravada caem na venda de origem / kg.
	const linhaDoItem = (i: (typeof itens)[number]) => {
		const unidade = i.unidade ?? i.vendaItem?.unidade ?? 'kg';
		const emUnidade = unidade !== 'kg';
		const qtd = emUnidade
			? Number(i.quantidade ?? i.vendaItem?.quantidade ?? 0) || 0
			: Number(i.qtdKg) || 0;
		const total = Number(i.total) || 0;
		const preco = emUnidade
			? Number(i.precoUnidade) || (qtd > 0 ? total / qtd : 0)
			: Number(i.precoUnitario) || 0;
		const peso = emUnidade
			? Number(i.pesoBandejaG ?? i.vendaItem?.pesoBandejaG ?? 0) || null
			: null;
		return {
			unidade: unidade === 'BJ' ? 'BDJ' : unidade,
			qtd,
			preco,
			total,
			peso,
		};
	};

	const totalGeral = itens.reduce((acc, i) => acc + linhaDoItem(i).total, 0);

	const itensRows = itens
		.map((i) => {
			const { unidade, qtd, preco, total, peso } = linhaDoItem(i);
			const quantidade = `${fmtNumber(qtd)} ${unidade}${peso ? ` × ${fmtNumber(peso)}g` : ''} — ${i.produto?.nome ?? '—'}`;
			const dataEntrega = i.vendaItem?.venda?.dataSaida ?? fatura.dataEmissao ?? fatura.createdAt;
			return `
        <tr>
			<td>${fmtDate(dataEntrega)}</td>
		  <td>${esc(quantidade)}</td>
		  <td class="num">${fmtCurrency(preco)}</td>
		  <td class="num">${fmtCurrency(total)}</td>
        </tr>`;
		})
		.join('');

	const liquidacoes = fatura.contasReceber.flatMap((conta) => {
		if (conta.liquidacoes.length > 0) {
			return conta.liquidacoes.map((liquidacao) => ({
				data: liquidacao.data,
				valor: Number(liquidacao.valor),
				tipo: liquidacao.tipo,
				forma: liquidacao.formaPagamento,
			}));
		}
		return conta.pagamentos.map((pagamento) => ({
			data: pagamento.dataPagamento,
			valor: Number(pagamento.valor),
			tipo: 'PAGAMENTO',
			forma: pagamento.metodo,
		}));
	});
	const recebido = liquidacoes
		.filter((liquidacao) => liquidacao.tipo === 'PAGAMENTO')
		.reduce((total, liquidacao) => total + liquidacao.valor, 0);
	const abatido = liquidacoes
		.filter((liquidacao) => liquidacao.tipo === 'ABATIMENTO')
		.reduce((total, liquidacao) => total + liquidacao.valor, 0);
	const saldo = Math.max(0, totalGeral - recebido - abatido);
	const liquidacoesHtml = liquidacoes
		.map(
			(liquidacao) =>
				`<div class="liquidacao">${liquidacao.tipo === 'ABATIMENTO' ? 'Abatimento' : 'Pagou'} ${fmtCurrency(liquidacao.valor)} dia ${fmtDate(liquidacao.data)}${liquidacao.forma ? ` (${esc(liquidacao.forma)})` : ''}</div>`,
		)
		.join('');

	const html = `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="UTF-8">
    <title>Romaneio ${idCurto} - ${esc(empresaNome)}</title>
    <style>
      @page { margin: 1.5cm 1.5cm; }
      * { box-sizing: border-box; }
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        color: #1f2937;
        line-height: 1.5;
        margin: 0;
      }
      .doc-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 12px;
        margin-bottom: 18px;
        border-bottom: 2px solid #16a34a;
      }
	  .marca { display: flex; align-items: center; gap: 12px; }
	  .company-logo { width: 60px; height: 60px; object-fit: contain; }
      .empresa { font-size: 13px; color: #6b7280; font-weight: 600; }
      .doc-title { font-size: 26px; font-weight: 700; color: #166534; margin: 4px 0; }
      .doc-sub { font-size: 12px; color: #6b7280; }
      .doc-meta { text-align: right; font-size: 12px; color: #4b5563; }
      .doc-meta strong { color: #1f2937; }
      .bloco {
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 14px 16px;
        margin-bottom: 16px;
        background: #f9fafb;
      }
      .bloco h3 {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #16a34a;
        margin: 0 0 8px 0;
      }
      .linha { font-size: 13px; color: #374151; margin: 2px 0; }
      .linha strong { color: #111827; }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 6px;
        font-size: 12px;
      }
      table th {
        background: #166534;
        color: #fff;
        font-weight: 600;
        text-align: left;
        padding: 8px 10px;
        border: 1px solid #14532d;
      }
      table td {
        padding: 8px 10px;
        border: 1px solid #d1d5db;
      }
      td.num, th.num { text-align: right; }
      tr:nth-child(even) td { background: #f9fafb; }
      .totais {
        display: flex;
        justify-content: flex-end;
        margin-top: 14px;
      }
      .totais table { width: 320px; }
      .totais td { border: none; padding: 5px 10px; }
      .totais .lbl { text-align: left; color: #6b7280; }
      .totais .val { text-align: right; font-weight: 600; }
      .totais .geral { border-top: 2px solid #16a34a; }
      .totais .geral .lbl { font-weight: 700; color: #1f2937; font-size: 14px; }
      .totais .geral .val { font-size: 16px; color: #166534; }
      .obs { font-size: 12px; color: #4b5563; margin-top: 12px; }
	  .liquidacao { text-align: right; font-size: 13px; margin-top: 6px; }
      .assinatura { margin-top: 40px; font-size: 11px; color: #6b7280; text-align: center; }
      .assinatura .linha-firma { border-top: 1px solid #9ca3af; width: 60%; margin: 0 auto 4px; padding-top: 4px; }
    </style>
  </head>
  <body>
    <div class="doc-header">
      <div class="marca">
		<img class="company-logo" src="${logoUrl}" alt="Logo da empresa" />
		<div>
        <div class="empresa">${esc(empresaNome)}</div>
		<div class="doc-title">Romaneio</div>
        <div class="doc-sub">Nº ${idCurto}${
					fatura.numeroNfe ? ` • NF-e ${esc(fatura.numeroNfe)}` : ''
				}</div>
		</div>
      </div>
      <div class="doc-meta">
        <div><strong>Período:</strong> ${periodo}</div>
        ${
					fatura.dataEmissao
						? `<div><strong>Emissão:</strong> ${fmtDate(fatura.dataEmissao)}</div>`
						: ''
				}
        ${
					fatura.vencimento
						? `<div><strong>Vencimento:</strong> ${fmtDate(fatura.vencimento)}</div>`
						: ''
				}
      </div>
    </div>

    <div class="bloco">
      <h3>Cliente</h3>
	      <div class="linha"><strong>${esc(cliente?.codigo ? `Cliente ${cliente.codigo} — ${cliente.nome}` : cliente?.nome ?? '—')}</strong></div>
      <div class="linha">Documento: ${esc(fmtDocumento(cliente ?? {}))}${
				cliente?.inscricaoEstadual
					? ` • IE: ${esc(cliente.inscricaoEstadual)}`
					: ''
			}</div>
      <div class="linha">Endereço: ${esc(enderecoCliente(cliente ?? {}))}</div>
      ${
				cliente?.telefone
					? `<div class="linha">Telefone: ${esc(cliente.telefone)}</div>`
					: ''
			}
    </div>

    <div class="bloco" style="background: #fff;">
      <table>
        <thead>
          <tr>
			<th>Data</th>
			<th>Quantidade</th>
			<th class="num">Valor</th>
			<th class="num">Total</th>
          </tr>
        </thead>
        <tbody>
		  ${itensRows || '<tr><td colspan="4" style="text-align:center;color:#9ca3af;">Sem itens</td></tr>'}
        </tbody>
      </table>

      <div class="totais">
        <table>
		  ${liquidacoesHtml ? `<tr><td colspan="2">${liquidacoesHtml}</td></tr>` : ''}
		  ${abatido > 0 ? `<tr><td class="lbl">Abatimentos</td><td class="val">${fmtCurrency(abatido)}</td></tr>` : ''}
          <tr class="geral">
            <td class="lbl">Valor total</td>
            <td class="val">${fmtCurrency(totalGeral || Number(fatura.valorTotal))}</td>
          </tr>
		  ${recebido || abatido ? `<tr><td class="lbl">Saldo a receber</td><td class="val">${fmtCurrency(saldo)}</td></tr>` : ''}
        </table>
      </div>

      ${
				fatura.observacoes
					? `<div class="obs"><strong>Observações:</strong> ${esc(fatura.observacoes)}</div>`
					: ''
			}
    </div>

    <div class="assinatura">
      <div class="linha-firma"></div>
      Recebi(a) os produtos acima em conformidade
    </div>
  </body>
  </html>`;

	let browser = null;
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

		const pdfBuffer = await page.pdf({
			format: 'A4',
			printBackground: true,
			margin: { top: '1.2cm', right: '1.2cm', bottom: '1.2cm', left: '1.2cm' },
			displayHeaderFooter: true,
			headerTemplate: `<div style="font-size:8px;width:100%;text-align:left;padding:0 1.2cm;color:#9ca3af;">${esc(empresaNome)} • Romaneio ${idCurto}</div>`,
			footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;padding:0 1.2cm;color:#9ca3af;">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>`,
		});

		const headers = new Headers();
		headers.set('Content-Type', 'application/pdf');
		const nomeArquivo = `Romaneio_${(cliente?.nome ?? 'cliente')
			.replace(/[^\w\s-]/g, '')
			.trim()
			.replace(/\s+/g, '_')}_${idCurto}.pdf`;
		headers.set('Content-Disposition', `inline; filename="${nomeArquivo}"`);

		return new NextResponse(Buffer.from(pdfBuffer), { headers, status: 200 });
	} catch (error) {
		console.error('[API ROMANEIO PDF] Erro:', error);
		const errorMessage =
			error instanceof Error ? error.message : 'Falha ao gerar o PDF.';
		return NextResponse.json({ error: errorMessage }, { status: 500 });
	} finally {
		if (browser) {
			await browser.close();
		}
	}
}
