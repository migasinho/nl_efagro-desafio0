import { type NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl } from '@/lib/get-app-url';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

// GET - Verificar webhook atual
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

		let webhookUrl: string | null = null;
		try {
			const instance = await prisma.omniInstance.findUnique({
				where: { instanceName },
				select: { webhookUrl: true },
			});
			webhookUrl = instance?.webhookUrl || null;
		} catch {
			// Schema desatualizado - usar fallback env
		}

		webhookUrl = webhookUrl || process.env.N8N_WEBHOOK_URL || null;

		if (!webhookUrl) {
			return NextResponse.json({
				success: false,
				configured: false,
				message: 'Webhook não configurado ou instância não existe',
			});
		}

		return NextResponse.json({
			success: true,
			webhook: { url: webhookUrl },
			configured: true,
		});
	} catch (_error) {
		return NextResponse.json(
			{ error: 'Erro ao buscar webhook', configured: false },
			{ status: 500 },
		);
	}
}

// POST - Configurar/Atualizar webhook
export async function POST(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const webhookUrl = `${getAppBaseUrl(request)}/api/omni/webhook`;

		try {
			const { client: zapiClient } = await getZapiClientForInstance();
			const result = await zapiClient.setWebhook(webhookUrl);

			const { instance: resolvedInstancePost } =
				await getZapiClientForInstance();
			const instanceName =
				resolvedInstancePost?.instanceName ||
				process.env.ZAPI_INSTANCE_ID ||
				'default';

			try {
				await prisma.omniInstance.upsert({
					where: { instanceName },
					update: { webhookUrl },
					create: {
						instanceName,
						webhookUrl,
						status: 'disconnected',
					},
				});
			} catch {
				// Schema desatualizado - webhook já configurado na ZAPI, continuar
			}

			return NextResponse.json({
				success: true,
				webhookUrl,
				result,
				message: 'Webhook configurado com sucesso',
			});
		} catch (error: any) {
			return NextResponse.json(
				{
					error: 'Erro ao configurar webhook',
					details: error.message,
					webhookUrl,
				},
				{ status: 500 },
			);
		}
	} catch (_error) {
		return NextResponse.json(
			{ error: 'Erro ao configurar webhook' },
			{ status: 500 },
		);
	}
}
