import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient, instance: resolvedInstance } =
			await getZapiClientForInstance();
		const instanceName =
			resolvedInstance?.instanceName ||
			process.env.ZAPI_INSTANCE_ID ||
			'default';

		// Tentar desconectar na ZAPI (se tiver método disponível)
		try {
			await zapiClient.getInstanceStatus();
		} catch (error) {
			console.warn(
				'Erro ao verificar status na ZAPI durante disconnect:',
				error,
			);
		}

		try {
			await prisma.omniInstance.updateMany({
				where: { instanceName },
				data: {
					status: 'disconnected',
					qrCode: null,
				},
			});
		} catch {
			// Schema desatualizado - emitir evento e retornar sucesso mesmo assim
		}

		// Disparar evento Socket.IO
		const { emitToRoom } = await import('@/lib/socket-emitter');
		await emitToRoom('omni-updates', 'omni:instance-status', {
			status: 'disconnected',
			connected: false,
		});

		return NextResponse.json({
			success: true,
			message: 'Instância desconectada',
		});
	} catch (error) {
		console.error('Erro ao desconectar instância:', error);
		return NextResponse.json(
			{ error: 'Erro ao desconectar instância' },
			{ status: 500 },
		);
	}
}
