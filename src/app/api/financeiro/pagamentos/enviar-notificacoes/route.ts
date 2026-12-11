import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import { enviarEmailNotificacaoPagamento } from '@/lib/email';
import prisma from '@/lib/prisma';

/**
 * Endpoint para verificar pagamentos agendados que vencem hoje
 * e enviar notificações por email para admins habilitados
 *
 * Este endpoint pode ser chamado via cron job diariamente
 */
export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		// Verificar se há uma chave secreta para proteger o endpoint (opcional)
		const authHeader = request.headers.get('authorization');
		const secretKey = process.env.CRON_SECRET_KEY;

		if (secretKey && authHeader !== `Bearer ${secretKey}`) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Data de hoje (início e fim do dia)
		const hoje = new Date();
		hoje.setHours(0, 0, 0, 0);
		const fimDoDia = new Date(hoje);
		fimDoDia.setHours(23, 59, 59, 999);

		// Buscar pagamentos agendados que vencem hoje e ainda não foram pagos
		const pagamentosHoje = await prisma.pagamentoAgendado.findMany({
			where: {
				status: 'agendado',
				dataVencimento: {
					gte: hoje,
					lte: fimDoDia,
				},
			},
		});

		if (pagamentosHoje.length === 0) {
			return NextResponse.json({
				message: 'Nenhum pagamento agendado vencendo hoje',
				enviados: 0,
			});
		}

		// Buscar admins que têm email de notificações habilitado
		const adminsHabilitados = await prisma.user_System.findMany({
			where: {
				cargo: 'admin',
				ativo: true,
				email_notificacoes_pagamentos: true,
				email_pessoal: {
					not: null,
				},
			},
		});

		if (adminsHabilitados.length === 0) {
			return NextResponse.json({
				message: 'Nenhum admin com notificações de email habilitadas',
				pagamentos: pagamentosHoje.length,
				enviados: 0,
			});
		}

		// Enviar emails para cada admin habilitado
		const resultados = [];
		let sucessos = 0;
		let erros = 0;

		for (const admin of adminsHabilitados) {
			const emailDestinatario = admin.email_pessoal || admin.email;

			if (!emailDestinatario) {
				console.warn(`Admin ${admin.nome} não tem email configurado`);
				continue;
			}

			for (const pagamento of pagamentosHoje) {
				try {
					const resultado = await enviarEmailNotificacaoPagamento(
						emailDestinatario,
						admin.nome,
						{
							descricao: pagamento.descricao,
							favorecido: pagamento.favorecido,
							valor: Number(pagamento.valor),
							dataVencimento: pagamento.dataVencimento,
							metodo: pagamento.metodo,
						},
					);

					if (resultado.success) {
						sucessos++;
						resultados.push({
							admin: admin.nome,
							email: emailDestinatario,
							pagamento: pagamento.descricao,
							status: 'enviado',
						});
					} else {
						erros++;
						resultados.push({
							admin: admin.nome,
							email: emailDestinatario,
							pagamento: pagamento.descricao,
							status: 'erro',
							error: resultado.error,
						});
					}

					// Pequeno delay entre envios para não sobrecarregar o servidor de email
					await new Promise((resolve) => setTimeout(resolve, 500));
				} catch (error) {
					erros++;
					console.error(
						`Erro ao enviar email para ${admin.nome} sobre pagamento ${pagamento.descricao}:`,
						error,
					);
					resultados.push({
						admin: admin.nome,
						email: emailDestinatario,
						pagamento: pagamento.descricao,
						status: 'erro',
						error: error instanceof Error ? error.message : 'Erro desconhecido',
					});
				}
			}
		}

		return NextResponse.json({
			message: 'Processamento de notificações concluído',
			pagamentos: pagamentosHoje.length,
			admins: adminsHabilitados.length,
			sucessos,
			erros,
			resultados,
		});
	} catch (error) {
		console.error('Erro ao processar notificações:', error);
		return NextResponse.json(
			{
				error: 'Falha ao processar notificações',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}

// Método GET para testar manualmente
export async function GET(_request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const hoje = new Date();
		hoje.setHours(0, 0, 0, 0);
		const fimDoDia = new Date(hoje);
		fimDoDia.setHours(23, 59, 59, 999);

		const pagamentosHoje = await prisma.pagamentoAgendado.findMany({
			where: {
				status: 'agendado',
				dataVencimento: {
					gte: hoje,
					lte: fimDoDia,
				},
			},
		});

		const adminsHabilitados = await prisma.user_System.findMany({
			where: {
				cargo: 'admin',
				ativo: true,
				email_notificacoes_pagamentos: true,
				email_pessoal: {
					not: null,
				},
			},
			select: {
				id: true,
				nome: true,
				email: true,
				email_pessoal: true,
			},
		});

		return NextResponse.json({
			pagamentosHoje: pagamentosHoje.length,
			pagamentos: pagamentosHoje.map((p) => ({
				id: p.id,
				descricao: p.descricao,
				favorecido: p.favorecido,
				valor: Number(p.valor),
				dataVencimento: p.dataVencimento,
			})),
			adminsHabilitados: adminsHabilitados.length,
			admins: adminsHabilitados,
		});
	} catch (error) {
		return NextResponse.json(
			{
				error: 'Falha ao buscar informações',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
