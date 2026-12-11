'use client';

import { format } from 'date-fns';
import {
	ArrowLeft,
	Bot,
	CheckCircle2,
	Edit2,
	Filter,
	Link as LinkIcon,
	Loader2,
	LogOut,
	MessageSquare,
	Mic,
	MoreVertical,
	Paperclip,
	Phone,
	QrCode,
	RefreshCw,
	RotateCcw,
	Save,
	Search,
	Send,
	SlidersHorizontal,
	Smile,
	Sparkles,
	Square,
	Trash2,
	Upload,
	User,
	Users,
	WifiOff,
	X,
	XCircle,
	Zap,
} from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';
import { useOmniNotifications } from '@/hooks/use-omni-notifications';
import { useOmniSocket } from '@/hooks/use-omni-socket';
import { cn, getLeadStepColor } from '@/lib/utils';
import { useAuth } from './auth-context';
import { ModuleTutorialButton } from './module-tutorial-button';
import { OmniAdvancedFilters } from './omni-advanced-filters';
import { OmniChatItem } from './omni-chat-item';
import { OmniIAConfig } from './omni-ia-config';
import { OmniMessageItem } from './omni-message-item';

interface OmniStats {
	total: number;
	byPeriod: {
		today: number;
		yesterday: number;
		week: number;
		month: number;
	};
	unread: number;
	pinned: number;
	ia: number;
	leadSteps: Record<string, number>;
	attendants: Record<string, { count: number; name: string }>;
}

interface AdvancedFilters {
	timeRange: string | null;
	dateFrom: Date | null;
	dateTo: Date | null;
	leadSteps: string[];
	noLeadStep: boolean;
	attendants: string[];
	hasUnread: boolean;
	isPinned: boolean;
}

interface Chat {
	id: string;
	lastMessage: string | null;
	lastMessageTime: string | Date | null;
	unreadCount: number;
	assignedTo: string | null;
	isPinned: boolean;
	lead_step?: string | null;
	contact: {
		id: string;
		name: string | null;
		pushName: string | null;
		profilePicUrl: string | null;
	};
	user?: {
		id: string;
		nome: string;
	} | null;
}

interface Message {
	id: string;
	sender: string;
	content: string | null;
	mediaUrl: string | null;
	mediaType: string | null;
	fileName: string | null;
	caption: string | null;
	status: string;
	isFromMe: boolean;
	timestamp: string | Date;
}

export function Omni() {
	const { user, isLoading: authLoading } = useAuth();
	const isMobile = useIsMobile();
	const {
		notificacoesPermitidas,
		contadorNotificacoes,
		solicitarPermissaoNotificacoes,
		enviarNotificacaoNavegador,
		incrementarContador,
		limparContador,
		decrementarContador,
	} = useOmniNotifications();

	// Estados
	const [chats, setChats] = useState<Chat[]>([]);
	const [messages, setMessages] = useState<Message[]>([]);
	const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
	const [messageInput, setMessageInput] = useState('');
	const [searchTerm, setSearchTerm] = useState('');
	const [filter, setFilter] = useState<'all' | 'mine' | 'ia'>('all');
	const [isLoadingChats, setIsLoadingChats] = useState(false);
	const [isLoadingMessages, setIsLoadingMessages] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [instanceStatus, setInstanceStatus] = useState<{
		connected: boolean;
		status: string;
		setupStatus?: string;
		setupError?: string;
	} | null>(null);
	const [showQRCode, setShowQRCode] = useState(false);
	const [qrCode, setQRCode] = useState<string | null>(null);
	const [setupStep, setSetupStep] = useState<
		| 'idle'
		| 'creating_instance'
		| 'instance_created'
		| 'connecting'
		| 'qr_code'
		| 'creating_workflows'
		| 'ready'
		| 'error'
	>('idle');
	const [setupError, setSetupError] = useState<string | null>(null);
	const [users, setUsers] = useState<any[]>([]);
	const [isOmniOpen, setIsOmniOpen] = useState(true);
	const [showMobileChatView, setShowMobileChatView] = useState(false);
	const [showMobileFilters, setShowMobileFilters] = useState(false);
	const [showIAConfig, setShowIAConfig] = useState(false);
	const [iaConfigWelcomeBanner, setIaConfigWelcomeBanner] = useState(false);
	const [iaConfigFilledCount, setIaConfigFilledCount] = useState<number | null>(
		null,
	);
	const [showContactModal, setShowContactModal] = useState(false);
	const [isEditingName, setIsEditingName] = useState(false);
	const [editNameValue, setEditNameValue] = useState('');
	const [isUpdatingName, setIsUpdatingName] = useState(false);

	// Estados para filtros avançados
	const [stats, setStats] = useState<OmniStats | null>(null);
	const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
		timeRange: null,
		dateFrom: null,
		dateTo: null,
		leadSteps: [],
		noLeadStep: false,
		attendants: [],
		hasUnread: false,
		isPinned: false,
	});
	const [isLoadingStats, setIsLoadingStats] = useState(false);
	const [showFiltersPanel, setShowFiltersPanel] = useState(true);

	// Estados para gravação de áudio
	const [isRecording, setIsRecording] = useState(false);
	const [recordingTime, setRecordingTime] = useState(0);
	const [audioBlob, setAudioBlob] = useState<Blob | null>(null);

	const messagesEndRef = useRef<HTMLDivElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const searchTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
	const statusPollingRef = useRef<NodeJS.Timeout | null>(null);
	const qrPollingRef = useRef<NodeJS.Timeout | null>(null);
	const setupStepRef = useRef(setupStep);
	useEffect(() => {
		setupStepRef.current = setupStep;
	}, [setupStep]);
	const isReconnectingRef = useRef(false);

	// Socket.IO - seguindo padrão do chat interno
	const { socket, isConnected, emitTyping, emitReadMessages } = useOmniSocket({
		enabled: !!user && isOmniOpen,
		userId: user?.id || undefined,
	});

	// Escutar eventos Socket.IO
	useEffect(() => {
		if (!socket || !user) return;

		const handleNewMessage = (data: any) => {
			// Verificar se a mensagem é para o usuário atual
			const chat = chats.find((c) => c.id === data.chatId);
			const isForCurrentUser =
				chat?.assignedTo === user?.nome || chat?.assignedTo === null;

			// Nova mensagem recebida
			if (data.chatId === selectedChatId) {
				// Ignorar completamente mensagens próprias - o optimistic update já cuida disso
				if (data.message.isFromMe) {
					return;
				}

				// Para mensagens recebidas (não próprias), adicionar normalmente
				setMessages((prev) => {
					// Evitar duplicatas
					const exists = prev.some((m) => m.id === data.message.id);
					if (exists) return prev;
					return [...prev, data.message];
				});
				scrollToBottom();

				// Marcar como lida
				markAsRead(data.chatId);
			} else if (isForCurrentUser && !data.message.isFromMe) {
				// Notificação para mensagens atribuídas ao usuário
				incrementarContador();

				// Buscar nome do contato para a notificação
				const contactName =
					chat?.contact.name ||
					chat?.contact.pushName ||
					chat?.contact.id.split('@')[0] ||
					'Contato';
				const messagePreview =
					data.message.content?.substring(0, 50) +
					(data.message.content && data.message.content.length > 50
						? '...'
						: '');

				enviarNotificacaoNavegador(
					`Nova mensagem de ${contactName}`,
					messagePreview || '[Mídia]',
					data.chatId,
					selectedChatId === data.chatId || !isOmniOpen, // Não notificar se chat aberto OU Omni fechado
					(chatId) => {
						setSelectedChatId(chatId);
						decrementarContador();
					},
				);
			}

			// Atualizar chat na lista
			loadChats();
		};

		const handleChatUpdate = (data: any) => {
			// Chat atualizado
			loadChats();
		};

		const handleMessageStatus = (data: any) => {
			// Status da mensagem atualizado
			setMessages((prev) =>
				prev.map((msg) =>
					msg.id === data.messageId ? { ...msg, status: data.status } : msg,
				),
			);
		};

		const handleInstanceStatus = (data: any) => {
			// Status da instância atualizado
			setInstanceStatus(data);
		};

		const handleTypingUpdate = (data: {
			chatId: string;
			isTyping: boolean;
		}) => {
			// Implementar indicador de digitação no futuro
			console.log('Usuário digitando:', data);
		};

		const handleMessagesRead = (data: { chatId: string }) => {
			// Mensagens marcadas como lidas
			if (data.chatId === selectedChatId) {
				setMessages((prev) => prev.map((msg) => ({ ...msg, status: 'READ' })));
			}
			// Limpar badge de nao lido no chat
			setChats((prev) =>
				prev.map((c) => (c.id === data.chatId ? { ...c, unreadCount: 0 } : c)),
			);
		};

		// Registrar listeners
		socket.on('omni:new-message', handleNewMessage);
		socket.on('omni:chat-update', handleChatUpdate);
		socket.on('omni:message-status', handleMessageStatus);
		socket.on('omni:instance-status', handleInstanceStatus);
		socket.on('omni:typing-update', handleTypingUpdate);
		socket.on('omni:messages-read', handleMessagesRead);

		// Cleanup
		return () => {
			socket.off('omni:new-message', handleNewMessage);
			socket.off('omni:chat-update', handleChatUpdate);
			socket.off('omni:message-status', handleMessageStatus);
			socket.off('omni:instance-status', handleInstanceStatus);
			socket.off('omni:typing-update', handleTypingUpdate);
			socket.off('omni:messages-read', handleMessagesRead);
		};
	}, [socket, user?.id, selectedChatId, chats, isOmniOpen]);

	const selectedChat = chats.find((c) => c.id === selectedChatId);

	// Funções callback (declaradas antes dos useEffects)
	const scrollToBottom = useCallback(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, []);

	const loadChats = useCallback(
		async (forceSync = false, includeStats = false) => {
			if (!user) return;

			setIsLoadingChats(true);
			if (includeStats) setIsLoadingStats(true);

			try {
				// Construir query params com filtros avançados
				const params = new URLSearchParams();
				params.set('filter', filter);
				if (searchTerm) params.set('search', searchTerm);
				if (forceSync) params.set('sync', 'true');
				if (includeStats) params.set('includeStats', 'true');

				// Filtros avançados
				if (advancedFilters.timeRange) {
					params.set('timeRange', advancedFilters.timeRange);
				}
				if (advancedFilters.dateFrom) {
					params.set('dateFrom', advancedFilters.dateFrom.toISOString());
				}
				if (advancedFilters.dateTo) {
					params.set('dateTo', advancedFilters.dateTo.toISOString());
				}
				if (advancedFilters.leadSteps.length > 0) {
					params.set('leadSteps', advancedFilters.leadSteps.join(','));
				}
				if (advancedFilters.noLeadStep) {
					params.set('noLeadStep', 'true');
				}
				if (advancedFilters.attendants.length > 0) {
					params.set('attendants', advancedFilters.attendants.join(','));
				}
				if (advancedFilters.hasUnread) {
					params.set('hasUnread', 'true');
				}
				if (advancedFilters.isPinned) {
					params.set('isPinned', 'true');
				}

				const response = await fetch(`/api/omni/chats?${params.toString()}`, {
					credentials: 'include',
				});

				if (response.ok) {
					const data = await response.json();
					setChats(data.chats || []);

					if (data.stats) {
						setStats(data.stats);
					}

					if (forceSync && data.chats?.length) {
						toast.success(`${data.chats.length} conversas sincronizadas`);
					}
				} else {
					setChats([]);
				}
			} catch (error) {
				console.error('Erro ao carregar chats:', error);
				setChats([]);
				toast.error('Erro ao carregar conversas');
			} finally {
				setIsLoadingChats(false);
				setIsLoadingStats(false);
			}
		},
		[user, filter, searchTerm, advancedFilters],
	);

	// Função para carregar apenas estatísticas
	const loadStats = useCallback(async () => {
		if (!user) return;

		setIsLoadingStats(true);
		try {
			const response = await fetch('/api/omni/chats?includeStats=true', {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				if (data.stats) {
					setStats(data.stats);
				}
			}
		} catch (error) {
			console.error('Erro ao carregar estatísticas:', error);
		} finally {
			setIsLoadingStats(false);
		}
	}, [user]);

	// Função para aplicar filtros avançados
	const applyAdvancedFilters = useCallback(() => {
		loadChats(false, true);
	}, [loadChats]);

	// Função para limpar filtros avançados
	const clearAdvancedFilters = useCallback(() => {
		setAdvancedFilters({
			timeRange: null,
			dateFrom: null,
			dateTo: null,
			leadSteps: [],
			noLeadStep: false,
			attendants: [],
			hasUnread: false,
			isPinned: false,
		});
		// Recarregar chats sem filtros
		setTimeout(() => {
			loadChats(false, true);
		}, 100);
	}, [loadChats]);

	// Contador de filtros avançados ativos
	const activeAdvancedFiltersCount = [
		advancedFilters.timeRange,
		advancedFilters.dateFrom,
		advancedFilters.dateTo,
		advancedFilters.leadSteps.length > 0,
		advancedFilters.noLeadStep,
		advancedFilters.attendants.length > 0,
		advancedFilters.hasUnread,
		advancedFilters.isPinned,
	].filter(Boolean).length;

	const loadMessages = useCallback(
		async (chatId: string) => {
			if (!user) return;

			setIsLoadingMessages(true);
			// NÃO limpar mensagens imediatamente para evitar flash branco

			try {
				const response = await fetch(`/api/omni/messages/${chatId}`, {
					credentials: 'include',
				});

				if (response.ok) {
					const data = await response.json();
					setMessages(data.messages || []);
				} else {
					setMessages([]);
				}
			} catch (error) {
				console.error('Erro ao carregar mensagens:', error);
				// Só limpar em caso de erro se não for o chat atual
				if (selectedChatId === chatId) {
					setMessages([]);
				}
				toast.error('Erro ao carregar mensagens');
			} finally {
				setIsLoadingMessages(false);
			}
		},
		[user, selectedChatId],
	);

	const markAsRead = useCallback(
		async (chatId: string) => {
			if (!user) return;

			// Optimistic update: limpar badge imediatamente no UI
			setChats((prev) =>
				prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c)),
			);

			try {
				await fetch(`/api/omni/messages/${chatId}/mark-read`, {
					method: 'POST',
					credentials: 'include',
				});
			} catch (error) {
				console.error('Erro ao marcar como lida:', error);
			}
		},
		[user],
	);

	// Detectar quando o componente é montado/desmontado
	useEffect(() => {
		setIsOmniOpen(true);

		return () => {
			setIsOmniOpen(false);
		};
	}, []);

	// Carregar dados iniciais (sem searchTerm para evitar duplicação)
	useEffect(() => {
		if (user && !searchTerm) {
			loadChats(false, true); // Carregar com estatísticas na primeira vez
			loadUsers();
			solicitarPermissaoNotificacoes();

			// Verificar status e auto-reconectar se instância existe mas está desconectada
			(async () => {
				const status = await checkInstanceStatus();
				if (
					status &&
					!status.connected &&
					status.status !== 'not_created' &&
					!isReconnectingRef.current
				) {
					isReconnectingRef.current = true;
					try {
						await connectInstance();
					} finally {
						isReconnectingRef.current = false;
					}
				}
			})();

			// Verificar se config IA já foi preenchida
			fetch('/api/ai-business-config')
				.then((r) => (r.ok ? r.json() : null))
				.then((data) => {
					if (!data?.config) return;
					const c = data.config;
					let count = 0;
					if (c.companyDescription) count++;
					if (c.productCategories) count++;
					if (c.greetingMessage) count++;
					if (c.paymentMethod) count++;
					if (c.paymentTerms) count++;
					if (c.localPickupCity) count++;
					if (c.deliveryPolicy) count++;
					if (c.businessLocation) count++;
					if (c.businessHours) count++;
					if (c.marketplaceUrl) count++;
					if (c.exchangePolicy) count++;
					if (c.acceptedFormats) count++;
					if (c.humanTransferPriority) count++;
					if (c.toneOfVoice) count++;
					setIaConfigFilledCount(count);
				})
				.catch(() => {});
		}
	}, [user, filter, loadChats]);

	// Atualizar estatísticas quando filtros avançados mudam
	useEffect(() => {
		if (user && !selectedChatId) {
			loadStats();
		}
	}, [user, selectedChatId, loadStats]);

	// Debounce para busca
	useEffect(() => {
		if (!searchTerm) return; // Não executar se não houver termo de busca

		if (searchTimeoutRef.current) {
			clearTimeout(searchTimeoutRef.current);
		}

		searchTimeoutRef.current = setTimeout(() => {
			if (user) {
				loadChats();
			}
		}, 300);

		return () => {
			if (searchTimeoutRef.current) {
				clearTimeout(searchTimeoutRef.current);
			}
		};
	}, [searchTerm, user, loadChats]);

	// Carregar mensagens quando selecionar chat
	useEffect(() => {
		if (selectedChatId && user) {
			// Limpar mensagens antigas ao trocar de chat para transição mais rápida
			if (messages.length > 0) {
				setMessages([]);
			}

			loadMessages(selectedChatId);
			markAsRead(selectedChatId);
			// Limpar contador de notificações ao abrir o chat
			limparContador();
		}
	}, [selectedChatId, user, loadMessages, markAsRead, limparContador]);

	// Scroll automático
	useEffect(() => {
		scrollToBottom();
	}, [messages, scrollToBottom]);

	const openContactModal = () => {
		const chat = chats.find((c) => c.id === selectedChatId);
		if (chat) {
			setEditNameValue(chat.contact.name || chat.contact.pushName || '');
			setShowContactModal(true);
		}
	};

	const handleSaveName = async () => {
		if (!selectedChatId || !editNameValue.trim()) return;

		setIsUpdatingName(true);
		try {
			const response = await fetch(`/api/omni/contacts/${selectedChatId}`, {
				method: 'PUT',
				credentials: 'include',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					name: editNameValue.trim(),
				}),
			});

			if (response.ok) {
				// Atualizar o chat na lista
				setChats((prevChats) =>
					prevChats.map((chat) =>
						chat.id === selectedChatId
							? {
									...chat,
									contact: {
										...chat.contact,
										name: editNameValue.trim(),
									},
								}
							: chat,
					),
				);
				setIsEditingName(false);
				toast.success('Nome atualizado com sucesso!');
			} else {
				toast.error('Erro ao atualizar nome');
			}
		} catch (error) {
			console.error('Erro ao atualizar nome:', error);
			toast.error('Erro ao atualizar nome');
		} finally {
			setIsUpdatingName(false);
		}
	};

	const sendMessage = useCallback(async () => {
		if (!messageInput.trim() || !selectedChatId || !user) return;

		setIsSending(true);
		const tempMessage = messageInput;
		const optimisticId = `temp-${Date.now()}`;

		// Optimistic update - adicionar mensagem imediatamente
		const optimisticMessage: Message = {
			id: optimisticId,
			sender: user.nome,
			content: tempMessage,
			mediaUrl: null,
			mediaType: null,
			fileName: null,
			caption: null,
			status: 'PENDING',
			isFromMe: true,
			timestamp: new Date().toISOString(),
		};

		setMessages((prev) => [...prev, optimisticMessage]);
		setMessageInput(''); // Limpar input imediatamente
		scrollToBottom();

		try {
			const response = await fetch(
				`/api/omni/messages/${selectedChatId}/send`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					credentials: 'include',
					body: JSON.stringify({ message: tempMessage }),
				},
			);

			if (response.ok) {
				const data = await response.json();

				// Substituir mensagem otimista pela real
				setMessages((prev) =>
					prev.map((m) => (m.id === optimisticId ? data.message : m)),
				);

				scrollToBottom();
			} else {
				throw new Error('Erro ao enviar mensagem');
			}
		} catch (error) {
			console.error('Erro ao enviar mensagem:', error);

			// Remover mensagem otimista e restaurar input
			setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
			setMessageInput(tempMessage);
			toast.error('Erro ao enviar mensagem');
		} finally {
			setIsSending(false);
		}
	}, [messageInput, selectedChatId, user, scrollToBottom]);

	const sendMedia = useCallback(
		async (file: File) => {
			if (!selectedChatId || !user) return;

			setIsSending(true);
			const optimisticId = `temp-media-${Date.now()}`;

			// Optimistic update para mídia
			const optimisticMessage: Message = {
				id: optimisticId,
				sender: user.nome,
				content: null,
				mediaUrl: URL.createObjectURL(file), // Preview local
				mediaType: file.type.split('/')[0],
				fileName: file.name,
				caption: null,
				status: 'PENDING',
				isFromMe: true,
				timestamp: new Date().toISOString(),
			};

			setMessages((prev) => [...prev, optimisticMessage]);
			scrollToBottom();

			try {
				const formData = new FormData();
				formData.append('file', file);

				const response = await fetch(
					`/api/omni/messages/${selectedChatId}/send-media`,
					{
						method: 'POST',
						credentials: 'include',
						body: formData,
					},
				);

				if (response.ok) {
					const data = await response.json();

					// Substituir mensagem otimista pela real
					setMessages((prev) =>
						prev.map((m) => {
							if (m.id === optimisticId) {
								// Revogar URL local
								if (m.mediaUrl) URL.revokeObjectURL(m.mediaUrl);
								return data.message;
							}
							return m;
						}),
					);

					scrollToBottom();
					toast.success('Mídia enviada com sucesso');
				} else {
					throw new Error('Erro ao enviar mídia');
				}
			} catch (error) {
				console.error('Erro ao enviar mídia:', error);

				// Remover mensagem otimista e limpar URL
				setMessages((prev) => {
					const msg = prev.find((m) => m.id === optimisticId);
					if (msg?.mediaUrl) URL.revokeObjectURL(msg.mediaUrl);
					return prev.filter((m) => m.id !== optimisticId);
				});

				toast.error('Erro ao enviar mídia');
			} finally {
				setIsSending(false);
			}
		},
		[selectedChatId, user, scrollToBottom],
	);

	const transferChat = async (userId: string | null) => {
		if (!selectedChatId || !user) return;

		try {
			const response = await fetch(
				`/api/omni/chats/${selectedChatId}/transfer`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					credentials: 'include',
					body: JSON.stringify({ userId }),
				},
			);

			if (response.ok) {
				toast.success('Chat transferido com sucesso');
				loadChats();
			} else {
				throw new Error('Erro ao transferir chat');
			}
		} catch (error) {
			console.error('Erro ao transferir chat:', error);
			toast.error('Erro ao transferir chat');
		}
	};

	const transferAllToIA = async () => {
		if (!user) return;

		try {
			const response = await fetch('/api/omni/chats/transfer-all', {
				method: 'POST',
				credentials: 'include',
			});

			if (response.ok) {
				toast.success('Todos os chats transferidos para IA');
				loadChats();
			}
		} catch (error) {
			console.error('Erro ao transferir chats:', error);
			toast.error('Erro ao transferir chats');
		}
	};

	const stopAllPolling = () => {
		if (statusPollingRef.current) {
			clearInterval(statusPollingRef.current);
			statusPollingRef.current = null;
		}
		if (qrPollingRef.current) {
			clearInterval(qrPollingRef.current);
			qrPollingRef.current = null;
		}
	};

	const startQRPolling = () => {
		// Limpar polling anterior
		if (qrPollingRef.current) {
			clearInterval(qrPollingRef.current);
		}

		// Refresh QR code a cada 12s (Z-API invalida QR a cada ~20s)
		qrPollingRef.current = setInterval(async () => {
			try {
				const res = await fetch('/api/omni/instance/qr-refresh', {
					credentials: 'include',
				});
				if (res.ok) {
					const data = await res.json();
					if (data.connected) {
						// Usuário escaneou o QR — parar polling
						stopAllPolling();
						setShowQRCode(false);
						setQRCode(null);
						setInstanceStatus({
							connected: true,
							status: 'connected',
						});
						// Avançar para workflows automaticamente (backend é idempotente)
						setupWorkflows();
						return;
					}
					if (data.qrCode) {
						setQRCode(data.qrCode);
					}
				}
			} catch {
				// Silencioso
			}
		}, 12000);

		// Auto-stop após 3 minutos
		setTimeout(() => {
			if (qrPollingRef.current) {
				clearInterval(qrPollingRef.current);
				qrPollingRef.current = null;
			}
		}, 180000);
	};

	const checkInstanceStatus = async (): Promise<{
		connected: boolean;
		status: string;
		setupStatus?: string;
		setupError?: string;
	} | null> => {
		if (!user) return null;

		try {
			const response = await fetch('/api/omni/instance/status', {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				const newStatus = {
					connected: data.connected,
					status: data.status,
					setupStatus: data.setupStatus,
					setupError: data.setupError,
				};
				setInstanceStatus(newStatus);

				// Se conectado e workflows ainda não foram criados, mostrar badge (não auto-trigger aqui para evitar loops)
				// O auto-trigger acontece no QR polling quando detecta conexão

				// Se conectou, fechar QR code e parar polling
				if (data.connected && showQRCode) {
					stopAllPolling();
					setShowQRCode(false);
					setQRCode(null);
				}

				return newStatus;
			}
		} catch (error) {
			// Silencioso
		}
		return null;
	};

	const createAndConnectInstance = async () => {
		if (!user) return;

		setSetupStep('creating_instance');
		setSetupError(null);

		try {
			// 1. Criar instância Z-API
			const createResponse = await fetch('/api/omni/instance/create', {
				method: 'POST',
				credentials: 'include',
			});

			if (!createResponse.ok) {
				const errorData = await createResponse.json();
				throw new Error(errorData.error || 'Erro ao criar instância');
			}

			const createData = await createResponse.json();

			if (createData.alreadyExists) {
				// Instância já existe, ir direto para conectar
				toast.info('Instância já existe! Conectando...');
				await connectInstance();
			} else {
				// Instância criada — mostrar sucesso e auto-avançar para conectar
				setInstanceStatus({
					connected: false,
					status: 'disconnected',
					setupStatus: 'zapi_created',
				});
				setSetupStep('instance_created');
				setShowQRCode(true);
				toast.success('Instância criada com sucesso!');
				// Auto-avançar para conexão após 1.5s
				setTimeout(() => {
					if (setupStepRef.current === 'instance_created') {
						connectInstance();
					}
				}, 1500);
			}
		} catch (error) {
			console.error('Erro ao criar instância:', error);
			setSetupError(
				error instanceof Error ? error.message : 'Erro desconhecido',
			);
			setSetupStep('error');
			toast.error('Erro ao criar instância');
		}
	};

	const connectInstance = async () => {
		if (!user) return;

		setSetupStep('connecting');
		setSetupError(null);

		try {
			const response = await fetch('/api/omni/instance/connect', {
				method: 'POST',
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();

				if (data.qrCode) {
					setQRCode(data.qrCode);
					setShowQRCode(true);
					setSetupStep('qr_code');

					setInstanceStatus({
						connected: false,
						status: 'connecting',
					});

					toast.success(data.message || 'Escaneie o QR Code para conectar');

					// Poll status a cada 5s e refresh QR a cada 12s
					stopAllPolling();
					statusPollingRef.current = setInterval(async () => {
						await checkInstanceStatus();
					}, 5000);
					setTimeout(() => {
						if (statusPollingRef.current) {
							clearInterval(statusPollingRef.current);
							statusPollingRef.current = null;
						}
					}, 180000);
					startQRPolling();
				} else if (data.status === 'connected') {
					setInstanceStatus({
						connected: true,
						status: 'connected',
					});
					setSetupStep('idle');
					toast.success('WhatsApp já está conectado!');
				} else {
					// Sem QR e sem connected — tentar novamente
					setSetupStep('error');
					setSetupError(data.message || 'Não foi possível gerar o QR Code');
					toast.error(data.message || 'Não foi possível gerar o QR Code');
				}
			} else {
				const errorData = await response.json();
				setSetupStep('error');
				setSetupError(
					errorData.details || errorData.error || 'Erro ao conectar instância',
				);
				toast.error(errorData.error || 'Erro ao conectar instância');
			}
		} catch (error) {
			setSetupStep('error');
			setSetupError('Erro ao conectar instância');
			toast.error('Erro ao conectar instância');
		}
	};

	const setupWorkflows = async () => {
		if (!user) return;

		setSetupStep('creating_workflows');

		try {
			const response = await fetch('/api/omni/instance/setup-workflows', {
				method: 'POST',
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setSetupStep('ready');

				if (data.alreadyExists) {
					toast.info('IA já está configurada!');
				} else {
					toast.success('IA configurada!', {
						description: 'Próximo passo: configure as regras do seu negócio',
						duration: 5000,
					});
				}

				// Recarregar status
				await checkInstanceStatus();

				// Abrir aba de Configuração da IA com banner explicativo
				setTimeout(() => {
					setSetupStep('idle');
					loadChats(false, true);
					setSelectedChatId(null);
					setIaConfigWelcomeBanner(true);
					setShowIAConfig(true);
				}, 1500);
			} else {
				const errorData = await response.json();
				throw new Error(
					errorData.details || errorData.error || 'Erro ao criar workflows',
				);
			}
		} catch (error) {
			console.error('Erro ao criar workflows:', error);
			setSetupError(
				error instanceof Error ? error.message : 'Erro desconhecido',
			);
			setSetupStep('error');
			toast.error('Erro ao configurar IA');
		}
	};

	const recreateWorkflows = async () => {
		if (!user) return;

		setSetupStep('creating_workflows');

		try {
			const response = await fetch(
				'/api/omni/instance/setup-workflows?force=true',
				{
					method: 'POST',
					credentials: 'include',
				},
			);

			if (response.ok) {
				setSetupStep('ready');
				toast.success('IA recriada!', {
					description: 'Próximo passo: configure as regras do seu negócio',
					duration: 5000,
				});
				await checkInstanceStatus();
				setTimeout(() => {
					setSetupStep('idle');
					loadChats(false, true);
					setSelectedChatId(null);
					setIaConfigWelcomeBanner(true);
					setShowIAConfig(true);
				}, 1500);
			} else {
				const errorData = await response.json();
				throw new Error(
					errorData.details || errorData.error || 'Erro ao recriar workflows',
				);
			}
		} catch (error) {
			console.error('Erro ao recriar workflows:', error);
			setSetupError(
				error instanceof Error ? error.message : 'Erro desconhecido',
			);
			setSetupStep('error');
			toast.error('Erro ao recriar IA');
		}
	};

	const loadUsers = async () => {
		if (!user) return;

		try {
			const response = await fetch('/api/omni/auth/users', {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setUsers(data.users);
			}
		} catch (error) {
			console.error('Erro ao carregar usuários:', error);
		}
	};

	const handleLogout = async () => {
		try {
			await fetch('/api/auth/logout', {
				method: 'POST',
				credentials: 'include',
			});
			window.location.href = '/login';
		} catch (error) {
			console.error('Erro ao fazer logout:', error);
		}
	};

	const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			sendMedia(file);
		}
	};

	// Funções de gravação de áudio
	const startRecording = useCallback(async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

			// Tentar usar webm/opus primeiro (melhor compatibilidade), fallback para outros formatos
			const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
				? 'audio/webm;codecs=opus'
				: MediaRecorder.isTypeSupported('audio/webm')
					? 'audio/webm'
					: MediaRecorder.isTypeSupported('audio/mp4')
						? 'audio/mp4'
						: 'audio/ogg';

			const mediaRecorder = new MediaRecorder(stream, { mimeType });
			mediaRecorderRef.current = mediaRecorder;
			audioChunksRef.current = [];

			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
				}
			};

			mediaRecorder.onstop = () => {
				const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
				setAudioBlob(audioBlob);

				// Parar todas as tracks do stream
				stream.getTracks().forEach((track) => track.stop());
			};

			mediaRecorder.start(100); // Coletar dados a cada 100ms
			setIsRecording(true);
			setRecordingTime(0);

			// Timer para mostrar tempo de gravação
			recordingTimerRef.current = setInterval(() => {
				setRecordingTime((prev) => prev + 1);
			}, 1000);

			toast.success('Gravação iniciada');
		} catch (error) {
			console.error('Erro ao iniciar gravação:', error);
			toast.error('Erro ao acessar microfone. Verifique as permissões.');
		}
	}, []);

	const stopRecording = useCallback(() => {
		if (mediaRecorderRef.current && isRecording) {
			mediaRecorderRef.current.stop();
			setIsRecording(false);

			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
				recordingTimerRef.current = null;
			}
		}
	}, [isRecording]);

	const cancelRecording = useCallback(() => {
		if (mediaRecorderRef.current) {
			// Parar o stream antes de cancelar
			if (mediaRecorderRef.current.stream) {
				mediaRecorderRef.current.stream
					.getTracks()
					.forEach((track) => track.stop());
			}

			if (isRecording) {
				mediaRecorderRef.current.stop();
			}
		}

		setIsRecording(false);
		setAudioBlob(null);
		setRecordingTime(0);
		audioChunksRef.current = [];

		if (recordingTimerRef.current) {
			clearInterval(recordingTimerRef.current);
			recordingTimerRef.current = null;
		}

		toast.info('Gravação cancelada');
	}, [isRecording]);

	const sendAudioRecording = useCallback(async () => {
		if (!audioBlob || !selectedChatId || !user) return;

		setIsSending(true);

		try {
			// Determinar extensão baseada no mimeType
			const mimeType = audioBlob.type;
			let extension = 'webm';
			if (mimeType.includes('mp4')) extension = 'm4a';
			else if (mimeType.includes('ogg')) extension = 'ogg';
			else if (mimeType.includes('mpeg')) extension = 'mp3';

			// Criar arquivo a partir do blob
			const audioFile = new File(
				[audioBlob],
				`audio_${Date.now()}.${extension}`,
				{ type: mimeType },
			);

			// Enviar usando a função sendMedia existente
			await sendMedia(audioFile);

			// Limpar estado do áudio
			setAudioBlob(null);
			setRecordingTime(0);
		} catch (error) {
			console.error('Erro ao enviar áudio:', error);
			toast.error('Erro ao enviar áudio');
		} finally {
			setIsSending(false);
		}
	}, [audioBlob, selectedChatId, user, sendMedia]);

	// Formatar tempo de gravação (MM:SS)
	const formatRecordingTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	};

	// Limpar gravação ao trocar de chat
	useEffect(() => {
		return () => {
			if (recordingTimerRef.current) {
				clearInterval(recordingTimerRef.current);
			}
			if (mediaRecorderRef.current && isRecording) {
				mediaRecorderRef.current.stream
					?.getTracks()
					.forEach((track) => track.stop());
			}
		};
	}, [selectedChatId]);

	// Handlers mobile
	const handleSelectChat = useCallback(
		(chatId: string) => {
			setSelectedChatId(chatId);
			setShowIAConfig(false);
			if (isMobile) {
				setShowMobileChatView(true);
			}
		},
		[isMobile],
	);

	const handleBackToList = useCallback(() => {
		setShowMobileChatView(false);
	}, []);

	if (authLoading) {
		return (
			<div className="h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-lime-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
				<div className="flex flex-col items-center gap-4 animate-omni-fade-in-up">
					<div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-lime-600 rounded-2xl flex items-center justify-center shadow-xl shadow-emerald-500/30">
						<MessageSquare className="w-8 h-8 text-white" />
					</div>
					<Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
				</div>
			</div>
		);
	}

	if (!user) {
		return (
			<div className="h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-lime-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
				<div className="text-center animate-omni-fade-in-up">
					<div className="w-32 h-32 mx-auto mb-6">
						<Image
							src="/images/omini-logo.png"
							alt="OmniResposta Logo"
							width={128}
							height={128}
							className="w-full h-full object-contain drop-shadow-lg"
						/>
					</div>
					<h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
						OmniResposta
					</h1>
					<p className="text-gray-500 dark:text-gray-400 mb-6">
						Faça login para acessar o chat
					</p>
					<Button
						onClick={() => (window.location.href = '/login')}
						className="bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 rounded-xl px-6 shadow-lg shadow-emerald-500/25"
					>
						Fazer Login
					</Button>
				</div>
			</div>
		);
	}

	const isAssignedToOther =
		!!selectedChat?.assignedTo && selectedChat.assignedTo !== user?.nome;

	return (
		<div className="h-[100dvh] bg-gray-50 dark:bg-gray-950 flex flex-col overflow-hidden">
			{/* ===== HEADER COMPACTO ===== */}
			<div className="h-14 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/60 dark:border-gray-800/60 px-3 md:px-5 flex items-center justify-between shrink-0 z-20">
				<div className="flex items-center gap-2.5">
					<div className="w-8 h-8 md:w-9 md:h-9">
						<Image
							src="/images/omini-logo.png"
							alt="OmniResposta"
							width={36}
							height={36}
							className="w-full h-full object-contain"
						/>
					</div>
					<div className="flex items-center gap-2">
						<h1 className="text-sm md:text-base font-bold text-gray-900 dark:text-gray-100">
							OmniResposta
						</h1>
						{/* Status dot */}
						<div
							className={cn(
								'w-2 h-2 rounded-full shrink-0',
								isConnected && instanceStatus?.connected
									? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
									: instanceStatus && !instanceStatus.connected
										? 'bg-red-400 shadow-sm shadow-red-400/50 cursor-pointer'
										: 'bg-gray-300',
							)}
							onClick={() => {
								if (instanceStatus && !instanceStatus.connected) {
									if (instanceStatus.status === 'not_created')
										createAndConnectInstance();
									else connectInstance();
								}
							}}
						/>
						{contadorNotificacoes > 0 && (
							<span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-1.5 text-[10px] font-bold text-white animate-omni-badge-pop">
								{contadorNotificacoes > 9 ? '9+' : contadorNotificacoes}
							</span>
						)}
					</div>
				</div>

				<div className="flex items-center gap-1">
					{/* Botão Configurar IA */}
					{instanceStatus?.connected && (
						<button
							onClick={() => {
								setShowIAConfig(!showIAConfig);
								if (!showIAConfig) setSelectedChatId(null);
							}}
							className={cn(
								'relative flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all duration-200',
								showIAConfig
									? 'bg-gradient-to-r from-emerald-600 to-emerald-600 text-white shadow-md shadow-emerald-500/25'
									: iaConfigFilledCount !== null && iaConfigFilledCount < 3
										? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/70 ring-1 ring-emerald-300 dark:ring-emerald-700'
										: 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950',
							)}
						>
							<Sparkles className="w-3.5 h-3.5" />
							{!isMobile &&
								(iaConfigFilledCount !== null && iaConfigFilledCount < 3
									? 'Configurar IA'
									: 'Configurações IA')}
							{iaConfigFilledCount !== null && iaConfigFilledCount < 3 && (
								<span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shadow-sm animate-pulse">
									!
								</span>
							)}
						</button>
					)}
					{/* Configurar IA workflow badge - desktop only */}
					{!isMobile &&
						instanceStatus?.connected &&
						instanceStatus?.setupStatus &&
						instanceStatus.setupStatus !== 'ready' &&
						instanceStatus.setupStatus !== 'n8n_creating' && (
							<Button
								variant="ghost"
								size="sm"
								className="text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg h-8"
								onClick={() => setupWorkflows()}
							>
								<Bot className="w-3.5 h-3.5 mr-1" />
								Ativar Workflow
							</Button>
						)}
					{/* Desconectado badge */}
					{!isMobile && instanceStatus && !instanceStatus.connected && (
						<Button
							variant="ghost"
							size="sm"
							className="text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950 rounded-lg h-8"
							onClick={() => {
								if (instanceStatus.status === 'not_created')
									createAndConnectInstance();
								else connectInstance();
							}}
						>
							<WifiOff className="w-3.5 h-3.5 mr-1" />
							Reconectar
						</Button>
					)}

					<ModuleTutorialButton moduleId="omni" />
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								data-tutorial="omni-menu"
								variant="ghost"
								size="sm"
								className="h-8 gap-1.5 rounded-lg"
							>
								<div className="w-6 h-6 bg-gradient-to-br from-emerald-500 to-lime-600 rounded-full flex items-center justify-center">
									<span className="text-[10px] font-bold text-white">
										{user.nome.charAt(0).toUpperCase()}
									</span>
								</div>
								<span className="hidden md:inline text-xs font-medium">
									{user.nome}
								</span>
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuLabel className="text-xs">
								{user.nome}
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							{isMobile && instanceStatus && !instanceStatus.connected && (
								<DropdownMenuItem
									onClick={() => {
										if (instanceStatus.status === 'not_created')
											createAndConnectInstance();
										else connectInstance();
									}}
								>
									<WifiOff className="w-4 h-4 mr-2 text-red-500" />
									Reconectar WhatsApp
								</DropdownMenuItem>
							)}
							<DropdownMenuItem onClick={transferAllToIA}>
								<Bot className="w-4 h-4 mr-2" />
								Transferir todos para IA
							</DropdownMenuItem>
							<DropdownMenuItem onClick={recreateWorkflows}>
								<RefreshCw className="w-4 h-4 mr-2" />
								Recriar IA
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem onClick={handleLogout}>
								<LogOut className="w-4 h-4 mr-2" />
								Sair
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>

			{/* ===== CONTEUDO PRINCIPAL ===== */}
			<div className="flex-1 flex overflow-hidden">
				{/* ===== SIDEBAR — LISTA DE CONVERSAS ===== */}
				<div
					data-tutorial="omni-conversas"
					className={cn(
						'bg-white dark:bg-gray-900 border-r border-gray-200/50 dark:border-gray-800/50 flex flex-col shrink-0',
						isMobile
							? showMobileChatView
								? 'hidden'
								: 'w-full'
							: 'w-80 lg:w-96',
					)}
				>
					{/* Header Sidebar */}
					<div className="p-3 md:p-4 space-y-3 border-b border-gray-100 dark:border-gray-800/50 shrink-0">
						{/* Titulo + Acoes */}
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2.5">
								<div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-lime-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
									<MessageSquare className="w-4.5 h-4.5 text-white" />
								</div>
								<div>
									<h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
										Conversas
										{contadorNotificacoes > 0 && (
											<span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-1 text-[9px] font-bold text-white animate-omni-badge-pop">
												{contadorNotificacoes > 9 ? '9+' : contadorNotificacoes}
											</span>
										)}
									</h2>
									<p className="text-[11px] text-gray-400 dark:text-gray-500">
										{chats.length} conversa{chats.length !== 1 ? 's' : ''}
									</p>
								</div>
							</div>
							<div className="flex items-center gap-0.5">
								{/* Filtros avancados - mobile abre Sheet */}
								{isMobile && (
									<button
										className={cn(
											'w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:bg-emerald-50 dark:hover:bg-emerald-900/30 active:scale-95 relative',
											activeAdvancedFiltersCount > 0 && 'text-emerald-600',
										)}
										onClick={() => setShowMobileFilters(true)}
									>
										<SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
										{activeAdvancedFiltersCount > 0 && (
											<span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-emerald-600 rounded-full text-[8px] text-white flex items-center justify-center font-bold">
												{activeAdvancedFiltersCount}
											</span>
										)}
									</button>
								)}
								<button
									className="w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:bg-emerald-50 dark:hover:bg-emerald-900/30 active:scale-95"
									onClick={() => loadChats(true)}
									disabled={isLoadingChats}
									title="Sincronizar"
								>
									<RotateCcw
										className={cn(
											'w-4 h-4 text-emerald-600 dark:text-emerald-400',
											isLoadingChats && 'animate-spin',
										)}
									/>
								</button>
							</div>
						</div>

						{/* Busca */}
						<div className="relative">
							<Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
							<Input
								placeholder="Buscar conversas..."
								className="pl-9 h-9 bg-gray-50/80 dark:bg-gray-800/80 border-gray-200/80 dark:border-gray-700/80 rounded-xl text-sm"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
							{searchTerm && (
								<button
									className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
									onClick={() => setSearchTerm('')}
								>
									<X className="w-3 h-3 text-gray-400" />
								</button>
							)}
						</div>

						{/* Filtros basicos */}
						<div className="flex gap-1 p-1 bg-gray-100/80 dark:bg-gray-800/80 rounded-xl">
							{(['all', 'mine', 'ia'] as const).map((f) => {
								const isActive = filter === f;
								const icons = { all: MessageSquare, mine: User, ia: Bot };
								const labels = { all: 'Todas', mine: 'Minhas', ia: 'IA' };
								const Icon = icons[f];
								return (
									<button
										key={f}
										className={cn(
											'flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all duration-200',
											isActive
												? 'bg-gradient-to-r from-emerald-600 to-lime-600 text-white shadow-md shadow-emerald-500/25'
												: 'text-gray-500 dark:text-gray-400 hover:bg-white/80 dark:hover:bg-gray-700/80',
										)}
										onClick={() => setFilter(f)}
									>
										<Icon className="w-3.5 h-3.5" />
										{labels[f]}
									</button>
								);
							})}
						</div>

						{/* Indicador de filtros avancados ativos */}
						{activeAdvancedFiltersCount > 0 && (
							<div className="flex items-center justify-between px-3 py-2 bg-emerald-50/80 dark:bg-emerald-900/20 rounded-xl border border-emerald-200/50 dark:border-emerald-800/50">
								<div className="flex items-center gap-1.5">
									<Filter className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
									<span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
										{activeAdvancedFiltersCount} filtro
										{activeAdvancedFiltersCount > 1 ? 's' : ''}
									</span>
								</div>
								<button
									className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200 transition-colors"
									onClick={clearAdvancedFilters}
								>
									Limpar
								</button>
							</div>
						)}
					</div>

					{/* Lista de Conversas */}
					<div className="flex-1 overflow-y-auto overscroll-contain">
						{isLoadingChats && chats.length === 0 ? (
							<div className="space-y-0.5 p-1">
								{[...Array(8)].map((_, i) => (
									<div key={i} className="p-3 flex items-center gap-3">
										<Skeleton className="w-11 h-11 rounded-full shrink-0" />
										<div className="flex-1 space-y-2">
											<Skeleton className="h-3.5 w-3/4" />
											<Skeleton className="h-3 w-1/2" />
										</div>
									</div>
								))}
							</div>
						) : chats.length === 0 ? (
							<div className="flex flex-col items-center justify-center p-8 text-center animate-omni-fade-in-up">
								<div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mb-3">
									<MessageSquare className="w-7 h-7 text-gray-300 dark:text-gray-600" />
								</div>
								<p className="text-sm font-medium text-gray-400 dark:text-gray-500">
									Nenhuma conversa encontrada
								</p>
							</div>
						) : (
							<div>
								{chats.map((chat, index) => (
									<div
										key={chat.id}
										className="animate-omni-fade-in-up"
										style={{ animationDelay: `${Math.min(index * 15, 150)}ms` }}
									>
										<OmniChatItem
											chat={chat}
											isSelected={selectedChatId === chat.id}
											onClick={() => handleSelectChat(chat.id)}
										/>
									</div>
								))}
								{isLoadingChats && (
									<div className="flex items-center justify-center py-3">
										<Loader2 className="w-4 h-4 animate-spin text-emerald-500 opacity-60" />
									</div>
								)}
							</div>
						)}
					</div>
				</div>

				{/* ===== AREA PRINCIPAL ===== */}
				<div
					className={cn(
						'flex-1 flex flex-col bg-gray-50 dark:bg-gray-900/50 min-w-0',
						isMobile
							? showMobileChatView || showIAConfig
								? 'w-full'
								: 'hidden'
							: '',
					)}
				>
					{showIAConfig ? (
						<OmniIAConfig
							onClose={() => {
								setShowIAConfig(false);
								setIaConfigWelcomeBanner(false);
							}}
							onConfigLoaded={setIaConfigFilledCount}
							showWelcomeBanner={iaConfigWelcomeBanner}
						/>
					) : selectedChat ? (
						<div
							className={cn(
								'flex flex-col h-full w-full',
								isMobile && 'animate-omni-slide-in-right',
							)}
						>
							{/* Header do Chat */}
							<div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-b border-gray-200/60 dark:border-gray-800/60 px-3 md:px-4 py-2.5 flex items-center justify-between shrink-0 z-10">
								<div className="flex items-center gap-2 min-w-0">
									{/* Botao voltar - mobile */}
									{isMobile && (
										<button
											onClick={handleBackToList}
											className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 -ml-1"
										>
											<ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
										</button>
									)}
									<button
										onClick={openContactModal}
										className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
									>
										{selectedChat.contact.profilePicUrl ? (
											<div className="relative shrink-0">
												<Image
													src={selectedChat.contact.profilePicUrl}
													alt={
														selectedChat.contact.name ||
														selectedChat.contact.pushName ||
														'Contato'
													}
													width={40}
													height={40}
													className="w-10 h-10 rounded-full object-cover ring-2 ring-white dark:ring-gray-900"
													unoptimized={selectedChat.contact.profilePicUrl?.includes(
														'whatsapp.net',
													)}
												/>
											</div>
										) : (
											<div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-lime-600 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-gray-900 shrink-0">
												<span className="text-white font-bold text-sm">
													{(
														selectedChat.contact.name ||
														selectedChat.contact.pushName ||
														'C'
													)
														.charAt(0)
														.toUpperCase()}
												</span>
											</div>
										)}
										<div className="text-left min-w-0">
											<h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
												{selectedChat.contact.name ||
													selectedChat.contact.pushName ||
													'Sem nome'}
											</h3>
											<div className="flex items-center gap-1.5">
												<p className="text-xs text-gray-400 dark:text-gray-500 truncate">
													{selectedChat.contact.id.split('@')[0]}
												</p>
												{selectedChat.lead_step && (
													<span
														className={`${getLeadStepColor(selectedChat.lead_step)} text-[9px] px-1 py-0.5 rounded font-medium shrink-0`}
													>
														{selectedChat.lead_step}
													</span>
												)}
											</div>
										</div>
									</button>
								</div>

								<div className="flex items-center gap-1 shrink-0">
									<Button
										variant="ghost"
										size="sm"
										onClick={() => transferChat(null)}
										title="Transferir para IA"
										className="h-8 w-8 p-0 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
									>
										<Bot className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
									</Button>
									<DropdownMenu>
										<DropdownMenuTrigger asChild>
											<Button
												variant="ghost"
												size="sm"
												className="h-8 w-8 p-0 rounded-lg"
											>
												<MoreVertical className="h-4 w-4 text-gray-500" />
											</Button>
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end">
											<DropdownMenuLabel className="text-xs">
												Transferir para
											</DropdownMenuLabel>
											<DropdownMenuSeparator />
											<DropdownMenuItem onClick={() => transferChat(null)}>
												<Bot className="w-4 h-4 mr-2" />
												Agente IA
											</DropdownMenuItem>
											<DropdownMenuSeparator />
											{users.map((u) => (
												<DropdownMenuItem
													key={u.id}
													onClick={() => transferChat(u.id)}
												>
													<User className="w-4 h-4 mr-2" />
													{u.nome}
												</DropdownMenuItem>
											))}
										</DropdownMenuContent>
									</DropdownMenu>
								</div>
							</div>

							{/* Mensagens */}
							<div
								data-tutorial="omni-chat"
								className="flex-1 overflow-y-auto overscroll-contain p-3 md:p-4 bg-gradient-to-b from-gray-50/50 to-gray-100/50 dark:from-gray-900/30 dark:to-gray-950/30"
							>
								{isLoadingMessages && messages.length === 0 ? (
									<div className="space-y-4 animate-pulse">
										{[...Array(5)].map((_, i) => (
											<div
												key={i}
												className={`flex ${i % 3 === 0 ? 'justify-end' : 'justify-start'}`}
											>
												<Skeleton
													className={`h-14 ${i % 2 === 0 ? 'w-48' : 'w-56'} rounded-2xl`}
												/>
											</div>
										))}
									</div>
								) : messages.length === 0 ? (
									<div className="flex items-center justify-center h-full">
										<div className="text-center animate-omni-fade-in-up">
											<div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-3">
												<MessageSquare className="w-7 h-7 text-gray-300 dark:text-gray-600" />
											</div>
											<p className="text-sm font-medium text-gray-400 mb-1">
												Nenhuma mensagem ainda
											</p>
											<p className="text-xs text-gray-400/70 max-w-[260px]">
												Mensagens aparecem em tempo real via WhatsApp
											</p>
										</div>
									</div>
								) : (
									<>
										<div className="space-y-2 md:space-y-3">
											{messages.map((message, index) => (
												<div
													key={message.id}
													className={
														message.isFromMe
															? 'animate-omni-bubble-sent'
															: 'animate-omni-bubble-received'
													}
													style={{
														animationDelay: message.id.startsWith('temp')
															? '0ms'
															: `${Math.min(index * 8, 80)}ms`,
													}}
												>
													<OmniMessageItem message={message} />
												</div>
											))}
											<div ref={messagesEndRef} />
										</div>
										{isLoadingMessages && (
											<div className="flex items-center justify-center py-2">
												<Loader2 className="w-4 h-4 animate-spin text-emerald-500 opacity-50" />
											</div>
										)}
									</>
								)}
							</div>

							{/* Aviso de Transferencia */}
							{isAssignedToOther && (
								<div className="bg-amber-50/90 dark:bg-amber-900/20 backdrop-blur-sm border-t border-amber-200/60 dark:border-amber-800/40 px-3 md:px-4 py-2.5 shrink-0">
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-2 min-w-0">
											<Users className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
											<span className="text-xs text-amber-800 dark:text-amber-200 truncate">
												Atribuída a <strong>{selectedChat.assignedTo}</strong>
											</span>
										</div>
										<Button
											size="sm"
											variant="outline"
											className="h-7 text-xs text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg shrink-0"
											onClick={async () => {
												try {
													const response = await fetch(
														`/api/omni/chats/${selectedChat.id}/transfer`,
														{
															method: 'POST',
															credentials: 'include',
															headers: { 'Content-Type': 'application/json' },
															body: JSON.stringify({ userId: user?.id }),
														},
													);
													if (response.ok) {
														toast.success('Conversa transferida para você!');
														setChats((prev) =>
															prev.map((chat) =>
																chat.id === selectedChat.id
																	? { ...chat, assignedTo: user?.nome || null }
																	: chat,
															),
														);
													} else {
														toast.error('Erro ao transferir conversa');
													}
												} catch (error) {
													toast.error('Erro ao transferir conversa');
												}
											}}
										>
											Pegar para mim
										</Button>
									</div>
								</div>
							)}

							{/* Input de Mensagem */}
							<div
								className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-t border-gray-200/60 dark:border-gray-800/60 px-3 md:px-4 py-2.5 shrink-0"
								style={{
									paddingBottom: isMobile
										? 'max(0.625rem, env(safe-area-inset-bottom))'
										: undefined,
								}}
							>
								<input
									ref={fileInputRef}
									type="file"
									className="hidden"
									onChange={handleFileSelect}
									accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain"
								/>

								{isRecording ? (
									<div className="flex items-center gap-2">
										<button
											onClick={cancelRecording}
											className="w-9 h-9 flex items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shrink-0"
										>
											<Trash2 className="h-4 w-4" />
										</button>
										<div className="flex-1 flex items-center justify-center gap-2.5 bg-red-50 dark:bg-red-900/20 rounded-full px-4 py-2">
											<div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-omni-recording-pulse" />
											<span className="text-sm text-red-600 dark:text-red-400 font-medium">
												{formatRecordingTime(recordingTime)}
											</span>
										</div>
										<Button
											onClick={stopRecording}
											size="sm"
											className="w-9 h-9 p-0 rounded-full bg-red-500 hover:bg-red-600 shrink-0"
										>
											<Square className="h-3.5 w-3.5 fill-current" />
										</Button>
									</div>
								) : audioBlob ? (
									<div className="flex items-center gap-2">
										<button
											onClick={cancelRecording}
											className="w-9 h-9 flex items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shrink-0"
										>
											<Trash2 className="h-4 w-4" />
										</button>
										<div className="flex-1 flex items-center gap-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-full px-4 py-2">
											<Mic className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
											<span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
												Áudio ({formatRecordingTime(recordingTime)})
											</span>
										</div>
										<Button
											onClick={sendAudioRecording}
											disabled={isSending}
											size="sm"
											className="w-9 h-9 p-0 rounded-full bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 shadow-lg shadow-emerald-500/25 shrink-0"
										>
											{isSending ? (
												<Loader2 className="h-4 w-4 animate-spin" />
											) : (
												<Send className="h-4 w-4" />
											)}
										</Button>
									</div>
								) : (
									<div className="flex items-center gap-1.5">
										<button
											onClick={() => fileInputRef.current?.click()}
											disabled={isAssignedToOther}
											className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 disabled:opacity-40"
										>
											<Paperclip className="h-4 w-4 text-gray-500" />
										</button>
										<div className="flex-1 relative">
											<Input
												placeholder={
													isAssignedToOther
														? 'Atribuída a outra pessoa'
														: 'Mensagem...'
												}
												className="h-10 bg-gray-50/80 dark:bg-gray-800/80 border-gray-200/80 dark:border-gray-700/80 rounded-full pl-4 pr-10 text-sm"
												value={messageInput}
												onChange={(e) => setMessageInput(e.target.value)}
												onKeyPress={(e) => {
													if (e.key === 'Enter' && !e.shiftKey) {
														e.preventDefault();
														sendMessage();
													}
												}}
												disabled={isSending || isAssignedToOther}
											/>
											{!messageInput.trim() && !isAssignedToOther && (
												<button
													onClick={startRecording}
													disabled={isSending}
													className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors"
													title="Gravar áudio"
												>
													<Mic className="h-4 w-4 text-gray-400 hover:text-emerald-500 transition-colors" />
												</button>
											)}
										</div>
										<Button
											onClick={sendMessage}
											disabled={
												!messageInput.trim() || isSending || isAssignedToOther
											}
											size="sm"
											className="w-9 h-9 p-0 rounded-full bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 shadow-lg shadow-emerald-500/25 disabled:opacity-40 disabled:shadow-none shrink-0 transition-all"
										>
											{isSending ? (
												<Loader2 className="h-4 w-4 animate-spin" />
											) : (
												<Send className="h-4 w-4" />
											)}
										</Button>
									</div>
								)}
							</div>
						</div>
					) : (
						/* Welcome / Filtros — desktop only (mobile mostra a lista) */
						<div className="h-full w-full flex">
							{/* Painel de Filtros Avancados */}
							<div className="flex-1 bg-white dark:bg-gray-900 border-r border-gray-200/50 dark:border-gray-700/50 overflow-hidden">
								<OmniAdvancedFilters
									stats={stats}
									filters={advancedFilters}
									onFiltersChange={setAdvancedFilters}
									onApplyFilters={applyAdvancedFilters}
									onClearFilters={clearAdvancedFilters}
									isLoading={isLoadingChats || isLoadingStats}
									users={users}
								/>
							</div>

							{/* Area de Boas Vindas */}
							<div className="w-[380px] lg:w-[420px] flex flex-col items-center justify-center p-8 lg:p-10 relative overflow-hidden">
								<div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
								<div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-emerald-400/10 to-pink-400/10 rounded-full blur-3xl" />
								<div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-br from-blue-400/10 to-cyan-400/10 rounded-full blur-3xl" />

								<div className="relative z-10 text-center animate-omni-fade-in-up">
									<div className="relative mb-8">
										<div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-2xl scale-110" />
										<div className="relative w-28 h-28 lg:w-36 lg:h-36 mx-auto">
											<Image
												src="/images/omini-logo.png"
												alt="OmniResposta Logo"
												width={144}
												height={144}
												className="w-full h-full object-contain drop-shadow-xl"
											/>
										</div>
									</div>

									<h3 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-2">
										Bem-vindo ao OmniResposta
									</h3>
									<p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-xs mx-auto leading-relaxed">
										Use os filtros avançados ou selecione uma conversa
									</p>

									<div className="space-y-3 w-full max-w-sm">
										{[
											{
												icon: Filter,
												color: 'from-blue-500 to-cyan-500',
												shadow: 'shadow-blue-500/25',
												title: 'Filtros Inteligentes',
												desc: 'Por período, etapa ou atendente',
											},
											{
												icon: MessageSquare,
												color: 'from-emerald-500 to-green-500',
												shadow: 'shadow-emerald-500/25',
												title: 'Seleção Múltipla',
												desc: 'Combine vários filtros',
											},
											{
												icon: Bot,
												color: 'from-emerald-500 to-emerald-500',
												shadow: 'shadow-emerald-500/25',
												title: 'IA & Atendentes',
												desc: 'Conversas por responsável',
											},
										].map((item) => (
											<div
												key={item.title}
												className="group flex items-center gap-3 p-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-xl shadow-sm border border-gray-100 dark:border-gray-700/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-md"
											>
												<div
													className={`w-10 h-10 bg-gradient-to-br ${item.color} rounded-lg flex items-center justify-center shadow-md ${item.shadow} group-hover:scale-110 transition-transform shrink-0`}
												>
													<item.icon className="w-5 h-5 text-white" />
												</div>
												<div className="text-left">
													<span className="text-sm font-semibold text-gray-900 dark:text-white block">
														{item.title}
													</span>
													<span className="text-xs text-gray-500 dark:text-gray-400">
														{item.desc}
													</span>
												</div>
											</div>
										))}
									</div>
								</div>
							</div>
						</div>
					)}
				</div>
			</div>

			{/* Sheet de filtros mobile */}
			<Sheet open={showMobileFilters} onOpenChange={setShowMobileFilters}>
				<SheetContent side="left" className="w-[85vw] max-w-[400px] p-0">
					<OmniAdvancedFilters
						stats={stats}
						filters={advancedFilters}
						onFiltersChange={setAdvancedFilters}
						onApplyFilters={() => {
							applyAdvancedFilters();
							setShowMobileFilters(false);
						}}
						onClearFilters={() => {
							clearAdvancedFilters();
							setShowMobileFilters(false);
						}}
						isLoading={isLoadingChats || isLoadingStats}
						users={users}
					/>
				</SheetContent>
			</Sheet>

			{/* Dialog Setup Wizard / QR Code */}
			<Dialog
				open={showQRCode || setupStep !== 'idle'}
				onOpenChange={(open) => {
					if (
						!open &&
						setupStep !== 'creating_instance' &&
						setupStep !== 'creating_workflows' &&
						setupStep !== 'connecting'
					) {
						stopAllPolling();
						setShowQRCode(false);
						setQRCode(null);
						if (
							setupStep === 'ready' ||
							setupStep === 'error' ||
							setupStep === 'qr_code' ||
							setupStep === 'instance_created'
						) {
							setSetupStep('idle');
						}
					}
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							{setupStep === 'creating_instance' && (
								<>
									<Loader2 className="w-5 h-5 animate-spin text-emerald-500" />{' '}
									Criando Instância...
								</>
							)}
							{setupStep === 'instance_created' && (
								<>
									<CheckCircle2 className="w-5 h-5 text-green-500" /> Instância
									Criada!
								</>
							)}
							{setupStep === 'connecting' && (
								<>
									<Loader2 className="w-5 h-5 animate-spin text-green-500" />{' '}
									Conectando WhatsApp...
								</>
							)}
							{setupStep === 'qr_code' && (
								<>
									<QrCode className="w-5 h-5 text-green-500" /> Conectar
									WhatsApp
								</>
							)}
							{setupStep === 'creating_workflows' && (
								<>
									<Loader2 className="w-5 h-5 animate-spin text-blue-500" />{' '}
									Configurando IA...
								</>
							)}
							{setupStep === 'ready' && (
								<>
									<CheckCircle2 className="w-5 h-5 text-green-500" /> Tudo
									Pronto!
								</>
							)}
							{setupStep === 'error' && (
								<>
									<XCircle className="w-5 h-5 text-red-500" /> Erro na
									Configuração
								</>
							)}
							{setupStep === 'idle' && showQRCode && (
								<>
									<QrCode className="w-5 h-5 text-green-500" /> Conectar
									WhatsApp
								</>
							)}
						</DialogTitle>
					</DialogHeader>

					<div className="space-y-4">
						{/* Progress Steps */}
						{setupStep !== 'error' && (
							<div className="flex items-center px-4">
								{[
									{ label: 'Instância', icon: Zap },
									{ label: 'Conectar', icon: QrCode },
									{ label: 'IA', icon: Bot },
									{ label: 'Pronto', icon: CheckCircle2 },
								].map((step, i, arr) => {
									const stateToVisualStep: Record<string, number> = {
										creating_instance: 0,
										instance_created: 0,
										connecting: 1,
										qr_code: 1,
										creating_workflows: 2,
										ready: 3,
									};
									const currentVisualIdx =
										setupStep === 'idle' && showQRCode
											? 1
											: (stateToVisualStep[setupStep] ?? -1);
									const isActive = i === currentVisualIdx;
									const isDone = i < currentVisualIdx || setupStep === 'ready';
									const StepIcon = step.icon;

									return (
										<div
											key={step.label}
											className={`flex items-center ${i < arr.length - 1 ? 'flex-1' : ''}`}
										>
											<div className="flex flex-col items-center gap-1">
												<div
													className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
														isDone
															? 'bg-green-500 text-white'
															: isActive
																? 'bg-emerald-500 text-white ring-4 ring-emerald-500/20'
																: 'bg-gray-200 dark:bg-gray-700 text-gray-400'
													}`}
												>
													{isDone ? (
														<CheckCircle2 className="w-4 h-4" />
													) : (
														<StepIcon className="w-4 h-4" />
													)}
												</div>
												<span
													className={`text-xs transition-colors ${
														isDone
															? 'text-green-600 dark:text-green-400 font-medium'
															: isActive
																? 'text-emerald-600 dark:text-emerald-400 font-medium'
																: 'text-gray-400'
													}`}
												>
													{step.label}
												</span>
											</div>
											{i < arr.length - 1 && (
												<div className="flex-1 mx-2 mb-4">
													<div
														className={`h-0.5 rounded transition-all duration-500 ${
															i < currentVisualIdx
																? 'bg-green-500'
																: i === currentVisualIdx
																	? 'bg-gradient-to-r from-emerald-500 to-gray-300 dark:to-gray-600'
																	: 'bg-gray-200 dark:bg-gray-700'
														}`}
													/>
												</div>
											)}
										</div>
									);
								})}
							</div>
						)}

						{/* Step Content */}
						{setupStep === 'creating_instance' && (
							<div className="text-center py-8 animate-fade-up">
								<Loader2 className="w-12 h-12 animate-spin text-emerald-500 mx-auto mb-4" />
								<p className="text-gray-600 dark:text-gray-400">
									Criando instância WhatsApp...
								</p>
								<p className="text-sm text-gray-400 mt-1">
									Isso pode levar alguns segundos
								</p>
							</div>
						)}

						{setupStep === 'instance_created' && (
							<div className="text-center py-6 animate-fade-up">
								<CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3 animate-modal-check-in" />
								<p className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
									Instância Criada com Sucesso!
								</p>
								<p className="text-sm text-gray-400 mb-4">
									Conectando automaticamente...
								</p>
								<div className="flex justify-center">
									<div className="h-1 w-24 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
										<div className="h-full bg-green-500 rounded-full animate-progress-bar" />
									</div>
								</div>
							</div>
						)}

						{setupStep === 'connecting' && (
							<div className="text-center py-8 animate-fade-up">
								<Loader2 className="w-12 h-12 animate-spin text-green-500 mx-auto mb-4" />
								<p className="text-gray-600 dark:text-gray-400">
									Conectando ao WhatsApp...
								</p>
								<p className="text-sm text-gray-400 mt-1">
									Gerando QR Code para conexão
								</p>
							</div>
						)}

						{(setupStep === 'qr_code' ||
							(setupStep === 'idle' && showQRCode)) && (
							<div className="space-y-4 animate-fade-up">
								{qrCode ? (
									<>
										<DialogDescription className="text-center">
											Escaneie o QR Code com seu WhatsApp para conectar
										</DialogDescription>
										<div className="flex justify-center">
											{/* eslint-disable-next-line @next/next/no-img-element */}
											<img
												src={qrCode}
												alt="QR Code"
												width={280}
												height={280}
												className="border rounded-lg"
											/>
										</div>
										<p className="text-xs text-center text-gray-400">
											Aguardando conexão... (QR atualiza automaticamente)
										</p>
									</>
								) : (
									<div className="text-center py-6">
										<Loader2 className="w-10 h-10 animate-spin text-green-500 mx-auto mb-3" />
										<p className="text-sm text-gray-400">
											Aguardando QR Code...
										</p>
									</div>
								)}
							</div>
						)}

						{setupStep === 'creating_workflows' && (
							<div className="text-center py-8 animate-fade-up">
								<Bot className="w-12 h-12 text-blue-500 mx-auto mb-4 animate-pulse" />
								<p className="text-gray-600 dark:text-gray-400">
									Criando workflows de IA...
								</p>
								<p className="text-sm text-gray-400 mt-1">
									Configurando 6 agentes inteligentes para sua empresa
								</p>
							</div>
						)}

						{setupStep === 'ready' && (
							<div className="text-center py-8 animate-fade-up">
								<CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4 animate-modal-check-in" />
								<p className="text-lg font-medium text-gray-900 dark:text-gray-100">
									WhatsApp conectado e IA configurada!
								</p>
								<p className="text-sm text-gray-400 mt-1">
									Seus agentes de IA estão prontos para atender
								</p>
							</div>
						)}

						{setupStep === 'error' && (
							<div className="text-center py-6">
								<XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
								<p className="text-gray-600 dark:text-gray-400 mb-2">
									{setupError || 'Ocorreu um erro durante a configuração'}
								</p>
								<Button
									onClick={() => {
										setSetupError(null);
										// Tentar retomar do ponto que parou
										if (instanceStatus?.connected) {
											setupWorkflows();
										} else if (instanceStatus?.status === 'not_created') {
											createAndConnectInstance();
										} else {
											connectInstance();
										}
									}}
									className="mt-2"
								>
									<RotateCcw className="w-4 h-4 mr-2" />
									Tentar Novamente
								</Button>
							</div>
						)}
					</div>
				</DialogContent>
			</Dialog>

			{/* Modal de Informações do Contato */}
			<Dialog open={showContactModal} onOpenChange={setShowContactModal}>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>Informações do Contato</DialogTitle>
					</DialogHeader>
					{selectedChat && (
						<div className="space-y-4">
							{/* Foto do Contato */}
							<div className="flex justify-center">
								{selectedChat.contact.profilePicUrl ? (
									<Image
										src={selectedChat.contact.profilePicUrl}
										alt={
											selectedChat.contact.name ||
											selectedChat.contact.pushName ||
											'Contato'
										}
										width={150}
										height={150}
										className="w-40 h-40 rounded-full object-cover border-4 border-emerald-200 dark:border-emerald-800"
									/>
								) : (
									<div className="w-40 h-40 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center border-4 border-emerald-200 dark:border-emerald-800">
										<span className="text-emerald-600 dark:text-emerald-400 font-bold text-4xl">
											{(
												selectedChat.contact.name ||
												selectedChat.contact.pushName ||
												'C'
											)
												.charAt(0)
												.toUpperCase()}
										</span>
									</div>
								)}
							</div>

							{/* Nome Editável */}
							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700 dark:text-gray-300">
									Nome
								</label>
								<div className="flex items-center gap-2">
									{isEditingName ? (
										<>
											<Input
												value={editNameValue}
												onChange={(e) => setEditNameValue(e.target.value)}
												className="flex-1"
												autoFocus
											/>
											<Button
												size="sm"
												onClick={handleSaveName}
												disabled={isUpdatingName || !editNameValue.trim()}
												className="bg-emerald-600 hover:bg-emerald-700"
											>
												{isUpdatingName ? (
													<Loader2 className="h-4 w-4 animate-spin" />
												) : (
													<Save className="h-4 w-4" />
												)}
											</Button>
											<Button
												size="sm"
												variant="outline"
												onClick={() => {
													setIsEditingName(false);
													const chat = chats.find(
														(c) => c.id === selectedChatId,
													);
													setEditNameValue(
														chat?.contact.name || chat?.contact.pushName || '',
													);
												}}
											>
												<XCircle className="h-4 w-4" />
											</Button>
										</>
									) : (
										<>
											<Input
												value={
													selectedChat.contact.name ||
													selectedChat.contact.pushName ||
													'Sem nome'
												}
												readOnly
												className="flex-1 bg-gray-50 dark:bg-gray-800"
											/>
											<Button
												size="sm"
												variant="outline"
												onClick={() => setIsEditingName(true)}
											>
												<Edit2 className="h-4 w-4" />
											</Button>
										</>
									)}
								</div>
							</div>

							{/* Informações Adicionais */}
							<div className="space-y-2 pt-2 border-t">
								<div>
									<p className="text-xs text-gray-500 dark:text-gray-400">
										Número
									</p>
									<p className="text-sm font-medium">
										{selectedChat.contact.id.split('@')[0]}
									</p>
								</div>
								<div>
									<p className="text-xs text-gray-500 dark:text-gray-400">
										ID do Chat
									</p>
									<p className="text-xs font-mono break-all">
										{selectedChat.id}
									</p>
								</div>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
