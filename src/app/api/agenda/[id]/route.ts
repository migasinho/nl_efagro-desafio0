import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const HEX = /^#[0-9a-fA-F]{6}$/;
const HHMM = /^\d{2}:\d{2}$/;

const patchSchema = z.object({
	title: z.string().min(1).max(140).optional(),
	cor: z.string().regex(HEX).optional(),
	date: z.string().optional(),
	startTime: z.string().regex(HHMM).optional(),
	endTime: z.string().regex(HHMM).nullable().optional(),
	prioridade: z.enum(['ALTA', 'MEDIA', 'BAIXA']).optional(),
	status: z.enum(['A_FAZER', 'EM_ANDAMENTO', 'CONCLUIDO']).optional(),
	completed: z.boolean().optional(),
	tagIds: z.array(z.string().uuid()).optional(),
	ordem: z.number().int().optional(),
});

// Normaliza qualquer input (YYYY-MM-DD ou ISO completo) para meia-noite UTC
// do dia-calendário (sem depender de fuso local).
function parseDay(dateInput: string): Date {
	const day = (dateInput ?? '').slice(0, 10);
	return new Date(`${day}T00:00:00.000Z`);
}

async function carregarTarefa(id: string, companyId: string, userId: string) {
	return prisma.tarefaAgenda.findFirst({
		where: { id, companyId, userId },
	});
}

// PATCH /api/agenda/[id] — editar, reagendar (drag) ou alternar concluído.
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { id } = await params;
	const existente = await carregarTarefa(id, ctx.companyId, ctx.session.userId);
	if (!existente) {
		return NextResponse.json(
			{ error: 'Tarefa não encontrada.' },
			{ status: 404 },
		);
	}

	const parsed = patchSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const d = parsed.data;

	// Consistência completed <-> status.
	let proximoStatus = d.status;
	if (d.completed !== undefined && d.status === undefined) {
		proximoStatus = d.completed ? 'CONCLUIDO' : 'A_FAZER';
	}
	const proximoCompleted =
		d.completed ?? (proximoStatus === 'CONCLUIDO' ? true : undefined);

	// Valida endTime > startTime considerando valores parciais.
	const iniFinal = d.startTime ?? existente.startTime;
	let fimFinal = d.endTime !== undefined ? d.endTime : existente.endTime;

	// Arraste (só startTime veio, sem endTime): preserva a duração original
	// deslocando o fim pelo mesmo delta, em vez de rejeitar quando o fim
	// antigo passa a ficar antes do novo início (ex.: card 09:00–10:00
	// arrastado para 14:00 vira 14:00–15:00). Sem isso, mover para um
	// horário mais tarde era bloqueado pela validação abaixo.
	let endTimeAplicar = d.endTime;
	if (
		d.startTime !== undefined &&
		d.endTime === undefined &&
		existente.endTime
	) {
		const min = (hhmm: string) => {
			const [h, m] = hhmm.split(':').map(Number);
			return h * 60 + m;
		};
		const dur = min(existente.endTime) - min(existente.startTime);
		const novoFim = min(d.startTime) + dur;
		if (novoFim > min(d.startTime) && novoFim <= 23 * 60 + 59) {
			fimFinal = `${String(Math.floor(novoFim / 60)).padStart(2, '0')}:${String(novoFim % 60).padStart(2, '0')}`;
			endTimeAplicar = fimFinal;
		}
	}

	if (fimFinal && fimFinal <= iniFinal) {
		return NextResponse.json(
			{ error: 'O horário final deve ser maior que o inicial.' },
			{ status: 400 },
		);
	}

	const data: Record<string, unknown> = {};
	if (d.title !== undefined) data.title = d.title;
	if (d.cor !== undefined) data.cor = d.cor;
	if (d.date !== undefined) data.date = parseDay(d.date);
	if (d.startTime !== undefined) data.startTime = d.startTime;
	if (endTimeAplicar !== undefined) data.endTime = endTimeAplicar;
	if (d.prioridade !== undefined) data.prioridade = d.prioridade;
	if (proximoStatus !== undefined) data.status = proximoStatus;
	if (proximoCompleted !== undefined) data.completed = proximoCompleted;
	if (d.ordem !== undefined) data.ordem = d.ordem;

	// Valida posse das tags e substitui join.
	if (d.tagIds !== undefined) {
		const tagIds = d.tagIds;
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
		data.tags = {
			deleteMany: {},
			create: tagIds.map((tid) => ({ tagId: tid })),
		};
	}

	const tarefa = await prisma.tarefaAgenda.update({
		where: { id },
		data,
		include: { tags: { include: { tag: true } } },
	});

	return NextResponse.json(tarefa);
}

// DELETE /api/agenda/[id]
export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { id } = await params;
	const existente = await carregarTarefa(id, ctx.companyId, ctx.session.userId);
	if (!existente) {
		return NextResponse.json(
			{ error: 'Tarefa não encontrada.' },
			{ status: 404 },
		);
	}

	await prisma.tarefaAgenda.delete({ where: { id } });
	return NextResponse.json({ ok: true });
}
