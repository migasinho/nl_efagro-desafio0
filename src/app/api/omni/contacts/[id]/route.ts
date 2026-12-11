import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import prisma from '@/lib/prisma';

export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { id } = await params;
		const body = await request.json();
		const { name } = body;

		if (!name || typeof name !== 'string') {
			return NextResponse.json({ error: 'Nome inválido' }, { status: 400 });
		}

		// Atualizar contato
		const updatedContact = await prisma.omniContact.update({
			where: { id },
			data: { name },
		});

		return NextResponse.json(updatedContact);
	} catch (error) {
		console.error('Erro ao atualizar contato:', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar contato' },
			{ status: 500 },
		);
	}
}
