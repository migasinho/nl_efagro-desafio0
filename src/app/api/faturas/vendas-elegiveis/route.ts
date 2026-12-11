import { type NextRequest, NextResponse } from 'next/server';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

/**
 * GET /api/faturas/vendas-elegiveis?clienteId=&periodoInicio=&periodoFim=
 * Retorna apenas vendas despachadas, ainda não vinculadas a uma fatura, para
 * a seleção explícita durante a criação da fatura.
 */
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const clienteId = searchParams.get('clienteId');
	if (!clienteId) {
		return NextResponse.json({ error: 'Cliente é obrigatório.' }, { status: 400 });
	}

	const inicio = parseDate(searchParams.get('periodoInicio'));
	const fim = parseDate(searchParams.get('periodoFim'), true);
	if (
		(searchParams.get('periodoInicio') && !inicio) ||
		(searchParams.get('periodoFim') && !fim) ||
		(inicio && fim && inicio > fim)
	) {
		return NextResponse.json({ error: 'Período inválido.' }, { status: 400 });
	}

	const cliente = await prisma.cliente.findFirst({
		where: { id: clienteId, companyId: ctx.companyId },
		select: { id: true },
	});
	if (!cliente) {
		return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
	}

	const itens = await prisma.venda.findMany({
		where: {
			companyId: ctx.companyId,
			clienteId,
			status: 'DESPACHADA',
			faturaId: null,
			...(inicio || fim
				? {
						dataSaida: {
							...(inicio ? { gte: inicio } : {}),
							...(fim ? { lte: fim } : {}),
						},
					}
				: {}),
		},
		orderBy: { dataSaida: 'asc' },
		include: {
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});

	return NextResponse.json({ itens });
}

function parseDate(value: string | null, endOfDay = false) {
	if (!value) return undefined;
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
		date.setUTCHours(23, 59, 59, 999);
	}
	return date;
}
