'use client';

import { useEffect, useRef, useState } from 'react';

// Importar socket.io sempre
let io: any = null;

if (typeof window !== 'undefined') {
	try {
		const socketIO = require('socket.io-client');
		io = socketIO.io;
	} catch (_e) {
		console.warn('Socket.io não disponível');
	}
}

interface UseOmniSocketProps {
	userId?: string;
	enabled?: boolean;
}

// Socket singleton global - só cria UMA conexão para toda a aplicação
let globalSocket: any | null = null;
let connectionCount = 0;

// Função para inicializar conexão automaticamente
const initializeSocket = () => {
	if (globalSocket?.connected) {
		return globalSocket;
	}

	if (!io) {
		console.warn('Socket.io não disponível');
		return null;
	}

	console.log('🔌 [Omni] Inicializando conexão Socket.IO...');

	const socketUrl =
		process.env.NEXT_PUBLIC_SOCKET_URL ||
		(typeof window !== 'undefined' ? window.location.origin : '');

	const socketInstance = io(socketUrl, {
		path: '/socket.io',
		transports: ['websocket', 'polling'],
		reconnection: true,
		reconnectionAttempts: Infinity,
		reconnectionDelay: 1000,
		reconnectionDelayMax: 5000,
		autoConnect: true,
	});

	globalSocket = socketInstance;

	socketInstance.on('connect', () => {
		console.log('✅ [Omni] Socket conectado:', socketInstance.id);
	});

	socketInstance.on('disconnect', (reason: any) => {
		console.log('❌ [Omni] Socket desconectado:', reason);
	});

	socketInstance.on('connect_error', (error: any) => {
		console.error('❌ [Omni] Erro de conexão:', error);
	});

	return socketInstance;
};

export function useOmniSocket({
	userId,
	enabled = true,
}: UseOmniSocketProps = {}) {
	const [isConnected, setIsConnected] = useState(false);
	const [transport, setTransport] = useState('N/A');
	const hasJoinedRef = useRef(false);
	const latestUserIdRef = useRef<string | undefined>(userId);

	useEffect(() => {
		if (!enabled || typeof window === 'undefined') {
			setIsConnected(false);
			setTransport('N/A');
			return;
		}

		const socket = initializeSocket();
		if (!socket) {
			setIsConnected(false);
			return;
		}

		connectionCount++;

		const updateTransport = () => {
			const currentTransport = socket.io.engine?.transport?.name ?? 'N/A';
			setTransport(currentTransport);
		};

		const handleConnect = () => {
			console.log('✅ [Omni] Socket conectado via hook:', socket.id);
			setIsConnected(true);
			updateTransport();

			const currentUserId = latestUserIdRef.current;
			if (currentUserId && !hasJoinedRef.current) {
				console.log(
					'📱 [Omni] Entrando na sala omni-updates com userId:',
					currentUserId,
				);
				socket.emit('omni:join', currentUserId);
				hasJoinedRef.current = true;
			}
		};

		const handleDisconnect = () => {
			console.log('🔌 [Omni] Socket desconectado');
			setIsConnected(false);
			setTransport('N/A');
			hasJoinedRef.current = false;
		};

		const handleReconnectError = () => {
			setIsConnected(false);
		};

		socket.on('connect', handleConnect);
		socket.on('disconnect', handleDisconnect);
		socket.io.on('reconnect_attempt', updateTransport);
		socket.io.on('reconnect_error', handleReconnectError);

		if (socket.connected) {
			handleConnect();
		}

		return () => {
			connectionCount--;

			// Avisar que está saindo
			if (latestUserIdRef.current && hasJoinedRef.current) {
				socket.emit('omni:leave', latestUserIdRef.current);
			}

			hasJoinedRef.current = false;

			socket.off('connect', handleConnect);
			socket.off('disconnect', handleDisconnect);
			socket.io.off('reconnect_attempt', updateTransport);
			socket.io.off('reconnect_error', handleReconnectError);

			if (connectionCount <= 0) {
				console.log('🔌 [Omni] Nenhuma instância ativa. Desconectando socket.');
				socket.disconnect();
				globalSocket = null;
				connectionCount = 0;
			}
		};
	}, [enabled]);

	useEffect(() => {
		latestUserIdRef.current = userId;

		if (!userId) {
			hasJoinedRef.current = false;
		}

		if (!enabled) return;

		if (globalSocket?.connected && userId && !hasJoinedRef.current) {
			console.log(
				'📱 [Omni] Entrando na sala omni-updates (update) com userId:',
				userId,
			);
			globalSocket.emit('omni:join', userId);
			hasJoinedRef.current = true;
		}
	}, [enabled, userId]);

	// Funções auxiliares
	const emitTyping = (chatId: string, isTyping: boolean) => {
		if (globalSocket?.connected && isConnected) {
			globalSocket.emit('omni:typing', { chatId, isTyping });
		}
	};

	const emitReadMessages = (chatId: string) => {
		if (globalSocket?.connected && isConnected) {
			globalSocket.emit('omni:read-messages', { chatId });
		}
	};

	return {
		socket: globalSocket,
		isConnected,
		transport,
		emitTyping,
		emitReadMessages,
	};
}
