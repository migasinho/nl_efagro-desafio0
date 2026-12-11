import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import {
	createSaoPauloDate,
	getSaoPauloHoursMinutes,
	getSaoPauloTime,
} from '@/lib/utils';

function _minutesUntil(timeStr: string): number {
	const [h, m] = timeStr.split(':').map((n) => parseInt(n, 10));
	const now = new Date();
	const end = new Date();
	end.setHours(h, m, 0, 0);
	return Math.floor((end.getTime() - now.getTime()) / 60000);
}

export async function GET() {
	const session = await getSession();
	if (!session)
		return NextResponse.json(
			{ ok: false, reason: 'no-session' },
			{ status: 401 },
		);

	const user = await prisma.user_System.findUnique({
		where: { id: session.userId },
	});
	if (!user)
		return NextResponse.json({ ok: false, reason: 'no-user' }, { status: 401 });

	if (!user.ativo) {
		return NextResponse.json({ ok: false, reason: 'inactive', blocked: true });
	}

	if (user.forcarLogout) {
		// limpa flag para não repetir
		return NextResponse.json({
			ok: false,
			reason: 'forced-logout',
			blocked: true,
		});
	}

	const inicio = user.janelaAcessoInicio;
	const fim = user.janelaAcessoFim;

	if (inicio && fim) {
		const _saoPauloNow = getSaoPauloTime();
		const { hours, minutes } = getSaoPauloHoursMinutes();
		const cur = hours * 60 + minutes;
		const [hi, mi] = inicio.split(':').map((n) => parseInt(n, 10));
		const [hf, mf] = fim.split(':').map((n) => parseInt(n, 10));
		const startMin = hi * 60 + mi;
		const endMin = hf * 60 + mf;

		if (cur < startMin || cur > endMin) {
			// Marca bloqueio até o próximo início de janela (em horário de São Paulo)
			const daysOffset = cur > endMin ? 1 : 0; // Se já passou do fim, bloqueia até amanhã
			const nextStart = createSaoPauloDate(hi, mi, daysOffset);
			await prisma.user_System.update({
				where: { id: user.id },
				data: { forcarLogout: true, bloqueadoAte: nextStart },
			});
			return NextResponse.json({
				ok: false,
				reason: 'outside-window',
				blocked: true,
			});
		}

		const minutesLeft = endMin - cur;
		const warning = minutesLeft <= 5;
		return NextResponse.json({ ok: true, warning, minutesLeft });
	}

	return NextResponse.json({ ok: true });
}
