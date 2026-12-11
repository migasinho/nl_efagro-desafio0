import { type NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import type { SidebarPreferences } from '@/lib/sidebar-config';

type RouteContext = {
	params: Promise<{ id: string }>;
};

function parsePreferences(body: unknown): SidebarPreferences | null {
	if (body === null || typeof body !== 'object') return null;
	const o = body as Record<string, unknown>;
	const prefs: SidebarPreferences = {};
	if (Array.isArray(o.groupOrder)) {
		prefs.groupOrder = o.groupOrder.filter(
			(x): x is string => typeof x === 'string',
		);
	}
	if (Array.isArray(o.hiddenItems)) {
		prefs.hiddenItems = o.hiddenItems.filter(
			(x): x is string => typeof x === 'string',
		);
	}
	if (
		o.itemOrder !== null &&
		typeof o.itemOrder === 'object' &&
		!Array.isArray(o.itemOrder)
	) {
		const itemOrder: Record<string, string[]> = {};
		for (const [key, val] of Object.entries(o.itemOrder)) {
			if (Array.isArray(val)) {
				itemOrder[key] = val.filter((x): x is string => typeof x === 'string');
			}
		}
		prefs.itemOrder = itemOrder;
	}
	if (Array.isArray(o.pinnedItems)) {
		prefs.pinnedItems = o.pinnedItems.filter(
			(x): x is string => typeof x === 'string',
		);
	}
	if (Array.isArray(o.expandedGroups)) {
		prefs.expandedGroups = o.expandedGroups.filter(
			(x): x is string => typeof x === 'string',
		);
	}
	return prefs;
}

/**
 * GET - Buscar preferências do sidebar do usuário
 */
export async function GET(
	_request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	try {
		const session = await getSession();
		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}
		const routeParams = await context.params;
		const userId = routeParams.id;
		if (session.userId !== userId) {
			return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
		}

		const usuario = await prisma.user_System.findUnique({
			where: { id: userId },
			select: { preferencias_sidebar: true },
		});

		if (!usuario) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		const prefs = usuario.preferencias_sidebar as SidebarPreferences | null;
		return NextResponse.json(prefs ?? {});
	} catch (error) {
		console.error('[GET /usuarios/[id]/config-sidebar]', error);
		return NextResponse.json(
			{
				error: 'Falha ao buscar preferências do sidebar',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}

/**
 * PUT - Atualizar preferências do sidebar do usuário
 */
export async function PUT(
	request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	try {
		const session = await getSession();
		if (!session) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}
		const routeParams = await context.params;
		const userId = routeParams.id;
		if (session.userId !== userId) {
			return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
		}

		let body: unknown;
		try {
			const rawBody = await request.text();
			const cleanBody = rawBody.replace(/\0/g, '');
			body = JSON.parse(cleanBody);
		} catch {
			return NextResponse.json(
				{ error: 'Dados inválidos na requisição' },
				{ status: 400 },
			);
		}

		const prefs = parsePreferences(body);
		if (!prefs) {
			return NextResponse.json(
				{ error: 'Corpo inválido para preferências do sidebar' },
				{ status: 400 },
			);
		}

		await prisma.user_System.update({
			where: { id: userId },
			data: {
				preferencias_sidebar: prefs as object,
				data_edicao: new Date(),
			},
		});

		return NextResponse.json({ success: true, preferences: prefs });
	} catch (error) {
		console.error('[PUT /usuarios/[id]/config-sidebar]', error);
		return NextResponse.json(
			{
				error: 'Falha ao atualizar preferências do sidebar',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
