import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

/** "YYYY-MM-DD" → Date em UTC meia-noite (coluna @db.Date) */
function parseDia(s: string | null): Date | null {
	if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
	return new Date(`${s}T00:00:00.000Z`);
}

// GET /api/meta-dia?data=YYYY-MM-DD — meta de produção + contadores do dia
export async function GET(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const { searchParams } = new URL(request.url);
	const data = parseDia(searchParams.get('data'));
	if (!data) {
		return NextResponse.json({ error: 'Data inválida' }, { status: 400 });
	}

	const row = await prisma.metaDia.findUnique({
		where: { companyId_data: { companyId: ctx.companyId, data } },
	});
	return NextResponse.json({
		metaProducaoKg: row ? Number(row.metaProducaoKg) : 0,
		camaraFria: row?.camaraFria ?? '',
		percas: row?.percas ?? '',
		tocoMiudas: row?.tocoMiudas ?? '',
	});
}

const putSchema = z.object({
	data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	metaProducaoKg: z.number().nonnegative().optional(),
	camaraFria: z.string().optional().nullable(),
	percas: z.string().optional().nullable(),
	tocoMiudas: z.string().optional().nullable(),
});

// PUT /api/meta-dia — upsert (salva meta e/ou contadores do dia)
export async function PUT(request: NextRequest) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;

	const parsed = putSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
	}
	const { data: diaStr, ...campos } = parsed.data;
	const data = parseDia(diaStr) as Date;

	const upsertData = {
		...(campos.metaProducaoKg != null
			? { metaProducaoKg: campos.metaProducaoKg }
			: {}),
		...(campos.camaraFria !== undefined
			? { camaraFria: campos.camaraFria }
			: {}),
		...(campos.percas !== undefined ? { percas: campos.percas } : {}),
		...(campos.tocoMiudas !== undefined
			? { tocoMiudas: campos.tocoMiudas }
			: {}),
	};

	const row = await prisma.metaDia.upsert({
		where: { companyId_data: { companyId: ctx.companyId, data } },
		create: { companyId: ctx.companyId, data, ...upsertData },
		update: upsertData,
	});
	return NextResponse.json({
		metaProducaoKg: Number(row.metaProducaoKg),
		camaraFria: row.camaraFria ?? '',
		percas: row.percas ?? '',
		tocoMiudas: row.tocoMiudas ?? '',
	});
}
