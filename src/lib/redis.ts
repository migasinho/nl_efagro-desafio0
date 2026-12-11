// lib/redis.ts - Cliente Redis para pub/sub em produção (Vercel)
import { Redis } from '@upstash/redis';

// Singleton do cliente Redis
let redisClient: Redis | null = null;

export function getRedisClient(): Redis | null {
	// Se não estiver em produção ou não tiver as variáveis, retorna null
	if (process.env.NODE_ENV === 'development') {
		return null;
	}

	const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
	const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

	if (!redisUrl || !redisToken) {
		console.warn(
			'⚠️ Variáveis do Redis não configuradas. WebSocket não funcionará em produção.',
		);
		return null;
	}

	if (!redisClient) {
		redisClient = new Redis({
			url: redisUrl,
			token: redisToken,
		});
	}

	return redisClient;
}
