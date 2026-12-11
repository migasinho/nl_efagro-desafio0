import { type NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl } from '@/lib/get-app-url';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { isPrismaSchemaError } from '@/lib/omni-prisma-fallback';
import prisma from '@/lib/prisma';
import { createZapiClient } from '@/lib/zapi-client';
import { createZapiInstance } from '@/lib/zapi-developer-client';

/**
 * POST /api/omni/instance/create
 * Cria uma nova instância Z-API para a empresa do usuário,
 * armazena credenciais no banco e retorna QR code para conexão.
 */
export async function POST(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);
		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		// Buscar companyId do usuário
		const user = await prisma.user_System.findUnique({
			where: { id: userPayload.id },
			select: { companyId: true, company: { select: { name: true } } },
		});

		if (!user?.companyId) {
			return NextResponse.json(
				{ error: 'Usuário não vinculado a uma empresa' },
				{ status: 400 },
			);
		}

		const companyId = user.companyId;
		const companyName = user.company?.name || 'Empresa';

		let existingInstance: Awaited<
			ReturnType<typeof prisma.omniInstance.findFirst>
		>;
		try {
			existingInstance = await prisma.omniInstance.findFirst({
				where: {
					companyId,
					status: { not: 'deleted' },
				},
			});
		} catch (err) {
			if (isPrismaSchemaError(err)) {
				return NextResponse.json(
					{
						error: 'Schema do banco desatualizado',
						details: 'Execute as migrations do Prisma para criar instâncias.',
					},
					{ status: 503 },
				);
			}
			throw err;
		}

		if (
			existingInstance?.zapiInstanceId &&
			existingInstance?.zapiInstanceToken
		) {
			// Já existe instância - retornar ela
			return NextResponse.json({
				success: true,
				instance: existingInstance,
				message: 'Instância já existe para esta empresa',
				alreadyExists: true,
			});
		}

		// Criar nova instância na Z-API
		const appBaseUrl = getAppBaseUrl(request);
		const instanceName = `${companyName.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`;

		console.log(`🔧 [ZAPI] Criando instância para empresa: ${companyName}`);

		const zapiResult = await createZapiInstance({
			name: instanceName,
			receivedCallbackUrl: `${appBaseUrl}/api/omni/webhook/messages-upsert`,
			disconnectedCallbackUrl: `${appBaseUrl}/api/omni/webhook/disconnected`,
			connectedCallbackUrl: `${appBaseUrl}/api/omni/webhook/connected`,
			messageStatusCallbackUrl: `${appBaseUrl}/api/omni/webhook/message-status`,
		});

		console.log(`✅ [ZAPI] Instância criada: ${zapiResult.id}`);

		let instance: Awaited<ReturnType<typeof prisma.omniInstance.update>>;
		try {
			instance = existingInstance
				? await prisma.omniInstance.update({
						where: { id: existingInstance.id },
						data: {
							zapiInstanceId: zapiResult.id,
							zapiInstanceToken: zapiResult.token,
							companyId,
							setupStatus: 'zapi_created',
							setupError: null,
							status: 'disconnected',
						},
					})
				: await prisma.omniInstance.create({
						data: {
							instanceName,
							zapiInstanceId: zapiResult.id,
							zapiInstanceToken: zapiResult.token,
							companyId,
							setupStatus: 'zapi_created',
							status: 'disconnected',
							is_active: true,
						},
					});
		} catch (err) {
			if (isPrismaSchemaError(err)) {
				return NextResponse.json(
					{
						error:
							'Instância criada na Z-API mas não foi possível salvar no banco',
						details: `Execute as migrations do Prisma. Credenciais Z-API: ${zapiResult.id}`,
					},
					{ status: 503 },
				);
			}
			throw err;
		}

		// Configurar webhook (não tenta gerar QR agora — Z-API precisa de tempo para provisionar o container)
		const client = createZapiClient(zapiResult.id, zapiResult.token);
		const webhookUrl = `${appBaseUrl}/api/omni/webhook`;
		try {
			await client.setWebhook(webhookUrl);
			await prisma.omniInstance.update({
				where: { id: instance.id },
				data: { webhookUrl },
			});
		} catch {
			// Webhook pode falhar se instância ainda não está pronta — será configurado no connect
		}

		console.log(
			`✅ [ZAPI] Instância pronta para conectar: ${instance.instanceName}`,
		);

		return NextResponse.json({
			success: true,
			instance: {
				id: instance.id,
				instanceName: instance.instanceName,
				status: 'zapi_created',
				setupStatus: 'zapi_created',
			},
			qrCode: null,
			needsConnect: true,
			message: 'Instância criada! Clique em Conectar para gerar o QR Code.',
		});
	} catch (error) {
		console.error('Erro ao criar instância:', error);

		return NextResponse.json(
			{
				error: 'Erro ao criar instância',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
