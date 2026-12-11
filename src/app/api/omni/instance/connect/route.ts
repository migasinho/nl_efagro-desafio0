import { type NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl } from '@/lib/get-app-url';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForCompany } from '@/lib/omni-instance-resolver';
import { isPrismaSchemaError } from '@/lib/omni-prisma-fallback';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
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
			return NextResponse.json(
				{ error: 'Usuário não vinculado a uma empresa' },
				{ status: 400 },
			);
		}

		const { client: zapiClient, instance: resolvedInstance } =
			await getZapiClientForCompany(companyId);
		const instanceName =
			resolvedInstance?.instanceName ||
			process.env.ZAPI_INSTANCE_ID ||
			'default';
		const webhookUrl = `${getAppBaseUrl(request)}/api/omni/webhook`;

		try {
			// 1. Verificar status atual (resiliente — se Z-API retorna 403/erro, ignora e tenta gerar QR)
			let statusResponse: {
				connected: boolean;
				phoneNumber?: string | null;
				profileName?: string | null;
			} = { connected: false };
			try {
				statusResponse = await zapiClient.getInstanceStatus();
			} catch (statusErr: any) {
				console.warn(
					`⚠️ [ZAPI] Status check falhou (${statusErr.message}) — prosseguindo para QR code`,
				);
			}

			if (statusResponse.connected) {
				// Já está conectada - configurar webhook mesmo assim
				try {
					await zapiClient.setWebhook(webhookUrl);
				} catch {
					// Continua mesmo com erro no webhook
				}

				try {
					await prisma.omniInstance.upsert({
						where: { instanceName },
						update: {
							status: 'connected',
							qrCode: null,
							webhookUrl,
							companyId,
						},
						create: {
							instanceName,
							companyId,
							status: 'connected',
							webhookUrl,
						},
					});
				} catch {
					// Schema desatualizado - ZAPI já configurada, continuar
				}

				return NextResponse.json({
					success: true,
					instanceName,
					status: 'connected',
					webhookUrl,
					instance: {
						phoneNumber: statusResponse.phoneNumber,
						profileName: statusResponse.profileName,
					},
					message: 'Instância ZAPI já está conectada e webhook configurado',
				});
			}

			// 2. Não conectada — tentar restaurar sessão anterior
			console.log(`🔄 [ZAPI] Tentando restaurar sessão para: ${instanceName}`);
			try {
				const restoreResult = await zapiClient.restoreSession();
				if (restoreResult.restored) {
					// Aguardar sessão restabelecer
					await new Promise((resolve) => setTimeout(resolve, 3000));
					const recheckStatus = await zapiClient.getInstanceStatus();
					if (recheckStatus.connected) {
						console.log(`✅ [ZAPI] Sessão restaurada para: ${instanceName}`);
						try {
							await zapiClient.setWebhook(webhookUrl);
						} catch {
							// Silencioso
						}

						try {
							await prisma.omniInstance.upsert({
								where: { instanceName },
								update: {
									status: 'connected',
									qrCode: null,
									webhookUrl,
									companyId,
								},
								create: {
									instanceName,
									companyId,
									status: 'connected',
									webhookUrl,
								},
							});
						} catch {
							// Schema desatualizado
						}

						return NextResponse.json({
							success: true,
							instanceName,
							status: 'connected',
							webhookUrl,
							instance: {
								phoneNumber: recheckStatus.phoneNumber,
								profileName: recheckStatus.profileName,
							},
							message: 'Sessão restaurada com sucesso',
						});
					}
				}
			} catch {
				console.log(`⚠️ [ZAPI] Restore-session falhou, gerando QR code`);
			}

			// 3. Restauração falhou — gerar QR Code com retry
			console.log(`📱 [ZAPI] Gerando QR Code para: ${instanceName}`);
			let qrCode: string | null = null;
			for (let attempt = 1; attempt <= 3; attempt++) {
				qrCode = await zapiClient.getQRCode();
				if (qrCode) {
					console.log(`✅ [ZAPI] QR Code gerado na tentativa ${attempt}`);
					break;
				}
				console.log(
					`⏳ [ZAPI] QR Code null, tentativa ${attempt}/3 — aguardando 4s...`,
				);
				await new Promise((resolve) => setTimeout(resolve, 4000));
			}

			// Configurar webhook
			try {
				await zapiClient.setWebhook(webhookUrl);
			} catch {
				// Silencioso
			}

			try {
				await prisma.omniInstance.upsert({
					where: { instanceName },
					update: {
						status: 'connecting',
						qrCode: qrCode || null,
						webhookUrl,
						companyId,
					},
					create: {
						instanceName,
						companyId,
						status: 'connecting',
						qrCode: qrCode || null,
						webhookUrl,
					},
				});
			} catch {
				// Schema desatualizado
			}

			return NextResponse.json({
				success: true,
				instanceName,
				status: 'connecting',
				qrCode,
				webhookUrl,
				instance: {
					phoneNumber: statusResponse.phoneNumber || null,
					profileName: statusResponse.profileName || null,
				},
				message: qrCode
					? 'Escaneie o QR Code para conectar'
					: 'Não foi possível gerar o QR Code. Tente novamente.',
			});
		} catch (error: any) {
			console.error('Erro ao conectar instância:', error?.message || error);
			return NextResponse.json(
				{
					error: 'Erro ao conectar instância',
					details: error instanceof Error ? error.message : 'Erro desconhecido',
				},
				{ status: 500 },
			);
		}
	} catch (error) {
		console.error('Erro ao conectar instância:', error);
		return NextResponse.json(
			{ error: 'Erro ao conectar instância' },
			{ status: 500 },
		);
	}
}
