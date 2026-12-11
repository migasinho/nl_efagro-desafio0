import { type NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const filtrosSchema = z.object({
	clienteId: z.string().min(1).optional(),
	status: z.enum(['ABERTA', 'PARCIAL', 'PAGA', 'VENCIDA']).optional(),
	dataInicio: z.string().optional(),
	dataFim: z.string().optional(),
	referenciaData: z
		.enum(['emissao', 'vencimento', 'recebimento'])
		.default('vencimento'),
});

/**
 * GET /api/contas-receber?clienteId=&status=&dataInicio=&dataFim=&referenciaData=
 *
 * referenciaData aceita emissao, vencimento ou recebimento. A resposta inclui
 * as liquidações auditáveis; registros históricos sem evento seguem legíveis.
 */
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const parsed = filtrosSchema.safeParse({
		clienteId: searchParams.get('clienteId') ?? undefined,
		status: searchParams.get('status') ?? undefined,
		dataInicio: searchParams.get('dataInicio') ?? undefined,
		dataFim: searchParams.get('dataFim') ?? undefined,
		referenciaData: searchParams.get('referenciaData') ?? undefined,
	});
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Filtros inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const inicio = parseDate(parsed.data.dataInicio);
	const fim = parseDate(parsed.data.dataFim, true);
	if ((parsed.data.dataInicio && !inicio) || (parsed.data.dataFim && !fim)) {
		return NextResponse.json({ error: 'Intervalo de datas inválido.' }, { status: 400 });
	}
	if (inicio && fim && inicio > fim) {
		return NextResponse.json(
			{ error: 'A data inicial não pode ser posterior à data final.' },
			{ status: 400 },
		);
	}

	const hoje = startOfToday();
	const intervalo =
		inicio || fim
			? { ...(inicio ? { gte: inicio } : {}), ...(fim ? { lte: fim } : {}) }
			: undefined;
	const where: Prisma.ContaReceberWhereInput = {
		companyId: ctx.companyId,
		...(parsed.data.clienteId ? { clienteId: parsed.data.clienteId } : {}),
	};
	const vencimento: Prisma.DateTimeFilter = {};

	if (parsed.data.status === 'VENCIDA') {
		where.status = { in: ['ABERTA', 'PARCIAL', 'VENCIDA'] };
		vencimento.lt = hoje;
	} else if (parsed.data.status) {
		where.status = parsed.data.status;
	}

	if (intervalo) {
		if (parsed.data.referenciaData === 'emissao') {
			where.fatura = { dataEmissao: intervalo };
		} else if (parsed.data.referenciaData === 'recebimento') {
			// Contas anteriores ao histórico auditável ainda usam dataPagamento.
			where.OR = [
				{ liquidacoes: { some: { data: intervalo } } },
				{ liquidacoes: { none: {} }, dataPagamento: intervalo },
			];
		} else {
			Object.assign(vencimento, intervalo);
		}
	}
	if (Object.keys(vencimento).length > 0) where.vencimento = vencimento;

	const contas = await prisma.contaReceber.findMany({
		where,
		orderBy: { vencimento: 'asc' },
		include: {
			fatura: {
				select: {
					numeroNfe: true,
					dataEmissao: true,
					cliente: { select: { nome: true } },
				},
			},
			liquidacoes: { orderBy: [{ data: 'asc' }, { createdAt: 'asc' }] },
		},
	});

	const itens = contas.map((conta) => {
		const vencida =
			(conta.status === 'ABERTA' ||
				conta.status === 'PARCIAL' ||
				conta.status === 'VENCIDA') &&
			new Date(conta.vencimento) < hoje;
		return {
			...conta,
			// VENCIDA é uma visão derivada da data, sem alterar o histórico da conta.
			status: vencida ? 'VENCIDA' : conta.status,
			vencida,
		};
	});

	return NextResponse.json({ itens });
}

function parseDate(value?: string, endOfDay = false) {
	if (!value) return undefined;
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
		date.setUTCHours(23, 59, 59, 999);
	}
	return date;
}

function startOfToday() {
	const date = new Date();
	date.setUTCHours(0, 0, 0, 0);
	return date;
}
