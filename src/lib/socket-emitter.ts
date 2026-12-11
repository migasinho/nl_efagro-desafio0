// lib/socket-emitter.ts
// Helper para emitir eventos WebSocket usando Socket.IO via requisição HTTP

// URL do servidor WebSocket standalone
const _WEBSOCKET_SERVER_URL =
	process.env.NEXT_PUBLIC_SOCKET_URL_EMITTER || 'http://localhost:3001';

/**
 * Emite um evento via WebSocket usando Socket.IO
 * Faz requisição HTTP ao servidor WebSocket standalone
 */
export async function emitSocketEvent(
	channel: string,
	event: string,
	data: any,
	targetUserId?: string,
) {
	try {
		const room = targetUserId ? `user:${targetUserId}` : channel;

		const response = await fetch(`https://ws.nextlayer.dev/emit`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				room,
				event,
				data,
			}),
		});

		if (!response.ok) {
			throw new Error(`HTTP ${response.status}: ${response.statusText}`);
		}

		const result = await response.json();
		return result;
	} catch (error: any) {
		console.error('❌ Erro ao emitir evento via Socket.IO:', {
			event,
			room: targetUserId ? `user:${targetUserId}` : channel,
			error: error.message,
		});
	}
}

/**
 * Emite evento para uma sala específica (Socket.io rooms)
 * Faz requisição HTTP ao servidor WebSocket standalone
 * IMPORTANTE: Deve ser awaited em serverless (Vercel) para garantir que o fetch
 * complete antes do runtime encerrar a função.
 */
export async function emitToRoom(room: string, event: string, data: any) {
	try {
		await fetch(`https://ws.nextlayer.dev/emit`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				room,
				event,
				data,
			}),
		});
	} catch (error: any) {
		console.error('❌ Erro ao emitir evento para room via Socket.IO:', {
			room,
			event,
			error: error.message,
		});
	}
}

/**
 * Emite evento para vários usuários (uma sala user:{id} por usuário)
 * Usa Promise.all para paralelizar e garantir await em contextos serverless
 */
export async function emitToUsers(userIds: string[], event: string, data: any) {
	if (userIds.length === 0) return;
	await Promise.all(
		userIds.map((userId) => emitToRoom(`user:${userId}`, event, data)),
	);
}
