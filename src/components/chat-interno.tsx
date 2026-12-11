'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	Circle,
	Eye,
	MessageCircle,
	Minimize2,
	Paperclip,
	Search,
	Send,
	Smile,
	UsersRound,
	X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/auth-context';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useSocket } from '@/hooks/use-socket';

interface Usuario {
	id: string;
	nome: string;
	cargo: string;
	status: 'online' | 'offline' | 'ausente';
	ultimoAcesso?: Date | string;
	mensagensNaoLidas?: number;
}

interface Mensagem {
	id: string;
	remetenteId: string;
	destinatarioId: string;
	conteudo: string;
	createdAt: string;
	lida: boolean;
	arquivo?: {
		nome: string;
		url: string;
		tipo: string;
		tamanho: number;
	};
}

const GRUPO_ID = 'grupo';

export function ChatInterno() {
	const { user } = useAuth();
	const { socket, isConnected, on, off, emit } = useSocket(user?.id);
	const [isOpen, setIsOpen] = useState(false);
	const [isMinimized, setIsMinimized] = useState(false);
	const [usuarioSelecionado, setUsuarioSelecionado] = useState<string | null>(
		null,
	);
	const [mensagemInput, setMensagemInput] = useState('');
	const [searchTerm, setSearchTerm] = useState('');
	const [notificacoesNaoLidas, setNotificacoesNaoLidas] = useState(0);
	const [grupoMensagensNaoLidas, setGrupoMensagensNaoLidas] = useState(0);
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const previewTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const nomesRemetentesRef = useRef<Record<string, string>>({});

	const [usuarios, setUsuarios] = useState<Usuario[]>([]);
	const [mensagens, setMensagens] = useState<Record<string, Mensagem[]>>({});
	const [notificacoesPermitidas, setNotificacoesPermitidas] = useState(false);
	const [mostrarEmojis, setMostrarEmojis] = useState(false);
	const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(
		null,
	);
	const [uploadando, setUploadando] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [imagemViewer, setImagemViewer] = useState<string[] | null>(null);
	const [imagemViewerNome, setImagemViewerNome] = useState('');
	const [previewRemetente, setPreviewRemetente] = useState<{
		nome: string;
		conteudo: string;
		targetId: string;
	} | null>(null);
	const [previewFadeOut, setPreviewFadeOut] = useState(false);
	const [nomesRemetentes, setNomesRemetentes] = useState<
		Record<string, string>
	>({});

	// Carregar usuários apenas quando o chat for aberto pela primeira vez
	const hasLoadedRef = useRef(false);
	useEffect(() => {
		if (user && isOpen && !hasLoadedRef.current) {
			carregarUsuarios();
			// Remover chamada de atualizarStatus - o PresenceReporter já cuida disso
			solicitarPermissaoNotificacoes();
			hasLoadedRef.current = true;
		} else if (!isOpen) {
			hasLoadedRef.current = false;
		}
	}, [
		user,
		isOpen,
		carregarUsuarios, // Remover chamada de atualizarStatus - o PresenceReporter já cuida disso
		solicitarPermissaoNotificacoes,
	]);

	// Solicitar permissão para notificações
	async function solicitarPermissaoNotificacoes() {
		if ('Notification' in window && Notification.permission === 'default') {
			const permission = await Notification.requestPermission();
			setNotificacoesPermitidas(permission === 'granted');
		} else if (Notification.permission === 'granted') {
			setNotificacoesPermitidas(true);
		}
	}

	// Buscar nome do usuário (com cache)
	const buscarNomeUsuario = async (userId: string): Promise<string> => {
		if (nomesRemetentesRef.current[userId]) {
			return nomesRemetentesRef.current[userId];
		}
		const usuarioLocal = usuarios.find((u) => u.id === userId);
		if (usuarioLocal) {
			nomesRemetentesRef.current[userId] = usuarioLocal.nome;
			return usuarioLocal.nome;
		}
		try {
			const response = await fetch('/api/chat/usuarios');
			const todosUsuarios = await response.json();
			const usuariosData = Array.isArray(todosUsuarios) ? todosUsuarios : [];
			const usuario = usuariosData.find((u: any) => u.id === userId);
			const nome = usuario?.nome || 'Usuário';
			nomesRemetentesRef.current[userId] = nome;
			setNomesRemetentes((prev) =>
				prev[userId] ? prev : { ...prev, [userId]: nome },
			);
			return nome;
		} catch {
			return 'Usuário';
		}
	};

	// Preview "quem mandou" quando chat fechado
	const mostrarPreviewRemetente = (
		nome: string,
		conteudo: string,
		targetId: string,
	) => {
		if (previewTimeoutRef.current) {
			clearTimeout(previewTimeoutRef.current);
			previewTimeoutRef.current = null;
		}
		setPreviewFadeOut(false);
		setPreviewRemetente({ nome, conteudo, targetId });
		previewTimeoutRef.current = setTimeout(() => {
			setPreviewFadeOut(true);
			previewTimeoutRef.current = setTimeout(() => {
				setPreviewRemetente(null);
				setPreviewFadeOut(false);
				previewTimeoutRef.current = null;
			}, 350);
		}, 2400);
	};

	// Enviar notificação do navegador
	const enviarNotificacaoNavegador = (
		titulo: string,
		mensagem: string,
		remetenteId: string,
	) => {
		if (!notificacoesPermitidas || isOpen) return;

		const notification = new Notification(titulo, {
			body: mensagem,
			icon: '/favicon.ico',
			badge: '/favicon.ico',
			tag: remetenteId,
			requireInteraction: false,
		});

		notification.onclick = () => {
			window.focus();
			setIsOpen(true);
			selecionarUsuario(remetenteId);
			notification.close();
		};

		// Auto fechar após 5 segundos
		setTimeout(() => notification.close(), 5000);
	};

	// Socket.io - Escutar mensagens em tempo real
	useEffect(() => {
		if (!socket || !user) return;

		const handleNewMessage = (mensagem: Mensagem) => {
			const isFromMe = mensagem.remetenteId === user.id;
			const isGrupo = mensagem.destinatarioId === GRUPO_ID;
			const isForMe1on1 = mensagem.destinatarioId === user.id;

			const targetId = isGrupo
				? GRUPO_ID
				: isFromMe
					? mensagem.destinatarioId
					: mensagem.remetenteId;
			const isForMe = isGrupo ? !isFromMe : isForMe1on1;

			if (isGrupo || isForMe1on1 || isFromMe) {
				setMensagens((prev) => {
					const mensagensExistentes = prev[targetId] || [];
					const jaExiste = mensagensExistentes.some(
						(m) => m.id === mensagem.id,
					);
					if (jaExiste) return prev;
					return {
						...prev,
						[targetId]: [...mensagensExistentes, mensagem],
					};
				});

				// Subir conversa para o topo ao receber ou enviar mensagem
				if (!isGrupo && targetId) {
					setUsuarios((prev) => {
						const idx = prev.findIndex((u) => u.id === targetId);
						if (idx <= 0) return prev;
						const userItem = prev[idx];
						return [userItem, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
					});
				}

				if (isForMe) {
					const conversaAberta = usuarioSelecionado === targetId && isOpen;

					if (!conversaAberta) {
						setNotificacoesNaoLidas((prev) => prev + 1);
						if (isGrupo) {
							setGrupoMensagensNaoLidas((prev) => prev + 1);
						} else {
							setUsuarios((prev) =>
								prev.map((u) =>
									u.id === mensagem.remetenteId
										? {
												...u,
												mensagensNaoLidas: (u.mensagensNaoLidas || 0) + 1,
											}
										: u,
								),
							);
						}
					}

					// Notificação do navegador
					if (!isOpen || usuarioSelecionado !== targetId) {
						buscarNomeUsuario(mensagem.remetenteId).then((nomeRemetente) => {
							enviarNotificacaoNavegador(
								`💬 ${nomeRemetente}`,
								mensagem.conteudo,
								targetId,
							);
							// Preview quando chat fechado
							if (!isOpen) {
								mostrarPreviewRemetente(
									nomeRemetente,
									mensagem.conteudo,
									targetId,
								);
							}
						});
					}
				}
			}
		};

		const handleMessagesRead = (data: { userId: string }) => {
			const quemLeu = data.userId;
			setMensagens((prev) => {
				const conversa = prev[quemLeu];
				if (!conversa) return prev;
				return {
					...prev,
					[quemLeu]: conversa.map((m) =>
						m.remetenteId === user.id ? { ...m, lida: true } : m,
					),
				};
			});
		};

		const handleStatusUpdate = (data: {
			userId: string;
			status: string;
			ultimoAcesso: string;
		}) => {
			setUsuarios((prev) =>
				prev.map((u) =>
					u.id === data.userId
						? {
								...u,
								status: data.status as any,
								ultimoAcesso: data.ultimoAcesso,
							}
						: u,
				),
			);
		};

		const handleTyping = (_data: { userId: string; isTyping: boolean }) => {
			// Implementar indicador de digitação (futuro)
		};

		on('message:received', handleNewMessage);
		on('messages:read', handleMessagesRead);
		on('status:update', handleStatusUpdate);
		on('typing:update', handleTyping);

		return () => {
			off('message:received', handleNewMessage);
			off('messages:read', handleMessagesRead);
			off('status:update', handleStatusUpdate);
			off('typing:update', handleTyping);
		};
	}, [
		socket,
		user?.id,
		usuarioSelecionado,
		isOpen,
		on,
		off,
		mostrarPreviewRemetente,
		user,
		buscarNomeUsuario,
		enviarNotificacaoNavegador,
	]);

	// Pre-carregar nomes dos remetentes das mensagens do grupo
	useEffect(() => {
		if (usuarioSelecionado !== GRUPO_ID) return;
		const msgs = mensagens[GRUPO_ID] || [];
		const idsParaBuscar = [...new Set(msgs.map((m) => m.remetenteId))].filter(
			(id) => !nomesRemetentes[id] && id !== user?.id,
		);
		idsParaBuscar.forEach((id) => {
			buscarNomeUsuario(id);
		});
	}, [
		usuarioSelecionado,
		mensagens,
		buscarNomeUsuario,
		nomesRemetentes,
		user?.id,
	]);

	// Cleanup preview timeout no unmount
	useEffect(() => {
		return () => {
			if (previewTimeoutRef.current) {
				clearTimeout(previewTimeoutRef.current);
				previewTimeoutRef.current = null;
			}
		};
	}, []);

	// Atualizar status ao sair
	useEffect(() => {
		return () => {
			if (user) {
				emit('status:change', { userId: user.id, status: 'offline' });
			}
		};
	}, [user, emit]);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	useEffect(() => {
		if (isOpen && usuarioSelecionado) {
			scrollToBottom();
		}
	}, [isOpen, usuarioSelecionado, scrollToBottom]);

	async function carregarUsuarios() {
		if (!user) return;
		try {
			const [usuariosRes, conversasRes] = await Promise.all([
				fetch('/api/chat/usuarios'),
				fetch(`/api/chat/conversas?usuarioId=${user.id}`),
			]);

			const usuariosRaw = await usuariosRes.json();
			const conversasRaw = await conversasRes.json();

			const usuariosData = Array.isArray(usuariosRaw) ? usuariosRaw : [];
			const conversasData = Array.isArray(conversasRaw) ? conversasRaw : [];

			const naoLidasPorUsuario = new Map<string, number>();
			for (const c of conversasData) {
				naoLidasPorUsuario.set(c.usuarioId, c.mensagensNaoLidas ?? 0);
			}

			const grupoNaoLidas = naoLidasPorUsuario.get(GRUPO_ID) ?? 0;
			setGrupoMensagensNaoLidas((prev) => Math.max(prev, grupoNaoLidas));

			const totalServidor =
				conversasData.reduce(
					(s: number, c: any) => s + (c.mensagensNaoLidas ?? 0),
					0,
				) ?? 0;
			setNotificacoesNaoLidas((prev) => Math.max(prev, totalServidor));

			const usuariosSemEu = usuariosData.filter(
				(u: Usuario) => u.id !== user.id,
			) as Usuario[];

			// Ordenar pela ordem das conversas (mais recente no topo, exceto grupo)
			const ordemConversas = conversasData
				.filter((c: any) => c.usuarioId !== GRUPO_ID)
				.map((c: any) => c.usuarioId);
			const usuariosMapById = new Map(usuariosSemEu.map((u) => [u.id, u]));
			const usuariosOrdenados = ordemConversas
				.map((id) => usuariosMapById.get(id))
				.filter(Boolean) as Usuario[];
			const idsNaOrdem = new Set(ordemConversas);
			const restante = usuariosSemEu.filter((u) => !idsNaOrdem.has(u.id));

			setUsuarios((prev) =>
				[...usuariosOrdenados, ...restante].map((u: Usuario) => ({
					...u,
					mensagensNaoLidas: Math.max(
						naoLidasPorUsuario.get(u.id) ?? 0,
						prev.find((p) => p.id === u.id)?.mensagensNaoLidas ?? 0,
					),
				})),
			);
		} catch (error) {
			console.error('Erro ao carregar usuários:', error);
		}
	}

	// Removido atualizarStatus - o PresenceReporter já cuida disso
	// Não precisamos fazer polling de status aqui

	const carregarMensagens = async (outroUsuarioId: string) => {
		if (!user) return;

		try {
			const response = await fetch(
				`/api/chat/mensagens?usuarioId=${user.id}&outroUsuarioId=${outroUsuarioId}`,
			);
			const data = await response.json();
			const mensagensData = Array.isArray(data) ? data : [];

			setMensagens((prev) => ({
				...prev,
				[outroUsuarioId]: mensagensData,
			}));

			// Para 1-on-1: emitir messages:mark-read para atualizar ✓✓ no remetente
			if (outroUsuarioId !== GRUPO_ID && isConnected) {
				emit('messages:mark-read', {
					remetenteId: outroUsuarioId,
					destinatarioId: user.id,
				});
			}
		} catch (error) {
			console.error('Erro ao carregar mensagens:', error);
		}
	};

	const usuariosOnline = usuarios.filter((u) => u.status === 'online').length;
	const usuariosAusentes = usuarios.filter(
		(u) => u.status === 'ausente',
	).length;

	const getStatusColor = (status: string) => {
		const colors = {
			online: 'bg-green-500',
			offline: 'bg-gray-400',
			ausente: 'bg-yellow-500',
		};
		return colors[status as keyof typeof colors] || colors.offline;
	};

	const getStatusText = (status: string) => {
		const texts = {
			online: 'Online',
			offline: 'Offline',
			ausente: 'Ausente',
		};
		return texts[status as keyof typeof texts] || 'Offline';
	};

	const usuariosFiltrados = usuarios.filter((u) =>
		u.nome.toLowerCase().includes(searchTerm.toLowerCase()),
	);

	const grupoItem: Usuario = {
		id: GRUPO_ID,
		nome: 'Grupo - Todos',
		cargo: '',
		status: 'online',
		mensagensNaoLidas: grupoMensagensNaoLidas,
	};

	const grupoMatchSearch =
		!searchTerm || 'grupo todos'.includes(searchTerm.toLowerCase().trim());

	const listaConversas: Usuario[] = grupoMatchSearch
		? [grupoItem, ...usuariosFiltrados]
		: usuariosFiltrados;

	const usuarioAtual =
		usuarioSelecionado === GRUPO_ID
			? grupoItem
			: usuarios.find((u) => u.id === usuarioSelecionado);
	const mensagensAtuais = usuarioSelecionado
		? mensagens[usuarioSelecionado] || []
		: [];

	const enviarMensagem = async () => {
		if (
			(!mensagemInput.trim() && !arquivoSelecionado) ||
			!usuarioSelecionado ||
			!user
		)
			return;

		const conteudoMensagem = mensagemInput.trim();
		setMensagemInput('');
		setMostrarEmojis(false);

		try {
			let arquivoData = null;

			// Se tem arquivo, fazer upload primeiro
			if (arquivoSelecionado) {
				setUploadando(true);
				const formData = new FormData();
				formData.append('file', arquivoSelecionado);
				formData.append('userId', user.id);

				const uploadResponse = await fetch('/api/chat/upload', {
					method: 'POST',
					body: formData,
				});

				if (uploadResponse.ok) {
					arquivoData = await uploadResponse.json();
				}

				setArquivoSelecionado(null);
				setUploadando(false);
			}

			// Salvar no banco de dados
			const response = await fetch('/api/chat/mensagens', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					remetenteId: user.id,
					destinatarioId: usuarioSelecionado,
					conteudo:
						conteudoMensagem || (arquivoData ? '📎 Arquivo anexado' : ''),
					arquivo: arquivoData,
				}),
			});

			if (!response.ok) {
				throw new Error(`Erro HTTP: ${response.status}`);
			}

			const novaMensagem = await response.json();

			// Grupo: API já emitiu via emitToUsers, só adicionar localmente
			if (usuarioSelecionado === GRUPO_ID) {
				setMensagens((prev) => ({
					...prev,
					[GRUPO_ID]: [...(prev[GRUPO_ID] || []), novaMensagem],
				}));
			} else if (isConnected) {
				emit('message:send', novaMensagem);
			} else {
				setMensagens((prev) => ({
					...prev,
					[usuarioSelecionado]: [
						...(prev[usuarioSelecionado] || []),
						novaMensagem,
					],
				}));
			}
		} catch (error) {
			console.error('Erro ao enviar mensagem:', error);
			// Restaurar mensagem em caso de erro
			setMensagemInput(conteudoMensagem);
			setUploadando(false);
		}
	};

	const inserirEmoji = (emoji: string) => {
		setMensagemInput((prev) => prev + emoji);
		setMostrarEmojis(false);
	};

	const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			// Limite de 10MB
			if (file.size > 10 * 1024 * 1024) {
				alert('Arquivo muito grande! Máximo 10MB');
				return;
			}
			setArquivoSelecionado(file);
		}
	};

	const removerArquivo = () => {
		setArquivoSelecionado(null);
		if (fileInputRef.current) {
			fileInputRef.current.value = '';
		}
	};

	const selecionarUsuario = async (usuarioId: string) => {
		setArquivoSelecionado(null);
		setMostrarEmojis(false);

		setUsuarioSelecionado(usuarioId);
		await carregarMensagens(usuarioId);

		if (usuarioId === GRUPO_ID) {
			const naoLidas = grupoMensagensNaoLidas;
			if (naoLidas > 0) {
				setNotificacoesNaoLidas((prev) => Math.max(0, prev - naoLidas));
				setGrupoMensagensNaoLidas(0);
			}
		} else {
			const usuario = usuarios.find((u) => u.id === usuarioId);
			const naoLidas = usuario?.mensagensNaoLidas || 0;
			if (naoLidas > 0) {
				setNotificacoesNaoLidas((prev) => Math.max(0, prev - naoLidas));
				setUsuarios((prev) =>
					prev.map((u) =>
						u.id === usuarioId ? { ...u, mensagensNaoLidas: 0 } : u,
					),
				);
			}
		}
	};

	const formatarUltimoAcesso = (data: Date | string) => {
		try {
			return formatDistanceToNow(new Date(data), {
				addSuffix: true,
				locale: ptBR,
			});
		} catch {
			return 'Desconhecido';
		}
	};

	const toggleChat = () => {
		setIsOpen(!isOpen);
		if (!isOpen) {
			setIsMinimized(false);
		} else {
			// Ao fechar, limpar seleção de usuário
			setUsuarioSelecionado(null);
			setArquivoSelecionado(null);
			setMostrarEmojis(false);
		}
	};

	const toggleMinimize = () => {
		setIsMinimized(!isMinimized);
	};

	// Não renderizar se não houver usuário logado
	if (!user) {
		return null;
	}

	return (
		<>
			{/* Preview "quem mandou" quando chat fechado */}
			{!isOpen && previewRemetente && (
				<div
					className={`fixed bottom-32 right-4 z-50 max-w-xs transition-all duration-350 ${
						previewFadeOut
							? 'opacity-0 translate-x-2'
							: 'animate-in fade-in slide-in-from-right-2'
					}`}
				>
					<Card
						className="cursor-pointer shadow-lg hover:shadow-xl transition-shadow border-blue-200 dark:border-blue-800"
						onClick={() => {
							setPreviewRemetente(null);
							setPreviewFadeOut(false);
							if (previewTimeoutRef.current) {
								clearTimeout(previewTimeoutRef.current);
								previewTimeoutRef.current = null;
							}
							setIsOpen(true);
							selecionarUsuario(previewRemetente.targetId);
						}}
					>
						<CardContent className="p-3">
							<p className="text-xs font-bold text-blue-600 dark:text-blue-400">
								{previewRemetente.nome}
							</p>
							<p className="text-sm text-foreground truncate mt-0.5">
								{previewRemetente.conteudo}
							</p>
						</CardContent>
					</Card>
				</div>
			)}

			{/* Botão Flutuante - Design Melhorado */}
			{!isOpen && (
				<div className="fixed bottom-[4.5rem] right-4 z-50">
					<Button
						onClick={toggleChat}
						size="icon"
						className="h-11 w-11 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 relative bg-linear-to-br from-teal-600 via-emerald-500 to-emerald-400 hover:from-teal-700 hover:via-emerald-600 hover:to-emerald-500 border-0"
						title="Chat interno"
					>
						<MessageCircle className="h-5 w-5 text-white" />
						{notificacoesNaoLidas > 0 && (
							<Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-linear-to-br from-red-500 to-pink-600 text-white shadow-md border-2 border-white animate-pulse">
								{notificacoesNaoLidas > 9 ? '9+' : notificacoesNaoLidas}
							</Badge>
						)}
					</Button>
				</div>
			)}

			{/* Widget do Chat - Design Melhorado */}
			{isOpen && (
				<div className="fixed bottom-6 right-6 z-50 flex flex-col shadow-2xl rounded-2xl overflow-hidden border-0 bg-background">
					<Card className="w-105 border-0 shadow-none">
						{/* Header - Gradiente Moderno */}
						<CardHeader className="pb-3 pt-4 px-5 border-b-0 bg-linear-to-r from-blue-600 via-blue-500 to-cyan-500 text-white">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-3">
									<div className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
										<MessageCircle className="h-5 w-5 text-white" />
									</div>
									<div>
										<CardTitle className="text-base font-semibold">
											Chat Interno
										</CardTitle>
										<p className="text-xs opacity-90 mt-0.5 font-medium">
											{usuariosOnline} online • {usuariosAusentes} ausente
										</p>
									</div>
								</div>
								<div className="flex gap-1">
									<Button
										variant="ghost"
										size="sm"
										className="h-8 w-8 p-0 hover:bg-white/20 rounded-lg transition-all"
										onClick={toggleMinimize}
									>
										<Minimize2 className="h-4 w-4 text-white" />
									</Button>
									<Button
										variant="ghost"
										size="sm"
										className="h-8 w-8 p-0 hover:bg-white/20 rounded-lg transition-all"
										onClick={toggleChat}
									>
										<X className="h-4 w-4 text-white" />
									</Button>
								</div>
							</div>
						</CardHeader>

						{/* Conteúdo */}
						{!isMinimized && (
							<CardContent className="p-0">
								<div className="flex h-125">
									{/* Lista de Usuários */}
									{!usuarioSelecionado ? (
										<div className="flex-1 flex flex-col bg-linear-to-b from-muted/50 to-background">
											{/* Busca - Design Melhorado */}
											<div className="p-4 border-b border-border bg-background">
												<div className="relative">
													<Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
													<Input
														placeholder="Buscar usuário..."
														className="pl-10 h-10 rounded-xl"
														value={searchTerm}
														onChange={(e) => setSearchTerm(e.target.value)}
													/>
												</div>
											</div>

											{/* Lista - Design Melhorado */}
											<div className="flex-1 overflow-y-auto">
												{listaConversas.length > 0 ? (
													listaConversas.map((usuario) => (
														<div
															key={usuario.id}
															className="px-4 py-3 hover:bg-muted cursor-pointer transition-all duration-200 border-b border-border group relative"
															onClick={() => selecionarUsuario(usuario.id)}
														>
															<div className="flex items-center gap-3">
																<div className="relative">
																	<Avatar className="h-12 w-12 ring-2 ring-muted ring-offset-2 ring-offset-background group-hover:ring-blue-300 dark:group-hover:ring-blue-700 transition-all">
																		{usuario.id === GRUPO_ID ? (
																			<AvatarFallback className="text-sm font-bold bg-linear-to-br from-blue-500 to-cyan-500 text-white">
																				<UsersRound className="h-6 w-6" />
																			</AvatarFallback>
																		) : (
																			<AvatarFallback className="text-sm font-bold bg-linear-to-br from-blue-500 to-cyan-500 text-white">
																				{usuario.nome
																					.split(' ')
																					.map((n) => n[0])
																					.join('')
																					.substring(0, 2)
																					.toUpperCase()}
																			</AvatarFallback>
																		)}
																	</Avatar>
																	{usuario.id !== GRUPO_ID && (
																		<div
																			className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-background shadow-sm ${getStatusColor(usuario.status)}`}
																		></div>
																	)}
																	{/* Badge de mensagens não lidas no avatar - só mostra se > 0 */}
																	{usuario.mensagensNaoLidas !== undefined &&
																		usuario.mensagensNaoLidas > 0 && (
																			<Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-linear-to-br from-red-500 to-pink-600 text-white text-xs font-bold shadow-lg border-2 border-background">
																				{usuario.mensagensNaoLidas > 9
																					? '9+'
																					: usuario.mensagensNaoLidas}
																			</Badge>
																		)}
																</div>
																<div className="flex-1 min-w-0">
																	<div className="flex items-center gap-2">
																		<p className="font-semibold text-sm truncate text-foreground">
																			{usuario.nome}
																		</p>
																		{/* Badge de mensagens não lidas ao lado do nome - só mostra se > 0 */}
																		{usuario.mensagensNaoLidas !== undefined &&
																			usuario.mensagensNaoLidas > 0 && (
																				<Badge className="h-5 px-2 rounded-full bg-linear-to-br from-red-500 to-pink-600 text-white text-xs font-bold animate-pulse">
																					{usuario.mensagensNaoLidas}
																				</Badge>
																			)}
																	</div>
																	<div className="flex items-center gap-2">
																		<p className="text-xs text-muted-foreground truncate font-medium">
																			{usuario.cargo}
																		</p>
																		{usuario.status !== 'online' &&
																			usuario.ultimoAcesso && (
																				<span className="text-xs text-muted-foreground">
																					•{' '}
																					{formatarUltimoAcesso(
																						usuario.ultimoAcesso,
																					)}
																				</span>
																			)}
																	</div>
																</div>
																<div className="flex flex-col items-end gap-1">
																	<Circle
																		className={`h-2.5 w-2.5 fill-current ${
																			usuario.status === 'online'
																				? 'text-green-500 animate-pulse'
																				: usuario.status === 'ausente'
																					? 'text-yellow-500'
																					: 'text-gray-400'
																		}`}
																	/>
																</div>
															</div>
														</div>
													))
												) : (
													<div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
														<Search className="h-12 w-12 mb-3 opacity-30" />
														<p className="text-sm font-medium">
															Nenhum usuário encontrado
														</p>
													</div>
												)}
											</div>

											{/* Footer com Status - Design Melhorado */}
											<div className="px-4 py-3 border-t border-border bg-linear-to-r from-muted/50 to-blue-50 dark:to-blue-950">
												<div className="flex items-center justify-between text-xs font-medium">
													<div className="flex items-center gap-5">
														<div className="flex items-center gap-2">
															<div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shadow-lg shadow-green-500/50"></div>
															<span className="text-foreground">
																{usuariosOnline} Online
															</span>
														</div>
														<div className="flex items-center gap-2">
															<div className="w-2.5 h-2.5 rounded-full bg-yellow-500 shadow-lg shadow-yellow-500/50"></div>
															<span className="text-foreground">
																{usuariosAusentes} Ausente
															</span>
														</div>
													</div>
												</div>
											</div>
										</div>
									) : (
										/* Conversa Individual - Design Melhorado */
										<div className="flex-1 flex flex-col">
											{/* Header da Conversa - Design Melhorado */}
											<div className="p-4 border-b border-border flex items-center justify-between bg-linear-to-r from-background to-muted shadow-sm">
												<div className="flex items-center gap-3">
													<Button
														variant="ghost"
														size="sm"
														className="h-9 w-9 p-0 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-all"
														onClick={() => setUsuarioSelecionado(null)}
													>
														<span className="text-xl text-blue-600 dark:text-blue-400 font-bold">
															←
														</span>
													</Button>
													<div className="relative">
														<Avatar className="h-11 w-11 ring-2 ring-blue-100 dark:ring-blue-900 ring-offset-2 ring-offset-background">
															<AvatarFallback className="text-sm font-bold bg-linear-to-br from-blue-500 to-cyan-500 text-white">
																{usuarioSelecionado === GRUPO_ID ? (
																	<UsersRound className="h-5 w-5" />
																) : (
																	usuarioAtual?.nome
																		?.split(' ')
																		.map((n) => n[0])
																		.join('')
																		.substring(0, 2)
																		.toUpperCase()
																)}
															</AvatarFallback>
														</Avatar>
														{usuarioSelecionado !== GRUPO_ID && (
															<div
																className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background shadow-sm ${getStatusColor(usuarioAtual?.status || 'offline')}`}
															></div>
														)}
													</div>
													<div>
														<p className="font-bold text-sm text-foreground">
															{usuarioAtual?.nome}
														</p>
														<p className="text-xs text-muted-foreground font-medium">
															{getStatusText(usuarioAtual?.status || 'offline')}
														</p>
													</div>
												</div>
											</div>

											{/* Mensagens - Design Melhorado */}
											<div className="flex-1 overflow-y-auto p-4 space-y-3 bg-linear-to-b from-muted/30 via-background to-muted/30">
												{mensagensAtuais.length > 0 ? (
													<>
														{mensagensAtuais.map((mensagem) => {
															const ehMinhaMensagem =
																mensagem.remetenteId === user?.id;
															return (
																<div
																	key={mensagem.id}
																	className={`flex ${ehMinhaMensagem ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
																>
																	<div
																		className={`max-w-[80%] rounded-2xl px-4 py-2.5 shadow-md ${
																			ehMinhaMensagem
																				? 'bg-linear-to-br from-blue-600 via-blue-500 to-cyan-500 text-white rounded-br-sm'
																				: 'bg-card border border-border rounded-bl-sm'
																		}`}
																	>
																		{!ehMinhaMensagem && (
																			<p className="text-xs font-bold mb-1 text-blue-600 dark:text-blue-400">
																				{usuarioSelecionado === GRUPO_ID
																					? nomesRemetentes[
																							mensagem.remetenteId
																						] || 'Usuário'
																					: usuarioAtual?.nome}
																			</p>
																		)}

																		{/* Mensagem de texto */}
																		{mensagem.conteudo && (
																			<p
																				className={`text-sm leading-relaxed font-medium wrap-break-word ${!ehMinhaMensagem ? 'text-foreground' : ''}`}
																			>
																				{mensagem.conteudo}
																			</p>
																		)}

																		{/* Arquivo anexado */}
																		{mensagem.arquivo && (
																			<div className="mt-2">
																				{mensagem.arquivo.tipo.startsWith(
																					'image/',
																				) ? (
																					// Preview de imagem com viewer
																					<div
																						onClick={() => {
																							setImagemViewer([
																								// biome-ignore lint/style/noNonNullAssertion: já dentro do guard `mensagem.arquivo && (...)` acima
																								mensagem.arquivo!.url,
																							]);
																							setImagemViewerNome(
																								// biome-ignore lint/style/noNonNullAssertion: já dentro do guard `mensagem.arquivo && (...)` acima
																								mensagem.arquivo!.nome,
																							);
																						}}
																						className="block cursor-pointer group relative"
																					>
																						{/* biome-ignore lint/performance/noImgElement: preview de arquivo/imagem enviada pelo usuário, sem dimensão fixa */}
																						<img
																							src={mensagem.arquivo.url}
																							alt={mensagem.arquivo.nome}
																							className="max-w-full max-h-60 rounded-lg transition-all group-hover:opacity-90 group-hover:scale-[1.02]"
																						/>
																						<div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 rounded-lg">
																							<div className="bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-2">
																								<Eye className="h-4 w-4 text-blue-600" />
																								<span className="text-xs font-semibold text-gray-700">
																									Ver imagem
																								</span>
																							</div>
																						</div>
																					</div>
																				) : (
																					// Link de download para outros arquivos
																					<a
																						href={mensagem.arquivo.url}
																						download={mensagem.arquivo.nome}
																						className={`flex items-center gap-2 p-3 rounded-lg border ${
																							ehMinhaMensagem
																								? 'bg-white/20 border-white/30 hover:bg-white/30'
																								: 'bg-gray-50 border-gray-200 hover:bg-gray-100'
																						} transition-all`}
																					>
																						<Paperclip
																							className={`h-4 w-4 ${ehMinhaMensagem ? 'text-white' : 'text-gray-600'}`}
																						/>
																						<div className="flex-1 min-w-0">
																							<p
																								className={`text-xs font-semibold truncate ${ehMinhaMensagem ? 'text-white' : 'text-gray-900'}`}
																							>
																								{mensagem.arquivo.nome}
																							</p>
																							<p
																								className={`text-xs ${ehMinhaMensagem ? 'text-white/70' : 'text-gray-500'}`}
																							>
																								{(
																									mensagem.arquivo.tamanho /
																									1024
																								).toFixed(1)}{' '}
																								KB
																							</p>
																						</div>
																					</a>
																				)}
																			</div>
																		)}

																		<p
																			className={`text-xs mt-1.5 flex items-center gap-1 ${
																				ehMinhaMensagem
																					? 'text-white/80'
																					: 'text-gray-500'
																			}`}
																		>
																			{format(
																				new Date(mensagem.createdAt),
																				'HH:mm',
																			)}
																			{ehMinhaMensagem && mensagem.lida && (
																				<span className="text-white/80">
																					✓✓
																				</span>
																			)}
																		</p>
																	</div>
																</div>
															);
														})}
														<div ref={messagesEndRef} />
													</>
												) : (
													<div className="flex items-center justify-center h-full">
														<div className="text-center text-gray-400 py-8">
															<div className="h-20 w-20 mx-auto mb-4 rounded-full bg-linear-to-br from-blue-100 to-cyan-100 flex items-center justify-center">
																<MessageCircle className="h-10 w-10 text-blue-500 opacity-50" />
															</div>
															<p className="text-sm font-semibold text-gray-600">
																Nenhuma mensagem ainda
															</p>
															<p className="text-xs mt-1 text-gray-500">
																Envie uma mensagem para iniciar a conversa!
															</p>
														</div>
													</div>
												)}
											</div>

											{/* Input de Mensagem - Design Melhorado */}
											<div className="border-t border-border bg-background shadow-lg">
												{/* Preview de arquivo selecionado */}
												{arquivoSelecionado && (
													<div className="px-4 pt-3 pb-2 border-b border-border bg-blue-50 dark:bg-blue-950">
														<div className="flex items-center gap-2 p-2 bg-background rounded-lg border border-blue-200 dark:border-blue-800">
															<Paperclip className="h-4 w-4 text-blue-600 dark:text-blue-400" />
															<div className="flex-1 min-w-0">
																<p className="text-xs font-semibold truncate text-foreground">
																	{arquivoSelecionado.name}
																</p>
																<p className="text-xs text-muted-foreground">
																	{(arquivoSelecionado.size / 1024).toFixed(1)}{' '}
																	KB
																</p>
															</div>
															<Button
																variant="ghost"
																size="sm"
																className="h-7 w-7 p-0 hover:bg-red-100 dark:hover:bg-red-900"
																onClick={removerArquivo}
															>
																<X className="h-3 w-3 text-red-600 dark:text-red-400" />
															</Button>
														</div>
													</div>
												)}

												{/* Seletor de Emojis */}
												{mostrarEmojis && (
													<div className="px-4 py-3 border-b border-border bg-muted">
														<div className="grid grid-cols-8 gap-2">
															{[
																'😀',
																'😂',
																'😊',
																'😍',
																'🥰',
																'😎',
																'🤔',
																'😴',
																'👍',
																'👏',
																'🙏',
																'❤️',
																'🔥',
																'✨',
																'🎉',
																'💬',
																'📎',
																'📷',
																'📁',
																'✅',
																'❌',
																'⚠️',
																'🚀',
																'💡',
															].map((emoji) => (
																<button
																	key={emoji}
																	onClick={() => inserirEmoji(emoji)}
																	className="text-2xl hover:bg-blue-100 dark:hover:bg-blue-900 p-2 rounded-lg transition-all hover:scale-125"
																>
																	{emoji}
																</button>
															))}
														</div>
													</div>
												)}

												<div className="p-4">
													{/* Input hidden para arquivo */}
													<input
														ref={fileInputRef}
														type="file"
														className="hidden"
														onChange={handleFileSelect}
														accept="image/*,.pdf,.doc,.docx,.txt"
													/>

													<div className="flex items-center gap-2">
														<Button
															variant="ghost"
															size="sm"
															className="h-10 w-10 p-0 shrink-0 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-all"
															onClick={() => fileInputRef.current?.click()}
															disabled={uploadando}
														>
															<Paperclip
																className={`h-4 w-4 ${arquivoSelecionado ? 'text-blue-600 dark:text-blue-400' : 'text-blue-600 dark:text-blue-400'}`}
															/>
														</Button>
														<Button
															variant="ghost"
															size="sm"
															className={`h-10 w-10 p-0 shrink-0 rounded-lg transition-all ${
																mostrarEmojis
																	? 'bg-blue-100 dark:bg-blue-900'
																	: 'hover:bg-blue-100 dark:hover:bg-blue-900'
															}`}
															onClick={() => setMostrarEmojis(!mostrarEmojis)}
														>
															<Smile className="h-4 w-4 text-blue-600 dark:text-blue-400" />
														</Button>
														<Input
															placeholder={
																uploadando
																	? 'Enviando arquivo...'
																	: 'Digite sua mensagem...'
															}
															className="flex-1 h-11 rounded-xl font-medium"
															value={mensagemInput}
															onChange={(e) => setMensagemInput(e.target.value)}
															onKeyPress={(e) => {
																if (e.key === 'Enter' && !e.shiftKey) {
																	e.preventDefault();
																	enviarMensagem();
																}
															}}
															disabled={uploadando}
														/>
														<Button
															size="sm"
															className="h-11 w-11 p-0 shrink-0 bg-linear-to-br from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-700 hover:via-blue-600 hover:to-cyan-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
															onClick={enviarMensagem}
															disabled={
																(!mensagemInput.trim() &&
																	!arquivoSelecionado) ||
																uploadando
															}
														>
															{uploadando ? (
																<div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
															) : (
																<Send className="h-5 w-5" />
															)}
														</Button>
													</div>
												</div>
											</div>
										</div>
									)}
								</div>
							</CardContent>
						)}
					</Card>
				</div>
			)}

			{/* Image Viewer */}
			{imagemViewer && (
				<div
					className="fixed inset-0 z-100 bg-black/95 flex items-center justify-center p-4"
					onClick={() => {
						setImagemViewer(null);
						setImagemViewerNome('');
					}}
				>
					<Button
						variant="ghost"
						size="sm"
						className="absolute top-4 right-4 h-10 w-10 p-0 bg-white/10 hover:bg-white/20 rounded-full text-white"
						onClick={() => {
							setImagemViewer(null);
							setImagemViewerNome('');
						}}
					>
						<X className="h-5 w-5" />
					</Button>
					{/* biome-ignore lint/performance/noImgElement: preview de arquivo/imagem enviada pelo usuário, sem dimensão fixa */}
					<img
						src={imagemViewer[0]}
						alt={imagemViewerNome}
						className="max-w-full max-h-full object-contain"
						onClick={(e) => e.stopPropagation()}
					/>
				</div>
			)}
		</>
	);
}
