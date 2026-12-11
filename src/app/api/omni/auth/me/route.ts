import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest, getUserFromSystem } from '@/lib/omni-auth';
import { requirePlan } from '@/lib/plan-auth';

export async function GET(request: NextRequest) {
	try {
		const planAuth = await requirePlan(request, 'omni');
		if (!planAuth.authorized) return planAuth.response;

		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Buscar dados completos do usuário
		const user = await getUserFromSystem(userPayload.id);

		if (!user) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		return NextResponse.json({ user });
	} catch (error) {
		console.error('Erro ao buscar usuário:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar dados do usuário' },
			{ status: 500 },
		);
	}
}
