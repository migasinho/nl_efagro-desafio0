import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForCompany } from '@/lib/omni-instance-resolver';
import { isPrismaSchemaError } from '@/lib/omni-prisma-fallback';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Resolver companyId do usuário para escopar a busca (multi-tenant)
		let companyId: string | null = null;
		try {
			const u = await prisma.user_System.findUnique({
				where: { id: userPayload.id },
				select: { companyId: true },
			});
			companyId = u?.companyId ?? null;
		} catch (err) {
			if (!isPrismaSchemaError(err)) throw err;
		}

		if (!companyId) {
			return NextResponse.json({
				instanceName: process.env.ZAPI_INSTANCE_ID || 'default',
				status: 'not_created',
				connected: false,
				setupStatus: null,
				message: 'Usuário sem empresa vinculada',
			});
		}

		const { client: zapiClient, instance: resolvedInstance } =
			await getZapiClientForCompany(companyId);

		if (!resolvedInstance) {
			return NextResponse.json({
				instanceName: process.env.ZAPI_INSTANCE_ID || 'default',
				status: 'not_created',
				connected: false,
				setupStatus: null,
				message: 'Nenhuma instância encontrada',
			});
		}

		const instanceName = resolvedInstance.instanceName;

		// Tentar buscar status na Z-API
		try {
			const statusResponse = await zapiClient.getInstanceStatus();

			const state = statusResponse.status || 'disconnected';
			const isConnected = statusResponse.connected;

			try {
				// Só sobrescrever phoneNumber/profileName se Z-API retornar valores
				const updateData: Record<string, any> = {
					status: isConnected ? 'connected' : 'disconnected',
					qrCode: statusResponse.qrCode || null,
				};
				if (statusResponse.phoneNumber)
					updateData.phoneNumber = statusResponse.phoneNumber;
				if (statusResponse.profileName)
					updateData.profileName = statusResponse.profileName;

				const instance = await prisma.omniInstance.upsert({
					where: { instanceName },
					update: updateData,
					create: {
						instanceName,
						companyId,
						status: isConnected ? 'connected' : 'disconnected',
						phoneNumber: statusResponse.phoneNumber || null,
						profileName: statusResponse.profileName || null,
						qrCode: statusResponse.qrCode || null,
						is_active: true,
					},
				});

				return NextResponse.json({
					instanceName,
					status: state,
					connected: isConnected,
					qrCode: statusResponse.qrCode || null,
					is_active: instance.is_active,
					setupStatus: instance.setupStatus || null,
					setupError: instance.setupError || null,
					instance: {
						phoneNumber: statusResponse.phoneNumber,
						profileName: statusResponse.profileName,
					},
				});
			} catch (prismaError: any) {
				if (isPrismaSchemaError(prismaError)) {
					return NextResponse.json({
						instanceName,
						status: state,
						connected: isConnected,
						qrCode: statusResponse.qrCode || null,
						is_active: true,
						setupStatus: null,
						setupError: null,
						instance: {
							phoneNumber: statusResponse.phoneNumber,
							profileName: statusResponse.profileName,
						},
					});
				}
				throw prismaError;
			}
		} catch (zapiError: any) {
			// Z-API indisponível (403, 404, timeout, etc) — usar dados do banco
			console.warn(
				`⚠️ [Status] Z-API indisponível para ${instanceName}: ${zapiError.message || zapiError}. Usando dados do banco.`,
			);

			// Retornar status do banco — a instância existe mas Z-API não responde
			return NextResponse.json({
				instanceName,
				status: resolvedInstance.status || 'disconnected',
				connected: resolvedInstance.status === 'connected',
				qrCode: null,
				is_active: resolvedInstance.is_active ?? true,
				setupStatus: resolvedInstance.setupStatus || null,
				setupError: resolvedInstance.setupError || null,
				instance: {
					phoneNumber: resolvedInstance.phoneNumber || null,
					profileName: resolvedInstance.profileName || null,
				},
			});
		}
	} catch (error) {
		console.error('Erro ao buscar status da instância:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar status da instância' },
			{ status: 500 },
		);
	}
}
