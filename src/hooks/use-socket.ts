'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Importar socket.io-client
let io: any = null;
let _Socket: any = null;

if (typeof window !== 'undefined') {
	try {
		const socketIO = require('socket.io-client');
		io = socketIO.io;
		_Socket = socketIO.Socket;
	} catch (e) {
		console.warn('Socket.io não disponível:', e);
	}
}

interface UseSocketReturn {
	socket: any | null;
	isConnected: boolean;
	error: Error | null;
	emit: (event: string, data: any) => void;
	on: (event: string, callback: (data: any) => void) => void;
	off: (event: string, callback?: (data: any) => void) => void;
}

export function useSocket(userId?: string): UseSocketReturn {
	const socketRef = useRef<any | null>(null);
	const [isConnected, setIsConnected] = useState(false);
	const [error, setError] = useState<Error | null>(null);
	const eventHandlersRef = useRef<Map<string, Set<(data: any) => void>>>(
		new Map(),
	);

	useEffect(() => {
		if (!userId || !io) return;

		const serverUrl =
			process.env.NEXT_PUBLIC_SOCKET_URL ||
			(typeof window !== 'undefined' ? window.location.origin : '');

		const socket = io(serverUrl, {
			path: '/socket.io',
			transports: ['websocket'], // Apenas WebSocket, sem polling HTTP
			reconnection: true,
			reconnectionDelayMax: 5000,
			reconnectionAttempts: Infinity,
			timeout: 20000,
			autoConnect: true,
		});

		socketRef.current = socket;

		socket.on('connect', () => {
			console.log('✅ Socket conectado:', socket.id);
			setIsConnected(true);
			setError(null);
			socket.emit('user:join', userId);
			// Entrar automaticamente na sala de pedidos para receber atualizações em tempo real
			socket.emit('pedidos:join', { userId });
		});

		socket.on('connect_error', (err: any) => {
			console.error('❌ Erro ao conectar socket:', err);
			setIsConnected(false);
			setError(err);
		});

		socket.on('disconnect', (reason: string) => {
			console.log('🔌 Socket desconectado:', reason);
			setIsConnected(false);
			if (reason === 'io server disconnect') {
				// Servidor forçou desconexão, tentar reconectar
				socket.connect();
			}
		});

		socket.on('reconnect', (attemptNumber: number) => {
			console.log('🔄 Socket reconectado após', attemptNumber, 'tentativas');
			setIsConnected(true);
			setError(null);
			socket.emit('user:join', userId);
			// Reentrar na sala de pedidos após reconexão
			socket.emit('pedidos:join', { userId });
		});

		socket.on('reconnect_attempt', (attemptNumber: number) => {
			console.log('🔄 Tentativa de reconexão:', attemptNumber);
		});

		socket.on('reconnect_failed', () => {
			console.error('❌ Falha ao reconectar ao servidor');
			setError(new Error('Falha ao reconectar ao servidor'));
		});

		// Cleanup
		return () => {
			if (socket.connected) {
				socket.disconnect();
			}
			socketRef.current = null;
		};
	}, [userId]);

	// Função para emitir eventos
	const emit = useCallback((event: string, data: any) => {
		if (socketRef.current?.connected) {
			socketRef.current.emit(event, data);
		} else {
			console.warn('Socket não conectado, evento não enviado:', event, data);
		}
	}, []);

	// Função para registrar listeners
	const on = useCallback((event: string, callback: (data: any) => void) => {
		if (!eventHandlersRef.current.has(event)) {
			eventHandlersRef.current.set(event, new Set());
		}
		eventHandlersRef.current.get(event)?.add(callback);

		if (socketRef.current) {
			socketRef.current.on(event, callback);
		}
	}, []);

	// Função para remover listeners
	const off = useCallback((event: string, callback?: (data: any) => void) => {
		if (callback) {
			eventHandlersRef.current.get(event)?.delete(callback);
		} else {
			eventHandlersRef.current.delete(event);
		}

		if (socketRef.current) {
			if (callback) {
				socketRef.current.off(event, callback);
			} else {
				socketRef.current.off(event);
			}
		}
	}, []);

	return {
		socket: socketRef.current,
		isConnected,
		error,
		emit,
		on,
		off,
	};
}
