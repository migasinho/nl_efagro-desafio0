import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
	const session = await getSession();
	if (!session?.companyId) {
		return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
	}

	const company = await prisma.company.findUnique({
		where: { id: session.companyId },
		select: { segmento: true, onboarding_data: true },
	});

	return NextResponse.json({
		segmento: company?.segmento ?? null,
		onboarding_data: company?.onboarding_data ?? null,
	});
}

export async function PATCH(request: Request) {
	const session = await getSession();
	if (!session?.companyId) {
		return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
	}

	const body = await request.json().catch(() => null);
	if (!body || typeof body !== 'object') {
		return NextResponse.json({ error: 'Payload inválido' }, { status: 400 });
	}

	const segmento =
		typeof body.segmento === 'string' && body.segmento.trim().length > 0
			? body.segmento.trim()
			: null;

	const skipped = body.skipped === true;
	const now = new Date().toISOString();

	// Quando pulado no step 0 (sem segmento), grava apenas skipped_at para que
	// o SetupChecklist possa mostrar um banner persistente sem reabrir sozinho.
	// Quando concluído normal, grava completed_at.
	const onboardingData = {
		...(typeof body.onboarding_data === 'object' &&
		body.onboarding_data !== null
			? body.onboarding_data
			: {}),
		...(skipped ? { skipped_at: now } : { completed_at: now }),
	};

	const updated = await prisma.company.update({
		where: { id: session.companyId },
		data: {
			...(segmento ? { segmento } : {}),
			onboarding_data: onboardingData,
		},
		select: { segmento: true, onboarding_data: true },
	});

	return NextResponse.json({
		segmento: updated.segmento,
		onboarding_data: updated.onboarding_data,
	});
}
