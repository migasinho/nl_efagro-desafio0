import { type NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl } from '@/lib/get-app-url';
import {
	createWorkflowsForCompany,
	deleteCompanyCredentials,
	deleteCompanyWorkflows,
} from '@/lib/n8n-workflow-service';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { isPrismaSchemaError } from '@/lib/omni-prisma-fallback';
import prisma from '@/lib/prisma';
import { createZapiClient } from '@/lib/zapi-client';

/**
 * POST /api/omni/instance/setup-workflows
 * Cria os 6 workflows n8n para a empresa e configura o webhook.
 * Chamado automaticamente após o WhatsApp ser conectado via QR code.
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

		let instance: Awaited<ReturnType<typeof prisma.omniInstance.findFirst>>;
		try {
			instance = await prisma.omniInstance.findFirst({
				where: {
					companyId,
					status: { not: 'deleted' },
				},
			});

			// Fallback: adotar registro órfão (companyId=null) com credenciais Z-API válidas.
			// Órfãos podem existir de fluxos antigos de status/connect que criavam registros sem companyId.
			if (!instance) {
				const orphan = await prisma.omniInstance.findFirst({
					where: {
						companyId: null,
						status: { not: 'deleted' },
						zapiInstanceId: { not: null },
						zapiInstanceToken: { not: null },
					},
					orderBy: { updatedAt: 'desc' },
				});

				if (orphan) {
					console.log(
						`🔧 [Setup] Adotando instância órfã ${orphan.instanceName} para empresa ${companyName}`,
					);
					instance = await prisma.omniInstance.update({
						where: { id: orphan.id },
						data: { companyId },
					});
				}
			}
		} catch (err) {
			if (isPrismaSchemaError(err)) {
				return NextResponse.json(
					{
						error: 'Schema do banco desatualizado',
						details:
							'Execute as migrations do Prisma para habilitar setup de workflows.',
					},
					{ status: 503 },
				);
			}
			throw err;
		}

		if (!instance) {
			return NextResponse.json(
				{ error: 'Nenhuma instância encontrada. Crie uma instância primeiro.' },
				{ status: 400 },
			);
		}

		if (!instance.zapiInstanceId || !instance.zapiInstanceToken) {
			return NextResponse.json(
				{ error: 'Instância sem credenciais Z-API. Crie uma nova instância.' },
				{ status: 400 },
			);
		}

		// Verificar se já tem workflows criados
		const { searchParams } = new URL(request.url);
		const forceRecreate = searchParams.get('force') === 'true';

		if (
			instance.setupStatus === 'ready' &&
			instance.n8nWorkflowIds &&
			!forceRecreate
		) {
			return NextResponse.json({
				success: true,
				message: 'Workflows já foram criados para esta empresa',
				alreadyExists: true,
				webhookUrl: instance.webhookUrl,
			});
		}

		// Se force=true, deletar workflows e credenciais antigos antes de recriar
		if (forceRecreate) {
			if (instance.n8nWorkflowIds) {
				console.log(`🗑️ [Setup] Deletando workflows antigos: ${companyName}`);
				try {
					const oldWfIds =
						typeof instance.n8nWorkflowIds === 'string'
							? JSON.parse(instance.n8nWorkflowIds)
							: instance.n8nWorkflowIds;
					await deleteCompanyWorkflows(oldWfIds);
				} catch (delErr) {
					console.warn('⚠️ [Setup] Erro ao deletar workflows antigos:', delErr);
				}
			}

			// Deletar credenciais antigas do n8n (salvas em n8nWorkflowIds._credentialIds)
			if (instance.n8nWorkflowIds) {
				try {
					const parsed =
						typeof instance.n8nWorkflowIds === 'string'
							? JSON.parse(instance.n8nWorkflowIds)
							: instance.n8nWorkflowIds;
					const oldCredIds = (parsed as any)?._credentialIds;
					if (oldCredIds && typeof oldCredIds === 'object') {
						console.log(
							`🗑️ [Setup] Deletando credenciais antigas: ${companyName}`,
						);
						await deleteCompanyCredentials(oldCredIds);
					}
				} catch (delErr) {
					console.warn(
						'⚠️ [Setup] Erro ao deletar credenciais antigas:',
						delErr,
					);
				}
			}
		}

		try {
			await prisma.omniInstance.update({
				where: { id: instance.id },
				data: { setupStatus: 'n8n_creating', setupError: null },
			});
		} catch (err) {
			if (isPrismaSchemaError(err)) {
				return NextResponse.json(
					{
						error: 'Schema do banco desatualizado',
						details:
							'Execute as migrations do Prisma para habilitar setup de workflows.',
					},
					{ status: 503 },
				);
			}
			throw err;
		}

		console.log(`📦 [Setup] Criando workflows n8n para: ${companyName}`);

		const appBaseUrl = getAppBaseUrl(request);

		// Mesmo token validado em omni-auth.ts (variável de ambiente OMNICHAT_API_TOKEN)
		const omniApiKey =
			process.env.OMNICHAT_API_TOKEN ?? '';

		try {
			const result = await createWorkflowsForCompany({
				companyName,
				zapiInstanceId: instance.zapiInstanceId,
				zapiInstanceToken: instance.zapiInstanceToken,
				zapiClientToken:
					process.env.ZAPI_SECURITY_TOKEN ||
					process.env.ZAPI_CLIENT_TOKEN ||
					'',
				supabaseUrl:
					process.env.NEXT_PUBLIC_SUPABASE_URL ||
					process.env.SUPABASE_URL ||
					'',
				supabaseKey:
					process.env.SUPABASE_SERVICE_ROLE_KEY ||
					process.env.SUPABASE_KEY ||
					'',
				postgresDirectUrl:
					process.env.DIRECT_URL || process.env.DATABASE_URL || '',
				appWebhookBaseUrl: appBaseUrl,
				omniApiKey,
			});

			// Configurar webhook ZAPI para apontar para o webhook do app
			const zapiWebhookUrl = `${appBaseUrl}/api/omni/webhook`;
			const client = createZapiClient(
				instance.zapiInstanceId,
				instance.zapiInstanceToken,
			);
			try {
				await client.setWebhook(zapiWebhookUrl);
			} catch (webhookErr) {
				console.error('Erro ao configurar webhook ZAPI:', webhookErr);
			}

			try {
				await prisma.omniInstance.update({
					where: { id: instance.id },
					data: {
						n8nFolderId: result.tagId,
						n8nWorkflowIds: {
							...result.workflowIds,
							_credentialIds: result.credentialIds,
						},
						webhookUrl: result.mainWebhookUrl || null,
						setupStatus: 'ready',
						setupError: null,
					},
				});
			} catch (err) {
				if (isPrismaSchemaError(err)) {
					console.warn(
						'⚠️ [Setup] Não foi possível salvar no banco:',
						(err as Error).message,
					);
				} else {
					throw err;
				}
			}

			console.log(
				`🎉 [Setup] Workflows criados com sucesso para: ${companyName}`,
			);

			return NextResponse.json({
				success: true,
				workflowIds: result.workflowIds,
				webhookUrl: result.mainWebhookUrl,
				message: 'Workflows criados e ativados com sucesso!',
			});
		} catch (workflowError) {
			console.error('Erro ao criar workflows:', workflowError);

			try {
				await prisma.omniInstance.update({
					where: { id: instance.id },
					data: {
						setupStatus: 'error',
						setupError:
							workflowError instanceof Error
								? workflowError.message
								: 'Erro ao criar workflows',
					},
				});
			} catch {
				// Schema desatualizado - continuar e retornar erro ao usuário
			}

			return NextResponse.json(
				{
					error: 'Erro ao criar workflows n8n',
					details:
						workflowError instanceof Error
							? workflowError.message
							: 'Erro desconhecido',
				},
				{ status: 500 },
			);
		}
	} catch (error) {
		console.error('Erro no setup de workflows:', error);
		return NextResponse.json(
			{
				error: 'Erro interno',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
