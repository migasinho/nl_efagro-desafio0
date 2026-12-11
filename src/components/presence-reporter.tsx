'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/components/auth-context';
import { toast } from '@/hooks/use-toast';

export function PresenceReporter() {
	const { user } = useAuth();
	const isCheckingSessionRef = useRef<boolean>(false);
	const lastSessionCheckRef = useRef<number>(0);

	useEffect(() => {
		if (!user?.id) {
			return;
		}

		// Verificação de sessão APENAS quando a página volta a ficar visível
		// SEM INTERVALO - apenas event-driven
		const checkSession = async () => {
			// Evita múltiplas verificações simultâneas
			if (isCheckingSessionRef.current) return;

			// Evita verificação se foi feita há menos de 30 segundos
			const checkNow = Date.now();
			if (checkNow - lastSessionCheckRef.current < 30000) return;

			isCheckingSessionRef.current = true;
			lastSessionCheckRef.current = checkNow;

			try {
				const res = await fetch('/api/session/check', { cache: 'no-store' });
				const data = await res.json();
				if (!res.ok || data.blocked) {
					try {
						const reason = data?.reason || 'blocked';
						const message =
							reason === 'forced-logout'
								? 'Seu acesso foi encerrado pelo administrador. Solicite liberação para retornar.'
								: 'Seu horário de uso do sistema terminou. O acesso será liberado no próximo período definido pelo administrador.';
						localStorage.setItem('blockedNotice', message);
					} catch {}
					await fetch('/api/auth/logout', { method: 'POST' });
					window.location.href = '/login';
					return;
				}
				if (data.warning && typeof data.minutesLeft === 'number') {
					toast({
						title: 'Sessão será bloqueada em breve',
						description: `Faltam ${data.minutesLeft} min para o fim do seu horário permitido. Após 5 min do término, o acesso será bloqueado até o próximo dia.`,
					});
				}
			} catch (_) {
				// silencioso
			} finally {
				isCheckingSessionRef.current = false;
			}
		};

		// Verificação inicial única após montagem
		checkSession();

		const handleVisibilityChange = () => {
			if (document.visibilityState === 'visible') {
				// Quando volta a ficar visível, apenas verifica sessão
				checkSession();
			}
		};

		document.addEventListener('visibilitychange', handleVisibilityChange);

		return () => {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		};
	}, [user?.id]);

	return null;
}

export default PresenceReporter;
