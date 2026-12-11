import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const HEX = /^#[0-9a-fA-F]{6}$/;
const HHMM = /^\d{2}:\d{2}$/;

const createSchema = z.object({
	title: z.string().min(1, 'Título é obrigatório').max(140),
	cor: z.string().regex(HEX, 'Cor inválida'),
	date: z.string(), // YYYY-MM-DD
	startTime: z.string().regex(HHMM, 'Horário inicial inválido'),
	endTime: z.string().regex(HHMM).nullable().optional(),
	prioridade: z.enum(['ALTA', 'MEDIA', 'BAIXA']).optional(),
	status: z.enum(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDO']).optional(),
	completed: z.boolean().optional(),
	tagIds: z.array(z.string().uuid()).optional(),
});

// Extrai o dia (YYYY-MM-DD) de qualquer input e devolve meia-noite UTC.
// Tudo no app trabalha com dias-calendário em UTC meia-noite, sem depender do
// fuso local do servidor (evita off-by-one entre criação e listagem).
function parseDay(dateInput: string): Date {
	const day = (dateInput ?? '').slice(0, 10);
	return new Date(`${day}T00:00:00.000Z`);
}

// Soma N dias a um ISO "YYYY-MM-DD" usando aritmética UTC (sem fuso local).
function addDaysIso(iso: string, n: number): string {
	const [y, m, d] = iso.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d));
	dt.setUTCDate(dt.getUTCDate() + n);
	return dt.toISOString().slice(0, 10);
}

function hojeIso(): string {
	const d = new Date();
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// GET /api/agenda?data=YYYY-MM-DD&semana=true
// Sem `data` => apenas hoje (usado pelo Dashboard "Tarefas do dia").
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const dataParam = searchParams.get('data');
	const semana = searchParams.get('semana') === 'true';

	const anchorIso =
		dataParam && dataParam.length >= 10 ? dataParam.slice(0, 10) : hojeIso();

	// Ranges em UTC meia-noite do dia-calendário (independente de fuso).
	const fimIso = semana ? addDaysIso(anchorIso, 6) : anchorIso;
	const inicio = new Date(`${anchorIso}T00:00:00.000Z`);
	const fim = new Date(`${fimIso}T23:59:59.999Z`);

	const tarefas = await prisma.tarefaAgenda.findMany({
		where: {
			companyId: ctx.companyId,
			userId: ctx.session.userId,
			date: { gte: inicio, lte: fim },
		},
		orderBy: [{ date: 'asc' }, { startTime: 'asc' }, { ordem: 'asc' }],
		include: { tags: { include: { tag: true } } },
	});

	return NextResponse.json({ tarefas });
}

// POST /api/agenda
export async function POST(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = createSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const d = parsed.data;

	if (d.endTime && d.endTime <= d.startTime) {
		return NextResponse.json(
			{ error: 'O horário final deve ser maior que o inicial.' },
			{ status: 400 },
		);
	}

	// Valida posse das tags informadas.
	const tagIds = d.tagIds ?? [];
	if (tagIds.length > 0) {
		const validas = await prisma.tagAgenda.count({
			where: {
				id: { in: tagIds },
				companyId: ctx.companyId,
				userId: ctx.session.userId,
			},
		});
		if (validas !== tagIds.length) {
			return NextResponse.json(
				{ error: 'Uma ou mais tags não pertencem ao usuário.' },
				{ status: 400 },
			);
		}
	}

	const tarefa = await prisma.tarefaAgenda.create({
		data: {
			companyId: ctx.companyId,
			userId: ctx.session.userId,
			title: d.title,
			cor: d.cor,
			date: parseDay(d.date),
			startTime: d.startTime,
			endTime: d.endTime ?? null,
			prioridade: d.prioridade ?? 'MEDIA',
			status: d.status ?? (d.completed ? 'CONCLUIDO' : 'A_FAZER'),
			completed: d.completed ?? false,
			tags: { create: tagIds.map((id) => ({ tagId: id })) },
		},
		include: { tags: { include: { tag: true } } },
	});

	return NextResponse.json(tarefa, { status: 201 });
}
