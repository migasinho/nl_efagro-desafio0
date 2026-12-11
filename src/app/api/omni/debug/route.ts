import { type NextRequest, NextResponse } from 'next/server';
import { getOmniUserFromRequest } from '@/lib/omni-auth';
import { getZapiClientForInstance } from '@/lib/omni-instance-resolver';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
	try {
		const userPayload = await getOmniUserFromRequest(request);

		if (!userPayload) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const { client: zapiClient } = await getZapiClientForInstance();

		// Buscar chats da ZAPI
		const zapiChats = await zapiClient.fetchChats();

		// Buscar chats do banco
		const dbChats = await prisma.omniChat.findMany({
			include: {
				contact: true,
			},
		});

		// Buscar status da instância
		const instanceStatus = await zapiClient.getInstanceStatus();

		return NextResponse.json({
			zapi: {
				endpoint: 'https://api.z-api.io',
				instanceId: process.env.ZAPI_INSTANCE_ID,
				chatsCount: zapiChats.length,
				chats: zapiChats.slice(0, 3), // Primeiros 3 para debug
			},
			database: {
				chatsCount: dbChats.length,
				chats: dbChats.slice(0, 3),
			},
			instance: instanceStatus,
		});
	} catch (error: any) {
		return NextResponse.json({
			error: error.message,
			stack: error.stack,
		});
	}
}
