import { type NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

async function requireAdminAndCompanyId() {
	const session = await requireAdmin();
	if (session instanceof NextResponse) {
		return { error: 'forbidden', status: 403 as const };
	}
	let companyId = session.companyId;
	if (!companyId) {
		const firstCompany = await prisma.company.findFirst({
			select: { id: true },
		});
		companyId = firstCompany?.id ?? null;
	}
	if (!companyId) {
		return {
			error: 'Nenhuma empresa encontrada no sistema.',
			status: 403 as const,
		};
	}
	return { session, companyId };
}

export async function GET() {
	const auth = await requireAdminAndCompanyId();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const company = await prisma.company.findUnique({
		where: { id: companyId },
		select: { password_action_ativa: true },
	});
	return NextResponse.json({
		passwordActionAtiva: company?.password_action_ativa ?? false,
	});
}

export async function POST(request: NextRequest) {
	const auth = await requireAdminAndCompanyId();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const body = await request.json();
	const ativa = body.ativa ?? false;
	const password = body.password ?? body.password_action ?? undefined;

	if (ativa) {
		const company = await prisma.company.findUnique({
			where: { id: companyId },
			select: { password_action: true },
		});
		const hasPassword =
			company?.password_action && company.password_action.trim() !== '';
		if (!hasPassword && (!password || String(password).trim() === '')) {
			return NextResponse.json(
				{ error: 'Defina uma senha ao ativar a proteção.' },
				{ status: 400 },
			);
		}
	}

	const updateData: {
		password_action_ativa: boolean;
		password_action?: string;
	} = {
		password_action_ativa: ativa,
	};
	if (password !== undefined && password !== '') {
		updateData.password_action = password;
	}

	await prisma.company.update({
		where: { id: companyId },
		data: updateData,
	});

	return NextResponse.json({
		passwordActionAtiva: ativa,
		message: 'Configuração salva com sucesso.',
	});
}
