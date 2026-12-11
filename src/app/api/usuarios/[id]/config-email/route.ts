import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

/**
 * Remove caracteres nulos e sanitiza strings para UTF-8
 */
function sanitizeString(value: unknown): string | null {
	if (value === null || value === undefined) {
		return null;
	}

	const asString = typeof value === 'string' ? value : String(value);

	// Remove caracteres nulos (0x00)
	let cleaned = asString.replace(/\0/g, '');

	// Remove outros caracteres problemáticos
	// biome-ignore lint/suspicious/noControlCharactersInRegex: sanitização intencional — remove caracteres de controle do input
	cleaned = cleaned.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

	// Trim e verifica se ficou vazio
	cleaned = cleaned.trim();

	return cleaned === '' ? null : cleaned;
}

type RouteContext = {
	params: Promise<{ id: string }>;
};

/**
 * GET - Buscar configurações de email do usuário
 */
export async function GET(
	_request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const routeParams = await context.params;
		const userId = routeParams.id;

		const usuario = await prisma.user_System.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				email_pessoal: true,
				email_notificacoes: true,
				email_notificacoes_pagamentos: true,
				cargo: true,
			},
		});

		if (!usuario) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		return NextResponse.json({
			email_pessoal: usuario.email_pessoal || '',
			email_notificacoes: usuario.email_notificacoes || false,
			email_notificacoes_pagamentos:
				usuario.email_notificacoes_pagamentos || false,
			cargo: usuario.cargo,
		});
	} catch (error) {
		console.error('[GET /usuarios/[id]/config-email]', error);
		return NextResponse.json(
			{
				error: 'Falha ao buscar configurações',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}

/**
 * PUT - Atualizar configurações de email do usuário
 */
export async function PUT(
	request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const routeParams = await context.params;
		const userId = routeParams.id;

		// Ler e parsear o body de forma segura
		let body: {
			email_pessoal?: unknown;
			email_notificacoes?: unknown;
			email_notificacoes_pagamentos?: unknown;
		};
		try {
			const rawBody = await request.text();
			// Remove caracteres nulos do JSON antes de parsear
			const cleanBody = rawBody.replace(/\0/g, '');
			body = JSON.parse(cleanBody);
		} catch (parseError) {
			console.error(
				'[PUT /usuarios/[id]/config-email] Erro ao parsear body:',
				parseError,
			);
			return NextResponse.json(
				{ error: 'Dados inválidos na requisição' },
				{ status: 400 },
			);
		}

		const { email_notificacoes: rawEmailNotificacoes } = body;
		let email_notificacoes: boolean | undefined;
		const { email_notificacoes_pagamentos: rawEmailNotificacoesPagamentos } =
			body;
		let email_notificacoes_pagamentos: boolean | undefined;

		// Sanitizar email_pessoal
		const email_pessoal = sanitizeString(body.email_pessoal);

		// Converter para boolean de forma segura (nunca string vazia)
		if (
			rawEmailNotificacoes === undefined ||
			rawEmailNotificacoes === null ||
			rawEmailNotificacoes === ''
		) {
			email_notificacoes = undefined;
		} else {
			email_notificacoes =
				rawEmailNotificacoes === true ||
				rawEmailNotificacoes === 'true' ||
				rawEmailNotificacoes === 1;
		}

		if (
			rawEmailNotificacoesPagamentos === undefined ||
			rawEmailNotificacoesPagamentos === null ||
			rawEmailNotificacoesPagamentos === ''
		) {
			email_notificacoes_pagamentos = undefined;
		} else {
			email_notificacoes_pagamentos =
				rawEmailNotificacoesPagamentos === true ||
				rawEmailNotificacoesPagamentos === 'true' ||
				rawEmailNotificacoesPagamentos === 1;
		}

		// Validar se o usuário é admin (apenas admins podem receber notificações)
		const usuario = await prisma.user_System.findUnique({
			where: { id: userId },
			select: { cargo: true },
		});

		if (!usuario) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		// Se tentar habilitar notificações mas não é admin
		if (email_notificacoes_pagamentos === true && usuario.cargo !== 'admin') {
			return NextResponse.json(
				{
					error:
						'Apenas administradores podem receber notificações de pagamentos',
				},
				{ status: 403 },
			);
		}

		// Validar email se fornecido
		if (email_pessoal) {
			const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			if (!emailRegex.test(email_pessoal)) {
				return NextResponse.json({ error: 'Email inválido' }, { status: 400 });
			}
		}

		// Se está habilitando notificações gerais ou de pagamentos, precisa ter email pessoal
		if (
			(email_notificacoes === true || email_notificacoes_pagamentos === true) &&
			!email_pessoal
		) {
			return NextResponse.json(
				{
					error:
						'É necessário informar um email pessoal para receber notificações',
				},
				{ status: 400 },
			);
		}

		// Preparar dados para atualização de forma segura
		const dataToUpdate: {
			data_edicao: Date;
			email_pessoal?: string | null;
			email_notificacoes?: boolean;
			email_notificacoes_pagamentos?: boolean;
		} = {
			data_edicao: new Date(),
		};

		// Atualizar email_pessoal (sempre sanitizado)
		if (email_pessoal !== undefined) {
			dataToUpdate.email_pessoal = email_pessoal;
		}

		// Atualizar notificações gerais - garantir que é boolean verdadeiro, nunca string vazia
		if (email_notificacoes !== undefined) {
			// email_notificacoes já foi normalizado para boolean acima
			if (email_notificacoes === false) {
				dataToUpdate.email_notificacoes = false;
			} else {
				// Caso contrário, é true
				dataToUpdate.email_notificacoes = true;
			}
		}

		// Atualizar notificações de pagamentos (apenas para admin)
		if (email_notificacoes_pagamentos !== undefined && usuario) {
			// email_notificacoes_pagamentos já foi normalizado para boolean acima
			if (email_notificacoes_pagamentos === false) {
				dataToUpdate.email_notificacoes_pagamentos = false;
			} else {
				// Caso contrário, verificar se é admin antes de setar como true
				dataToUpdate.email_notificacoes_pagamentos = usuario.cargo === 'admin';
			}
		}

		// Log para debug (sem dados sensíveis)
		console.log('[PUT /usuarios/[id]/config-email] Atualizando:', {
			userId,
			emailPessoalLength: email_pessoal?.length || 0,
			emailPessoalHasNulls: email_pessoal?.includes('\0') || false,
			email_notificacoes,
			email_notificacoes_pagamentos,
		});

		const updated = await prisma.user_System.update({
			where: { id: userId },
			data: dataToUpdate,
		});

		return NextResponse.json({
			success: true,
			email_pessoal: updated.email_pessoal || '',
			email_notificacoes: updated.email_notificacoes || false,
			email_notificacoes_pagamentos:
				updated.email_notificacoes_pagamentos || false,
		});
	} catch (error) {
		console.error('[PUT /usuarios/[id]/config-email]', error);
		return NextResponse.json(
			{
				error: 'Falha ao atualizar configurações',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
