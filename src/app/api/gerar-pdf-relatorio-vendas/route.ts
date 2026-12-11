// Caminho: src/app/api/gerar-pdf-relatorio-vendas/route.ts

import chromium from '@sparticuz/chromium-min';
import { type NextRequest, NextResponse } from 'next/server';
import puppeteer, { type LaunchOptions } from 'puppeteer-core';
import { requireApiSession } from '@/lib/api-auth';
import { getAppBaseUrl } from '@/lib/get-app-url';

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	let browser = null;

	try {
		const {
			htmlContent,
			periodo,
			localVenda,
			status,
			vendedor,
			impressaoEtiqueta,
			busca,
			totalPedidos,
			estatisticas,
		} = await request.json();

		if (!htmlContent) {
			return NextResponse.json(
				{ error: 'Conteúdo HTML ausente.' },
				{ status: 400 },
			);
		}

		// URL apontando DIRETAMENTE para a release oficial do Sparticuz/chromium.
		const chromiumPackUrl =
			'https://github.com/Sparticuz/chromium/releases/download/v123.0.0/chromium-v123.0.0-pack.tar';

		console.log(
			'Tentando baixar o Chromium de (URL Oficial):',
			chromiumPackUrl,
		);

		const launchOptions: LaunchOptions & { ignoreHTTPSErrors?: boolean } = {
			args: chromium.args,
			defaultViewport: {
				width: 1920,
				height: 1080,
				deviceScaleFactor: 1,
			},
			executablePath: await chromium.executablePath(chromiumPackUrl),
			headless: true,
			ignoreHTTPSErrors: true,
		};

		browser = await puppeteer.launch(launchOptions);

		const page = await browser.newPage();

		const empresaNome = `${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}`;
		const logoUrl = `${getAppBaseUrl(request)}/images/fraga-legumes-icon.png`;
		const dataGeracao = new Date().toLocaleString('pt-BR', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});

		const fullHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Relatório de Pedidos - ${empresaNome}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          @page {
            margin: 1.5cm 1cm;
          }
          body { 
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #1f2937;
            line-height: 1.6;
            font-size: 10px;
          }
          .report-header { 
			display: flex;
			align-items: flex-start;
			gap: 14px;
            padding-bottom: 16px; 
            margin-bottom: 24px; 
            border-bottom: 2px solid #3b82f6;
          }
		  .company-logo { width: 52px; height: 52px; object-fit: contain; flex: 0 0 auto; }
          .report-title { 
            font-size: 24px; 
            font-weight: 700; 
            color: #1e40af;
            margin-bottom: 8px;
          }
          .report-info {
            font-size: 11px;
            color: #6b7280;
            margin-bottom: 4px;
          }
          .no-print {
            display: none !important;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
            font-size: 9px;
          }
          table th {
            background-color: #f3f4f6;
            font-weight: 600;
            text-align: left;
            padding: 6px 4px;
            border: 1px solid #d1d5db;
          }
          table td {
            padding: 6px 4px;
            border: 1px solid #d1d5db;
            vertical-align: top;
          }
          .badge {
            display: inline-flex;
            align-items: center;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 8px;
            font-weight: 500;
          }
          .badge svg {
            width: 10px;
            height: 10px;
          }
        </style>
      </head>
      <body>
        <div class="p-8">
          <div class="report-header">
			<img class="company-logo" src="${logoUrl}" alt="Logo da empresa" />
			<div>
			<h1 class="report-title">Relatório de Pedidos e Vendas</h1>
			<p class="report-info">
              <strong>Data de Geração:</strong> ${dataGeracao}
            </p>
            <p class="report-info">
              <strong>Período:</strong> ${periodo || 'Todo o período'}
            </p>
            <p class="report-info">
              <strong>Local de Venda:</strong> ${localVenda || 'Todos os locais'}
            </p>
            <p class="report-info">
              <strong>Status:</strong> ${status || 'Todos os status'}
            </p>
            <p class="report-info">
              <strong>Vendedor:</strong> ${vendedor || 'Todos os vendedores'}
            </p>
            <p class="report-info">
              <strong>Impressão de Etiqueta:</strong> ${impressaoEtiqueta || 'Todos'}
            </p>
            <p class="report-info">
              <strong>Busca:</strong> ${busca || 'Nenhuma'}
            </p>
            <p class="report-info">
              <strong>Total de Pedidos:</strong> ${totalPedidos || 0}
            </p>
			${
							estatisticas
								? `
              <div style="margin-top: 12px; padding: 12px; background-color: #f9fafb; border-radius: 8px;">
                <p style="font-size: 10px; font-weight: 600; margin-bottom: 6px;">Estatísticas:</p>
                <p style="font-size: 9px; margin: 2px 0;">Receita Total: R$ ${estatisticas.totalReceita?.toFixed(2) || '0,00'}</p>
                <p style="font-size: 9px; margin: 2px 0;">Pedidos Concluídos: ${estatisticas.pedidosConcluidos || 0}</p>
                <p style="font-size: 9px; margin: 2px 0;">Ticket Médio: R$ ${estatisticas.ticketMedio?.toFixed(2) || '0,00'}</p>
              </div>
            `
								: ''
						}
			</div>
          </div>
          ${htmlContent}
        </div>
      </body>
      </html>
    `;

		await page.setContent(fullHtml, { waitUntil: 'networkidle0' });

		const pdfBuffer = await page.pdf({
			format: 'A4',
			printBackground: true,
			margin: { top: '1.5cm', right: '1cm', bottom: '1.5cm', left: '1cm' },
			displayHeaderFooter: true,
			footerTemplate: `<div style="font-size: 8px; width: 100%; text-align: center; padding: 0 1cm;"><span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
			headerTemplate: `<div style="font-size: 8px; width: 100%; text-align: left; padding: 0 1cm;">Relatório de Pedidos - ${empresaNome}</div>`,
			scale: 0.8,
		});

		const headers = new Headers();
		headers.set('Content-Type', 'application/pdf');
		headers.set(
			'Content-Disposition',
			`attachment; filename="Relatorio_Pedidos_${new Date().toISOString().split('T')[0]}.pdf"`,
		);

		return new NextResponse(Buffer.from(pdfBuffer), { headers, status: 200 });
	} catch (error) {
		console.error('[API GERAR PDF RELATÓRIO VENDAS] Erro:', error);
		let errorMessage = 'Falha ao gerar o PDF do relatório de vendas.';
		if (error instanceof Error) {
			errorMessage = error.message;
		}
		return NextResponse.json({ error: errorMessage }, { status: 500 });
	} finally {
		if (browser) {
			await browser.close();
		}
	}
}
