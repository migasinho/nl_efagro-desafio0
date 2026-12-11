import { createServer } from 'http';
import next from 'next';
import { Server } from 'socket.io';
import { parse } from 'url';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
interface UserSocket {
	socketId: string;
	userId: string;
	timestamp: Date;
}

app.prepare().then(() => {
	const httpServer = createServer(async (req, res) => {
		try {
			const parsedUrl = parse(req.url!, true);
			await handle(req, res, parsedUrl);
		} catch (err) {
			console.error('Error handling request', err);
			res.statusCode = 500;
			res.end('Internal server error');
		}
	});
	const io = new Server(httpServer, {
		cors: {
			origin: process.env.NEXT_PUBLIC_APP_URL || '*',
			methods: ['GET', 'POST'],
			credentials: true,
		},
		transports: ['websocket', 'polling'],
	});

	// Mapa de usuários online: userId -> socketId
	const usuariosOnline = new Map<string, UserSocket>();

	// Tornar io acessível globalmente para uso nas API routes
	(global as any).io = io;

	io.on('connection', (socket) => {
		console.log('🔌 Cliente conectado:', socket.id);

		// Usuário entra no chat
		socket.on('user:join', (userId: string) => {
			if (!userId) return;

			usuariosOnline.set(userId, {
				socketId: socket.id,
				userId,
				timestamp: new Date(),
			});

			// Entrar na sala do usuário (para mensagens privadas)
			socket.join(`user:${userId}`);

			// Notificar todos sobre status online
			io.emit('status:update', {
				userId,
				status: 'online',
				ultimoAcesso: new Date().toISOString(),
			});

			console.log(`👤 Usuário ${userId} entrou no chat`);
		});

		// Eventos do Omni WhatsApp
		socket.on('omni:join', (userId: string) => {
			if (!userId) return;
			socket.join('omni-updates');
			socket.join(`omni-user:${userId}`);
			console.log(`📱 Usuário ${userId} entrou no Omni`);
		});

		// Nova mensagem enviada
		socket.on(
			'message:send',
			(data: {
				id: string;
				remetenteId: string;
				destinatarioId: string;
				conteudo: string;
				createdAt: string;
				lida: boolean;
			}) => {
				// Enviar para o remetente (confirmação)
				socket.emit('message:received', data);

				// Enviar para o destinatário
				io.to(`user:${data.destinatarioId}`).emit('message:received', data);
			},
		);

		// Usuário digitando
		socket.on(
			'typing:start',
			(data: { userId: string; destinatarioId: string }) => {
				io.to(`user:${data.destinatarioId}`).emit('typing:update', {
					userId: data.userId,
					isTyping: true,
				});
			},
		);

		socket.on(
			'typing:stop',
			(data: { userId: string; destinatarioId: string }) => {
				io.to(`user:${data.destinatarioId}`).emit('typing:update', {
					userId: data.userId,
					isTyping: false,
				});
			},
		);

		// Atualização de status manual
		socket.on('status:change', (data: { userId: string; status: string }) => {
			io.emit('status:update', {
				userId: data.userId,
				status: data.status,
				ultimoAcesso: new Date().toISOString(),
			});
		});

		// Marcar mensagens como lidas
		socket.on(
			'messages:mark-read',
			(data: { remetenteId: string; destinatarioId: string }) => {
				io.to(`user:${data.remetenteId}`).emit('messages:read', {
					userId: data.destinatarioId,
				});
			},
		);

		// Desconexão
		socket.on('disconnect', () => {
			// Encontrar userId pelo socketId
			let disconnectedUserId: string | null = null;

			for (const [userId, userSocket] of usuariosOnline.entries()) {
				if (userSocket.socketId === socket.id) {
					disconnectedUserId = userId;
					usuariosOnline.delete(userId);
					break;
				}
			}

			if (disconnectedUserId) {
				// Notificar que ficou offline
				io.emit('status:update', {
					userId: disconnectedUserId,
					status: 'offline',
					ultimoAcesso: new Date().toISOString(),
				});
			}
		});

		// Erro no socket
		socket.on('error', (error) => {
			console.error('Erro no socket:', error);
		});
	});

	httpServer.once('error', (err) => {
		console.error('❌ Erro no servidor:', err);
		process.exit(1);
	});

	httpServer.listen(port, () => {
		console.log(`
╔════════════════════════════════════════════════════════════╗
║  🚀 Servidor Next.js + Socket.io                          ║
║                                                            ║
║  📍 URL: http://${hostname}:${port}                    ║
║  🔌 Socket.io: Ativo                                      ║
║  🌍 Ambiente: ${dev ? 'Desenvolvimento' : 'Produção'}                          ║
╚════════════════════════════════════════════════════════════╝
    `);
	});
});
