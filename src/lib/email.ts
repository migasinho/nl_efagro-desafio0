import nodemailer from 'nodemailer';

interface EmailConfig {
	host?: string;
	port?: number;
	secure?: boolean;
	user?: string;
	pass?: string;
}

// Configuração do transporter (pode ser configurado via variáveis de ambiente)
function createTransporter() {
	const config: EmailConfig = {
		host: process.env.SMTP_HOST || 'smtp.gmail.com',
		port: parseInt(process.env.SMTP_PORT || '587', 10),
		secure: process.env.SMTP_SECURE === 'true',
		user: process.env.SMTP_USER,
		pass: process.env.SMTP_PASS,
	};

	if (!config.user || !config.pass) {
		console.warn(
			'⚠️ Configurações SMTP não encontradas. Emails não serão enviados.',
		);
		return null;
	}

	return nodemailer.createTransport({
		host: config.host,
		port: config.port,
		secure: config.secure,
		auth: {
			user: config.user,
			pass: config.pass,
		},
	});
}

interface PagamentoAgendadoEmail {
	descricao: string;
	favorecido: string;
	valor: number;
	dataVencimento: Date;
	metodo: string | null;
}

export async function enviarEmailNotificacaoPagamento(
	emailDestinatario: string,
	nomeDestinatario: string,
	pagamento: PagamentoAgendadoEmail,
) {
	const transporter = createTransporter();

	if (!transporter) {
		console.error('Transporter de email não configurado');
		return { success: false, error: 'Email não configurado' };
	}

	const dataFormatada = new Date(pagamento.dataVencimento).toLocaleDateString(
		'pt-BR',
		{
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
		},
	);

	const valorFormatado = new Intl.NumberFormat('pt-BR', {
		style: 'currency',
		currency: 'BRL',
	}).format(Number(pagamento.valor));

	const htmlContent = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Notificação de Pagamento Agendado</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px;">💰 Notificação de Pagamento Agendado</h1>
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 30px;">
                  <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                    Olá <strong>${nomeDestinatario}</strong>,
                  </p>
                  
                  <p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                    Você tem um pagamento agendado que <strong style="color: #dc2626;">vence hoje</strong>:
                  </p>
                  
                  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <tr>
                      <td style="padding: 10px 0;">
                        <strong style="color: #4b5563;">Descrição:</strong>
                        <span style="color: #1f2937; margin-left: 10px;">${pagamento.descricao}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0;">
                        <strong style="color: #4b5563;">Favorecido:</strong>
                        <span style="color: #1f2937; margin-left: 10px;">${pagamento.favorecido}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0;">
                        <strong style="color: #4b5563;">Valor:</strong>
                        <span style="color: #dc2626; font-size: 18px; font-weight: bold; margin-left: 10px;">${valorFormatado}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0;">
                        <strong style="color: #4b5563;">Data de Vencimento:</strong>
                        <span style="color: #1f2937; margin-left: 10px; font-weight: bold;">${dataFormatada}</span>
                      </td>
                    </tr>
                    ${
											pagamento.metodo
												? `
                    <tr>
                      <td style="padding: 10px 0;">
                        <strong style="color: #4b5563;">Método de Pagamento:</strong>
                        <span style="color: #1f2937; margin-left: 10px;">${pagamento.metodo}</span>
                      </td>
                    </tr>
                    `
												: ''
										}
                  </table>
                  
                  <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                    <p style="color: #92400e; margin: 0; font-size: 14px;">
                      ⚠️ <strong>Atenção:</strong> Este pagamento vence hoje. Certifique-se de realizar o pagamento para evitar atrasos.
                    </p>
                  </div>
                  
                  <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                    Acesse o sistema para mais detalhes ou para atualizar o status deste pagamento.
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="color: #6b7280; font-size: 12px; margin: 0;">
                    Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.<br>
                    Por favor, não responda este email.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

	const textoPlano = `
Notificação de Pagamento Agendado

Olá ${nomeDestinatario},

Você tem um pagamento agendado que vence hoje:

Descrição: ${pagamento.descricao}
Favorecido: ${pagamento.favorecido}
Valor: ${valorFormatado}
Data de Vencimento: ${dataFormatada}
${pagamento.metodo ? `Método de Pagamento: ${pagamento.metodo}` : ''}

⚠️ ATENÇÃO: Este pagamento vence hoje. Certifique-se de realizar o pagamento para evitar atrasos.

Acesse o sistema para mais detalhes.

---
Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.
Por favor, não responda este email.
  `;

	try {
		const info = await transporter.sendMail({
			from: `"${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}" <${process.env.SMTP_USER}>`,
			to: emailDestinatario,
			subject: `⚠️ Pagamento Agendado Vencendo Hoje - ${pagamento.descricao}`,
			text: textoPlano,
			html: htmlContent,
		});

		console.log(`✅ Email enviado para ${emailDestinatario}:`, info.messageId);
		return { success: true, messageId: info.messageId };
	} catch (error) {
		console.error('❌ Erro ao enviar email:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Erro desconhecido',
		};
	}
}

// --- Helpers para emails de pedido ---

interface ItemPedidoEmail {
	product?: { name?: string };
	color?: string;
	quantity?: number;
	unitPrice?: number;
	totalPrice?: number;
}

function formatarMoedaBRL(valor: number): string {
	return new Intl.NumberFormat('pt-BR', {
		style: 'currency',
		currency: 'BRL',
	}).format(valor);
}

function gerarTabelaItens(itens: ItemPedidoEmail[]): string {
	if (!itens || itens.length === 0) return '';
	return itens
		.map(
			(item) => `
		<tr>
			<td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">
				${item.product?.name || 'Produto'}${item.color ? ` - ${item.color}` : ''}
			</td>
			<td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: center;">
				${item.quantity || 1}
			</td>
			<td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;">
				${formatarMoedaBRL(item.unitPrice || 0)}
			</td>
			<td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: bold;">
				${formatarMoedaBRL(item.totalPrice || 0)}
			</td>
		</tr>`,
		)
		.join('');
}

function gerarTabelaItensTexto(itens: ItemPedidoEmail[]): string {
	if (!itens || itens.length === 0) return '';
	return itens
		.map(
			(item) =>
				`- ${item.product?.name || 'Produto'}${item.color ? ` (${item.color})` : ''} x${item.quantity || 1} — ${formatarMoedaBRL(item.totalPrice || 0)}`,
		)
		.join('\n');
}

/**
 * Email enviado ao cliente quando o pedido é criado (antes do pagamento).
 */
export async function enviarEmailPedidoCriado(
	emailDestinatario: string,
	nomeCliente: string,
	pedido: { id: string; total: number; item: ItemPedidoEmail[] },
) {
	const transporter = createTransporter();
	if (!transporter) {
		console.error('Transporter de email não configurado');
		return { success: false, error: 'Email não configurado' };
	}

	const totalFormatado = formatarMoedaBRL(Number(pedido.total));
	const itensHtml = gerarTabelaItens(pedido.item);
	const itensTexto = gerarTabelaItensTexto(pedido.item);

	const htmlContent = `
	<!DOCTYPE html>
	<html lang="pt-BR">
	<head>
		<meta charset="UTF-8">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">
		<title>Pedido Recebido</title>
	</head>
	<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
		<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
			<tr>
				<td align="center">
					<table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
						<tr>
							<td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
								<h1 style="color: #ffffff; margin: 0; font-size: 24px;">📦 Pedido Recebido</h1>
							</td>
						</tr>
						<tr>
							<td style="padding: 30px;">
								<p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
									Olá <strong>${nomeCliente}</strong>,
								</p>
								<p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
									Recebemos seu pedido e ele está aguardando o pagamento. Confira os detalhes abaixo:
								</p>

								<table width="100%" cellpadding="0" cellspacing="0" style="margin: 20px 0; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
									<thead>
										<tr style="background-color: #f9fafb;">
											<th style="padding: 10px; text-align: left; color: #4b5563; font-size: 14px;">Produto</th>
											<th style="padding: 10px; text-align: center; color: #4b5563; font-size: 14px;">Qtd</th>
											<th style="padding: 10px; text-align: right; color: #4b5563; font-size: 14px;">Unitário</th>
											<th style="padding: 10px; text-align: right; color: #4b5563; font-size: 14px;">Subtotal</th>
										</tr>
									</thead>
									<tbody>${itensHtml}</tbody>
								</table>

								<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f0f4ff; border-radius: 8px; padding: 15px; margin: 20px 0;">
									<tr>
										<td style="padding: 10px;">
											<strong style="color: #1e293b; font-size: 18px;">Total:</strong>
											<span style="color: #4338ca; font-size: 22px; font-weight: bold; float: right;">${totalFormatado}</span>
										</td>
									</tr>
								</table>

								<div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
									<p style="color: #1e40af; margin: 0; font-size: 14px;">
										Você será redirecionado para o pagamento seguro via Stripe. Após a confirmação, você receberá um email de confirmação.
									</p>
								</div>

								<p style="color: #6b7280; font-size: 13px; margin: 20px 0 0 0;">
									ID do pedido: <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px;">${pedido.id}</code>
								</p>
							</td>
						</tr>
						<tr>
							<td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
								<p style="color: #6b7280; font-size: 12px; margin: 0;">
									Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.<br>
									Por favor, não responda este email.
								</p>
							</td>
						</tr>
					</table>
				</td>
			</tr>
		</table>
	</body>
	</html>`;

	const textoPlano = `Pedido Recebido

Olá ${nomeCliente},

Recebemos seu pedido e ele está aguardando o pagamento.

Itens:
${itensTexto}

Total: ${totalFormatado}

ID do pedido: ${pedido.id}

---
Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.
Por favor, não responda este email.`;

	try {
		const info = await transporter.sendMail({
			from: `"${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}" <${process.env.SMTP_USER}>`,
			to: emailDestinatario,
			subject: `📦 Pedido Recebido - ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}`,
			text: textoPlano,
			html: htmlContent,
		});
		console.log(
			`✅ Email pedido criado enviado para ${emailDestinatario}:`,
			info.messageId,
		);
		return { success: true, messageId: info.messageId };
	} catch (error) {
		console.error('❌ Erro ao enviar email de pedido criado:', error);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Erro desconhecido',
		};
	}
}

/**
 * Email enviado ao cliente quando o pagamento é confirmado via webhook Stripe.
 */
export async function enviarEmailConfirmacaoPagamento(
	emailDestinatario: string,
	nomeCliente: string,
	pedido: {
		id: string;
		total: number;
		item: ItemPedidoEmail[];
		data_pedido?: string | Date;
	},
) {
	const transporter = createTransporter();
	if (!transporter) {
		console.error('Transporter de email não configurado');
		return { success: false, error: 'Email não configurado' };
	}

	const totalFormatado = formatarMoedaBRL(Number(pedido.total));
	const itensHtml = gerarTabelaItens(pedido.item);
	const itensTexto = gerarTabelaItensTexto(pedido.item);
	const dataFormatada = pedido.data_pedido
		? new Date(pedido.data_pedido).toLocaleDateString('pt-BR', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
			})
		: 'N/A';

	const htmlContent = `
	<!DOCTYPE html>
	<html lang="pt-BR">
	<head>
		<meta charset="UTF-8">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">
		<title>Pagamento Confirmado</title>
	</head>
	<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
		<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
			<tr>
				<td align="center">
					<table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
						<tr>
							<td style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 30px; text-align: center;">
								<h1 style="color: #ffffff; margin: 0; font-size: 24px;">✅ Pagamento Confirmado</h1>
							</td>
						</tr>
						<tr>
							<td style="padding: 30px;">
								<p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
									Olá <strong>${nomeCliente}</strong>,
								</p>
								<p style="color: #333333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
									Seu pagamento foi <strong style="color: #16a34a;">confirmado com sucesso</strong>! Seu pedido está sendo processado.
								</p>

								<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border-radius: 8px; padding: 15px; margin: 20px 0;">
									<tr>
										<td style="padding: 8px 0;">
											<strong style="color: #4b5563;">Data do Pedido:</strong>
											<span style="color: #1f2937; margin-left: 10px;">${dataFormatada}</span>
										</td>
									</tr>
									<tr>
										<td style="padding: 8px 0;">
											<strong style="color: #4b5563;">Status:</strong>
											<span style="color: #16a34a; margin-left: 10px; font-weight: bold;">Pago</span>
										</td>
									</tr>
								</table>

								<table width="100%" cellpadding="0" cellspacing="0" style="margin: 20px 0; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
									<thead>
										<tr style="background-color: #f9fafb;">
											<th style="padding: 10px; text-align: left; color: #4b5563; font-size: 14px;">Produto</th>
											<th style="padding: 10px; text-align: center; color: #4b5563; font-size: 14px;">Qtd</th>
											<th style="padding: 10px; text-align: right; color: #4b5563; font-size: 14px;">Unitário</th>
											<th style="padding: 10px; text-align: right; color: #4b5563; font-size: 14px;">Subtotal</th>
										</tr>
									</thead>
									<tbody>${itensHtml}</tbody>
								</table>

								<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f0fdf4; border-radius: 8px; padding: 15px; margin: 20px 0;">
									<tr>
										<td style="padding: 10px;">
											<strong style="color: #1e293b; font-size: 18px;">Total Pago:</strong>
											<span style="color: #16a34a; font-size: 22px; font-weight: bold; float: right;">${totalFormatado}</span>
										</td>
									</tr>
								</table>

								<div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 15px; margin: 20px 0; border-radius: 4px;">
									<p style="color: #166534; margin: 0; font-size: 14px;">
										Seu pedido será preparado e você será notificado sobre atualizações.
									</p>
								</div>

								<p style="color: #6b7280; font-size: 13px; margin: 20px 0 0 0;">
									ID do pedido: <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px;">${pedido.id}</code>
								</p>
							</td>
						</tr>
						<tr>
							<td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
								<p style="color: #6b7280; font-size: 12px; margin: 0;">
									Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.<br>
									Por favor, não responda este email.
								</p>
							</td>
						</tr>
					</table>
				</td>
			</tr>
		</table>
	</body>
	</html>`;

	const textoPlano = `Pagamento Confirmado

Olá ${nomeCliente},

Seu pagamento foi confirmado com sucesso! Seu pedido está sendo processado.

Data do Pedido: ${dataFormatada}
Status: Pago

Itens:
${itensTexto}

Total Pago: ${totalFormatado}

ID do pedido: ${pedido.id}

---
Este é um email automático do sistema ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}.
Por favor, não responda este email.`;

	try {
		const info = await transporter.sendMail({
			from: `"${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}" <${process.env.SMTP_USER}>`,
			to: emailDestinatario,
			subject: `✅ Pagamento Confirmado - ${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}`,
			text: textoPlano,
			html: htmlContent,
		});
		console.log(
			`✅ Email confirmação pagamento enviado para ${emailDestinatario}:`,
			info.messageId,
		);
		return { success: true, messageId: info.messageId };
	} catch (error) {
		console.error(
			'❌ Erro ao enviar email de confirmação de pagamento:',
			error,
		);
		return {
			success: false,
			error: error instanceof Error ? error.message : 'Erro desconhecido',
		};
	}
}

export interface ResumoContadorEmail {
	para: string;
	empresa: string;
	/** YYYY-MM */
	periodo: string;
	totalNotas: number;
	/** Arquivos que o eNotas não entregou (XML + DANFE). */
	faltantes: number;
	somenteXml: boolean;
	semNotas: boolean;
	arquivoZip?: Buffer;
}

const MESES = [
	'janeiro',
	'fevereiro',
	'março',
	'abril',
	'maio',
	'junho',
	'julho',
	'agosto',
	'setembro',
	'outubro',
	'novembro',
	'dezembro',
];

/** Resumo mensal de NF-e para o contador, com o ZIP (XML + DANFE + índice). */
export async function enviarEmailContadorMensal(
	r: ResumoContadorEmail,
): Promise<{ success: boolean; error?: string }> {
	const transporter = createTransporter();
	if (!transporter) {
		return {
			success: false,
			error: 'E-mail não configurado (SMTP_USER/SMTP_PASS ausentes).',
		};
	}
	const [ano, mes] = r.periodo.split('-').map(Number);
	const rotulo = `${MESES[mes - 1]} de ${ano}`;
	const corpo = r.semNotas
		? `<p>Não houve NF-e emitida por <strong>${r.empresa}</strong> em ${rotulo}.</p>`
		: `<p>Segue o resumo das NF-e de <strong>${r.empresa}</strong> referentes a <strong>${rotulo}</strong>.</p>
		   <ul>
		     <li>${r.totalNotas} nota(s) no período (autorizadas e canceladas)</li>
		     <li>Anexo: ${r.somenteXml ? 'XMLs e' : 'XMLs, DANFEs e'} índice em CSV</li>
		   </ul>
		   ${r.somenteXml ? '<p>O arquivo ficou grande e foi enviado só com os XMLs; os DANFEs estão na área do contador.</p>' : ''}
		   ${r.faltantes > 0 ? `<p>Atenção: ${r.faltantes} arquivo(s) não foram entregues pelo emissor; veja a coluna "XML/DANFE no ZIP" do índice.</p>` : ''}`;
	try {
		await transporter.sendMail({
			from: `"${process.env.NEXT_PUBLIC_COMPANY_SYSTEM || r.empresa}" <${process.env.SMTP_USER}>`,
			to: r.para,
			subject: `NF-e ${r.empresa} — ${rotulo}`,
			html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">${corpo}<p style="color:#666;font-size:12px">Mensagem automática do sistema.</p></div>`,
			attachments:
				r.arquivoZip && !r.semNotas
					? [{ filename: `nfes-${r.periodo}.zip`, content: r.arquivoZip }]
					: [],
		});
		return { success: true };
	} catch (error) {
		return {
			success: false,
			error:
				error instanceof Error ? error.message : 'Falha ao enviar o e-mail',
		};
	}
}
