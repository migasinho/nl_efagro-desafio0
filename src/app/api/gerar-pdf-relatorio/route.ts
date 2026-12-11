// Caminho: src/app/api/gerar-pdf-relatorio/route.ts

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
		const { htmlContent, periodo, infoEmpresa } = await request.json();

		if (!htmlContent) {
			return NextResponse.json(
				{ error: 'Conteúdo HTML ausente.' },
				{ status: 400 },
			);
		}

		// --- CORREÇÃO DEFINITIVA ---
		// URL apontando DIRETAMENTE para a release oficial do Sparticuz/chromium.
		// Isso elimina qualquer problema com o seu repositório intermediário.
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

		const empresaNome =
			infoEmpresa?.nome || `${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}`;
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
        <title>Relatório Financeiro - ${empresaNome}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          @page {
            margin: 2cm 1.5cm;
          }
          body { 
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #1f2937;
            line-height: 1.6;
          }
          .report-header { 
			display: flex;
			align-items: flex-start;
			gap: 16px;
            padding-bottom: 16px; 
            margin-bottom: 24px; 
            border-bottom: 2px solid #3b82f6;
          }
		  .company-logo { width: 56px; height: 56px; object-fit: contain; flex: 0 0 auto; }
          .report-title { 
            font-size: 28px; 
            font-weight: 700; 
            color: #1e40af;
            margin-bottom: 8px;
          }
          .report-period { 
            font-size: 14px; 
            color: #6b7280;
            margin-top: 4px;
          }
          .report-section {
            margin-bottom: 24px;
            page-break-inside: avoid;
          }
          .report-section h3 {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid #e5e7eb;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
            font-size: 12px;
          }
          table th {
            background-color: #f3f4f6;
            font-weight: 600;
            text-align: left;
            padding: 8px;
            border: 1px solid #d1d5db;
          }
          table td {
            padding: 8px;
            border: 1px solid #d1d5db;
          }
          .text-green-600 { color: #16a34a; }
          .text-red-600 { color: #dc2626; }
          .text-gray-600 { color: #4b5563; }
          .text-gray-700 { color: #374151; }
          .bg-gray-50 { background-color: #f9fafb; }
          .rounded-lg { border-radius: 8px; }
          .p-4 { padding: 16px; }
          .mb-2 { margin-bottom: 8px; }
          .mb-3 { margin-bottom: 12px; }
          .mb-4 { margin-bottom: 16px; }
          .mb-6 { margin-bottom: 24px; }
          .mt-4 { margin-top: 16px; }
          .pt-4 { padding-top: 16px; }
          .pb-4 { padding-bottom: 16px; }
          .border-t { border-top: 1px solid #e5e7eb; }
          .border-b-2 { border-bottom: 2px solid #e5e7eb; }
          .space-y-6 > * + * { margin-top: 24px; }
          .grid { display: grid; }
          .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .gap-4 { gap: 16px; }
          .text-center { text-align: center; }
          .text-left { text-align: left; }
          .text-right { text-align: right; }
          .text-sm { font-size: 14px; }
          .text-lg { font-size: 18px; }
          .text-2xl { font-size: 24px; }
          .font-semibold { font-weight: 600; }
          .font-bold { font-weight: 700; }
          .whitespace-pre-wrap { white-space: pre-wrap; }
        </style>
      </head>
      <body>
        <div class="p-8">
          <div class="report-header">
			<img class="company-logo" src="${logoUrl}" alt="Logo da empresa" />
			<div>
			  <h1 class="report-title">Relatório Financeiro</h1>
			  <p class="report-period">
				<strong>Período de Análise:</strong> ${periodo || 'N/A'}<br>
				<strong>Data de Geração:</strong> ${dataGeracao}
			  </p>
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
			margin: { top: '2cm', right: '1.5cm', bottom: '2cm', left: '1.5cm' },
			displayHeaderFooter: true,
			footerTemplate: `<div style="font-size: 9px; width: 100%; text-align: center; padding: 0 1.5cm;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
			headerTemplate: `<div style="font-size: 9px; width: 100%; text-align: left; padding: 0 1.5cm;">Relatório ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}	 - Gerado em: <span class="date"></span></div>`,
		});

		const headers = new Headers();
		headers.set('Content-Type', 'application/pdf');
		headers.set(
			'Content-Disposition',
			`attachment; filename="Relatorio_${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}_${new Date().toISOString().split('T')[0]}.pdf"`,
		);

		return new NextResponse(Buffer.from(pdfBuffer), { headers, status: 200 });
	} catch (error) {
		console.error('[API GERAR PDF RELATORIO] Erro:', error);
		let errorMessage = 'Falha ao gerar o PDF.';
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
