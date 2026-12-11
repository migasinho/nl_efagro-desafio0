'use client';

import { useCallback, useEffect, useState } from 'react';

interface NotificationState {
	notificacoesPermitidas: boolean;
	contadorNotificacoes: number;
}

// Estado global compartilhado
const globalNotificationState: NotificationState = {
	notificacoesPermitidas: false,
	contadorNotificacoes: 0,
};

// Listeners para mudanças de estado
const listeners = new Set<(state: NotificationState) => void>();

const notifyListeners = () => {
	listeners.forEach((listener) => {
		listener(globalNotificationState);
	});
};

export function useOmniNotifications() {
	const [state, setState] = useState(globalNotificationState);

	// Registrar listener
	useEffect(() => {
		const listener = (newState: NotificationState) => {
			setState(newState);
		};
		listeners.add(listener);

		return () => {
			listeners.delete(listener);
		};
	}, []);

	// Solicitar permissão para notificações
	const solicitarPermissaoNotificacoes = useCallback(async () => {
		if ('Notification' in window && Notification.permission === 'default') {
			const permission = await Notification.requestPermission();
			globalNotificationState.notificacoesPermitidas = permission === 'granted';
		} else if (Notification.permission === 'granted') {
			globalNotificationState.notificacoesPermitidas = true;
		}
		notifyListeners();
	}, []);

	// Enviar notificação do navegador
	const enviarNotificacaoNavegador = useCallback(
		(
			titulo: string,
			mensagem: string,
			chatId: string,
			isChatOpen: boolean = false,
			onNotificationClick?: (chatId: string) => void,
		) => {
			if (!globalNotificationState.notificacoesPermitidas || isChatOpen) {
				return;
			}

			const notification = new Notification(titulo, {
				body: mensagem,
				icon: '/favicon.ico',
				badge: '/favicon.ico',
				tag: chatId,
				requireInteraction: false,
			});

			notification.onclick = () => {
				window.focus();
				if (onNotificationClick) {
					onNotificationClick(chatId);
				}
			};

			// Auto-close após 5 segundos
			setTimeout(() => {
				notification.close();
			}, 5000);
		},
		[],
	);

	// Incrementar contador
	const incrementarContador = useCallback(() => {
		globalNotificationState.contadorNotificacoes += 1;
		notifyListeners();
	}, []);

	// Limpar contador
	const limparContador = useCallback(() => {
		globalNotificationState.contadorNotificacoes = 0;
		notifyListeners();
	}, []);

	// Decrementar contador
	const decrementarContador = useCallback(() => {
		globalNotificationState.contadorNotificacoes = Math.max(
			0,
			globalNotificationState.contadorNotificacoes - 1,
		);
		notifyListeners();
	}, []);

	return {
		notificacoesPermitidas: state.notificacoesPermitidas,
		contadorNotificacoes: state.contadorNotificacoes,
		solicitarPermissaoNotificacoes,
		enviarNotificacaoNavegador,
		incrementarContador,
		limparContador,
		decrementarContador,
	};
}
