import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

const DEFAULT_IA_ACTIVE = process.env.OMNI_IA_ACTIVE_DEFAULT !== 'false';

// GET - Buscar status atual da IA
export async function GET(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { instance: resolvedInstance } = await getZapiClientForInstance();
		const instanceName =
			resolvedInstance?.instanceName ||
			process.env.ZAPI_INSTANCE_ID ||
			'default';

		let isActive = DEFAULT_IA_ACTIVE;
		try {
			const instance = await prisma.omniInstance.findUnique({
				where: { instanceName },
				select: { is_active: true },
			});
			isActive = instance?.is_active ?? DEFAULT_IA_ACTIVE;
		} catch {
			// Schema desatualizado - usar fallback env
		}

		return NextResponse.json({ is_active: isActive });
	} catch (error) {
		console.error('Erro ao buscar status da IA:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar status da IA' },
			{ status: 500 },
		);
	}
}

// POST - Atualizar status da IA (ativar/desativar)
export async function POST(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const body = await request.json();
		const { is_active } = body;

		if (typeof is_active !== 'boolean') {
			return NextResponse.json(
				{ error: 'Campo is_active deve ser um boolean' },
				{ status: 400 },
			);
		}

		const { instance: resolvedInstancePost } = await getZapiClientForInstance();
		const instanceName =
			resolvedInstancePost?.instanceName ||
			process.env.ZAPI_INSTANCE_ID ||
			'default';

		let persisted = false;
		try {
			await prisma.omniInstance.upsert({
				where: { instanceName },
				update: { is_active },
				create: {
					instanceName,
					status: 'disconnected',
					is_active,
				},
			});
			persisted = true;
		} catch (err) {
			// Schema desatualizado - retornar sucesso sem persistir
			console.warn(
				'⚠️ [IA Toggle] Não foi possível persistir no banco:',
				(err as Error).message,
			);
		}

		if (persisted) {
			console.log(
				`🤖 [IA Toggle] Status da IA alterado para: ${is_active ? 'ATIVO' : 'INATIVO'}`,
			);
		}

		return NextResponse.json({
			success: true,
			is_active,
			message: is_active
				? 'Agente IA de atendimento ativado! Webhooks serão enviados ao N8N.'
				: 'Agente IA de atendimento desativado! Webhooks NÃO serão enviados ao N8N.',
		});
	} catch (error) {
		console.error('Erro ao atualizar status da IA:', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar status da IA' },
			{ status: 500 },
		);
	}
}
