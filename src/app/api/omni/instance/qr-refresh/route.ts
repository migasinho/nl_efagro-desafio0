import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';

/**
 * GET /api/omni/instance/qr-refresh
 * Endpoint leve para refresh do QR Code (polling a cada ~12s).
 * Retorna QR code atualizado ou connected=true se já conectou.
 */
export async function GET(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);
		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient } = await getZapiClientForInstance();

		// Verificar se já conectou (resiliente — se Z-API retorna erro, segue para QR)
		try {
			const status = await zapiClient.getInstanceStatus();
			if (status.connected) {
				return NextResponse.json({
					connected: true,
					qrCode: null,
					instance: {
						phoneNumber: status.phoneNumber,
						profileName: status.profileName,
					},
				});
			}
		} catch {
			// Z-API indisponível — continuar tentando buscar QR
		}

		// Buscar QR Code atualizado
		const qrCode = await zapiClient.getQRCode();

		return NextResponse.json({
			connected: false,
			qrCode,
		});
	} catch (error) {
		console.error('Erro ao buscar QR code:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar QR code', connected: false, qrCode: null },
			{ status: 500 },
		);
	}
}
