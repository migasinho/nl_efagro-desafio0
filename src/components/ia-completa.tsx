'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	ArrowUp,
	Bot,
	Check,
	ChevronLeft,
	ChevronRight,
	Copy,
	Download,
	Globe,
	ImageIcon,
	Loader2,
	MessageSquare,
	MoreHorizontal,
	Paperclip,
	Pencil,
	Plus,
	RefreshCw,
	Search,
	Sparkles,
	Trash2,
	Wand2,
	X,
} from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import { ModuleTutorialButton } from '@/components/module-tutorial-button';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

interface Attachment {
	type: string;
	url?: string;
	name?: string;
	size?: number;
	contextual?: boolean;
}

interface MessageMetadata {
	contextualImage?: boolean;
	generatedImage?: boolean;
	intent?: string;
	model?: string;
	[key: string]: unknown;
}

interface IAChat {
	id: string;
	title: string;
	createdAt: string;
	updatedAt: string;
	isArchived: boolean;
	metadata: Record<string, unknown> | null;
	_count?: {
		messages: number;
	};
}

interface IAMessage {
	id: string;
	role: 'user' | 'assistant' | 'system';
	content: string;
	attachments?: Attachment[];
	metadata?: MessageMetadata;
	createdAt: string;
	sequenceOrder: number;
}

// =====================================================================
// Componente auxiliar: Code Block com botão de copiar
// =====================================================================
function CodeBlock({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	const [copied, setCopied] = useState(false);

	const copyCode = () => {
		const text = extractText(children);
		navigator.clipboard.writeText(text).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		});
	};

	return (
		<div className="relative group my-3">
			<pre
				className={`${className || ''} bg-gray-900 dark:bg-gray-950 text-gray-100 rounded-xl p-4 overflow-x-auto text-sm leading-relaxed`}
			>
				{children}
			</pre>
			<button
				type="button"
				onClick={copyCode}
				className="absolute top-2 right-2 p-1.5 bg-gray-700 hover:bg-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
				title="Copiar código"
			>
				{copied ? (
					<Check className="w-3.5 h-3.5 text-green-400" />
				) : (
					<Copy className="w-3.5 h-3.5 text-gray-300" />
				)}
			</button>
		</div>
	);
}

function extractText(node: React.ReactNode): string {
	if (typeof node === 'string') return node;
	if (typeof node === 'number') return String(node);
	if (Array.isArray(node)) return node.map(extractText).join('');
	if (node && typeof node === 'object' && 'props' in node) {
		const props = (node as { props?: { children?: React.ReactNode } }).props;
		return extractText(props?.children);
	}
	return '';
}

// =====================================================================
// Componente auxiliar: Estágios de Geração de Imagem (ciclagem de texto)
// =====================================================================
function ImageGenerationStages() {
	const stages = [
		'Interpretando seu prompt...',
		'Compondo a cena...',
		'Gerando paleta de cores...',
		'Renderizando detalhes...',
		'Aplicando estilos visuais...',
		'Finalizando imagem...',
	];
	const [stageIdx, setStageIdx] = useState(0);
	const [visible, setVisible] = useState(true);

	useEffect(() => {
		const interval = setInterval(() => {
			setVisible(false);
			setTimeout(() => {
				setStageIdx((prev) => (prev + 1) % stages.length);
				setVisible(true);
			}, 250);
		}, 2200);
		return () => clearInterval(interval);
	}, []);

	return (
		<div className="h-6 flex items-center justify-center">
			<p
				className={`text-sm font-medium bg-gradient-to-r from-emerald-600 via-pink-500 to-orange-400 bg-clip-text text-transparent transition-all duration-200 ${
					visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
				}`}
			>
				{stages[stageIdx]}
			</p>
		</div>
	);
}

// =====================================================================
// Componente auxiliar: Imagem gerada com ações
// =====================================================================
function GeneratedImage({
	src,
	alt,
	isGenerated,
	onEdit,
}: {
	src: string;
	alt: string;
	isGenerated: boolean;
	onEdit?: (url: string) => void;
}) {
	const [expanded, setExpanded] = useState(false);

	return (
		<span className="block my-3">
			<span className="relative inline-block w-full">
				{/* biome-ignore lint/performance/noImgElement: dynamic user-uploaded/AI-generated image, next/image not straightforward here (external/blob src, unknown dimensions, click-to-zoom UX) */}
				<img
					src={src}
					alt={alt || 'Imagem'}
					className="max-w-full h-auto rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 block cursor-zoom-in"
					style={{ maxHeight: '500px', objectFit: 'contain' }}
					onClick={() => setExpanded(true)}
					onKeyDown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							setExpanded(true);
						}
					}}
				/>
			</span>

			{isGenerated && (
				<span className="mt-2 flex items-center gap-2 flex-wrap">
					{onEdit && (
						<button
							type="button"
							onClick={() => onEdit(src)}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
						>
							<Pencil className="w-3 h-3" />
							Editar no canvas
						</button>
					)}
					<a
						href={src}
						download={`imagem-ia-${Date.now()}.png`}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
					>
						<Download className="w-3 h-3" />
						Baixar
					</a>
					<button
						type="button"
						onClick={() => {
							navigator.clipboard.writeText(src);
							toast.success('Link da imagem copiado!');
						}}
						className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
					>
						<Copy className="w-3 h-3" />
						Copiar link
					</button>
				</span>
			)}

			{/* Modal de imagem expandida */}
			{expanded && (
				<div
					className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
					onClick={() => setExpanded(false)}
					onKeyDown={(e) => {
						if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
							setExpanded(false);
						}
					}}
					role="dialog"
					aria-modal="true"
					aria-label={alt || 'Imagem expandida'}
					tabIndex={-1}
				>
					<button
						type="button"
						className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white"
						onClick={() => setExpanded(false)}
					>
						<X className="w-5 h-5" />
					</button>
					{/* biome-ignore lint/performance/noImgElement: dynamic user-uploaded/AI-generated image, next/image not straightforward here (external/blob src, unknown dimensions, lightbox UX) */}
					{/* biome-ignore lint/a11y/noStaticElementInteractions: handlers only stop click/key propagation to the backdrop, image itself has no interactive affordance */}
					<img
						src={src}
						alt={alt}
						className="max-w-full max-h-full object-contain rounded-lg"
						onClick={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
						role="presentation"
					/>
				</div>
			)}
		</span>
	);
}

// =====================================================================
// Componente principal
// =====================================================================
export function IACompleta() {
	const { user } = useAuth();
	const [chats, setChats] = useState<IAChat[]>([]);
	const [selectedChat, setSelectedChat] = useState<IAChat | null>(null);
	const [messages, setMessages] = useState<IAMessage[]>([]);
	const [messageInput, setMessageInput] = useState('');
	const [searchTerm, setSearchTerm] = useState('');
	const [isLoadingChats, setIsLoadingChats] = useState(false);
	const [isLoadingMessages, setIsLoadingMessages] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [attachments, setAttachments] = useState<Attachment[]>([]);
	const [sidebarOpen, setSidebarOpen] = useState(true);
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [isCreatingChat, setIsCreatingChat] = useState(false);
	const [isDragging, setIsDragging] = useState(false);

	// Modal states
	const [isRenamingChat, setIsRenamingChat] = useState(false);
	const [renameValue, setRenameValue] = useState('');
	const [chatToRename, setChatToRename] = useState<IAChat | null>(null);

	// Modo selecionado (chat, image, research)
	const [selectedMode, setSelectedMode] = useState<
		'chat' | 'image' | 'research' | null
	>(null);

	const messagesEndRef = useRef<HTMLDivElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const isCreatingChatRef = useRef(false);

	// =====================================================================
	// Processamento de arquivo de imagem (compartilhado entre upload e drag-drop)
	// =====================================================================
	const processImageFile = useCallback((file: File) => {
		const reader = new FileReader();
		reader.onload = (e) => {
			const imageUrl = e.target?.result as string;
			setAttachments((prev) => [
				...prev,
				{
					type: 'image',
					url: imageUrl,
					name: file.name,
					size: file.size,
				},
			]);
		};
		reader.readAsDataURL(file);
	}, []);

	// =====================================================================
	// Carregar conversas
	// =====================================================================
	const loadChats = useCallback(async () => {
		setIsLoadingChats(true);
		try {
			const params = new URLSearchParams();
			if (searchTerm) params.append('search', searchTerm);
			params.append('archived', 'false');

			const response = await fetch(`/api/ia/chats?${params.toString()}`);
			if (response.ok) {
				const data = await response.json();
				setChats(data.chats || []);
			}
		} catch (error) {
			console.error('Erro ao carregar conversas:', error);
		} finally {
			setIsLoadingChats(false);
		}
	}, [searchTerm]);

	// =====================================================================
	// Carregar mensagens
	// =====================================================================
	const loadMessages = useCallback(async (chatId: string) => {
		setIsLoadingMessages(true);
		try {
			const response = await fetch(`/api/ia/chats/${chatId}`);
			if (response.ok) {
				const data = await response.json();
				const messagesList = data.messages || [];

				const uniqueMessages = messagesList.reduce(
					(acc: IAMessage[], msg: IAMessage) => {
						const exists = acc.some(
							(m) => m.id === msg.id && m.sequenceOrder === msg.sequenceOrder,
						);
						if (!exists) acc.push(msg);
						return acc;
					},
					[],
				);

				uniqueMessages.sort(
					(a: IAMessage, b: IAMessage) => a.sequenceOrder - b.sequenceOrder,
				);

				setMessages(uniqueMessages);
			}
		} catch (error) {
			console.error('Erro ao carregar mensagens:', error);
		} finally {
			setIsLoadingMessages(false);
		}
	}, []);

	// =====================================================================
	// Criar nova conversa
	// =====================================================================
	const createNewChat = useCallback(async () => {
		setIsCreatingChat(true);
		isCreatingChatRef.current = true;
		try {
			const response = await fetch('/api/ia/chats', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title: 'Nova Conversa' }),
			});

			if (response.ok) {
				const newChat = await response.json();
				setChats((prev) => [newChat, ...prev]);
				setSelectedChat(newChat);
				return newChat;
			}
		} catch (error) {
			console.error('Erro ao criar conversa:', error);
			toast.error('Erro ao criar conversa');
			setIsCreatingChat(false);
			isCreatingChatRef.current = false;
		}
		return null;
	}, []);

	// =====================================================================
	// Scroll para o final
	// =====================================================================
	const scrollToBottom = useCallback(() => {
		setTimeout(() => {
			messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
		}, 100);
	}, []);

	// =====================================================================
	// Enviar mensagem — com suporte a Streaming SSE
	// =====================================================================
	const sendMessage = useCallback(async () => {
		if (!messageInput.trim() && attachments.length === 0) return;

		let chatToUse = selectedChat;

		if (!chatToUse) {
			chatToUse = await createNewChat();
			if (!chatToUse) return;
		}

		const currentMessage = messageInput.trim();
		const currentAttachments = [...attachments];
		const currentMode = selectedMode;

		setMessageInput('');
		setAttachments([]);
		setIsSending(true);

		// Optimistic update: adicionar mensagem temporária do usuário + placeholder da IA
		const tempUserId = `temp-user-${Date.now()}`;
		const tempAiId = `temp-ai-${Date.now()}`;

		setMessages((prev) => {
			const tempUserMessage: IAMessage = {
				id: tempUserId,
				role: 'user',
				content: currentMessage || 'Analise esta imagem',
				attachments: currentAttachments,
				createdAt: new Date().toISOString(),
				sequenceOrder: prev.length + 1,
			};
			const tempAiMessage: IAMessage = {
				id: tempAiId,
				role: 'assistant',
				content: '',
				createdAt: new Date().toISOString(),
				sequenceOrder: prev.length + 2,
			};
			return [...prev, tempUserMessage, tempAiMessage];
		});

		scrollToBottom();

		try {
			const response = await fetch(`/api/ia/chats/${chatToUse.id}/messages`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					content: currentMessage || 'Analise esta imagem',
					attachments: currentAttachments,
					mode: currentMode,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				setMessages((prev) => prev.filter((m) => !m.id.startsWith('temp-')));
				toast.error(error.error || 'Erro ao enviar mensagem');
				return;
			}

			const contentType = response.headers.get('content-type') || '';

			if (contentType.includes('text/event-stream')) {
				// =====================================================================
				// STREAMING SSE
				// =====================================================================
				const reader = response.body?.getReader();
				if (!reader) {
					toast.error('Erro ao ler resposta do servidor');
					return;
				}
				const decoder = new TextDecoder();
				let buffer = '';

				while (true) {
					const { done, value } = await reader.read();
					if (done) break;

					buffer += decoder.decode(value, { stream: true });
					const lines = buffer.split('\n');
					buffer = lines.pop() || '';

					for (const line of lines) {
						if (!line.startsWith('data: ')) continue;
						try {
							const event = JSON.parse(line.slice(6));

							if (event.type === 'user') {
								// Substituir mensagem temp do usuário pela real
								setMessages((prev) =>
									prev.map((m) => (m.id === tempUserId ? event.message : m)),
								);
							} else if (event.type === 'delta') {
								// Acumular texto no placeholder da IA
								setMessages((prev) =>
									prev.map((m) =>
										m.id === tempAiId
											? { ...m, content: m.content + event.content }
											: m,
									),
								);
								scrollToBottom();
							} else if (event.type === 'done') {
								// Substituir temp da IA pela mensagem real do DB
								setMessages((prev) => {
									const filtered = prev.filter(
										(m) => !m.id.startsWith('temp-'),
									);
									const combined = [...filtered, event.message];
									combined.sort((a, b) => a.sequenceOrder - b.sequenceOrder);
									return combined;
								});
								setIsCreatingChat(false);
								isCreatingChatRef.current = false;
								loadChats();
							} else if (event.type === 'error') {
								setMessages((prev) => {
									const filtered = prev.filter(
										(m) => !m.id.startsWith('temp-'),
									);
									return [...filtered, event.message].sort(
										(a, b) => a.sequenceOrder - b.sequenceOrder,
									);
								});
							}
						} catch {
							// Ignorar linhas malformadas
						}
					}
				}
			} else {
				// =====================================================================
				// JSON — para respostas de imagem
				// =====================================================================
				const data = await response.json();

				setMessages((prev) => {
					const filtered = prev.filter((m) => !m.id.startsWith('temp-'));
					const existingIds = new Set(
						filtered.map((m) => `${m.id}-${m.sequenceOrder}`),
					);
					const newMessages: IAMessage[] = [];

					if (data.userMessage) {
						const key = `${data.userMessage.id}-${data.userMessage.sequenceOrder}`;
						if (!existingIds.has(key)) newMessages.push(data.userMessage);
					}
					if (data.aiMessage) {
						const key = `${data.aiMessage.id}-${data.aiMessage.sequenceOrder}`;
						if (!existingIds.has(key)) newMessages.push(data.aiMessage);
					}

					const combined = [...filtered, ...newMessages];
					combined.sort((a, b) => a.sequenceOrder - b.sequenceOrder);
					return combined;
				});

				setIsCreatingChat(false);
				isCreatingChatRef.current = false;
				loadChats();
			}
		} catch (error) {
			console.error('Erro ao enviar mensagem:', error);
			setMessages((prev) => prev.filter((m) => !m.id.startsWith('temp-')));
			setIsCreatingChat(false);
			isCreatingChatRef.current = false;
			toast.error('Erro ao enviar mensagem');
		} finally {
			setIsSending(false);
			scrollToBottom();
		}
	}, [
		messageInput,
		attachments,
		selectedChat,
		selectedMode,
		createNewChat,
		loadChats,
		scrollToBottom,
	]);

	// =====================================================================
	// Iniciar nova conversa
	// =====================================================================
	const startNewChat = useCallback(() => {
		setSelectedChat(null);
		setMessages([]);
		setMessageInput('');
		setAttachments([]);
		setIsCreatingChat(false);
		isCreatingChatRef.current = false;
		textareaRef.current?.focus();
	}, []);

	// =====================================================================
	// Deletar conversa
	// =====================================================================
	const deleteChat = useCallback(
		async (chatId: string) => {
			try {
				const response = await fetch(`/api/ia/chats/${chatId}`, {
					method: 'DELETE',
				});

				if (response.ok) {
					setChats((prev) => prev.filter((c) => c.id !== chatId));
					if (selectedChat?.id === chatId) {
						setSelectedChat(null);
						setMessages([]);
					}
					toast.success('Conversa deletada');
				}
			} catch (error) {
				console.error('Erro ao deletar conversa:', error);
				toast.error('Erro ao deletar conversa');
			}
		},
		[selectedChat],
	);

	// =====================================================================
	// Renomear conversa
	// =====================================================================
	const renameChat = useCallback(
		async (chatId: string, newTitle: string) => {
			try {
				const response = await fetch(`/api/ia/chats/${chatId}`, {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ title: newTitle }),
				});

				if (response.ok) {
					const updated = await response.json();
					setChats((prev) =>
						prev.map((c) =>
							c.id === chatId ? { ...c, title: updated.title } : c,
						),
					);
					if (selectedChat?.id === chatId) {
						setSelectedChat((prev) =>
							prev ? { ...prev, title: updated.title } : null,
						);
					}
					setIsRenamingChat(false);
					setChatToRename(null);
					setRenameValue('');
					toast.success('Conversa renomeada');
				}
			} catch (error) {
				console.error('Erro ao renomear conversa:', error);
				toast.error('Erro ao renomear conversa');
			}
		},
		[selectedChat],
	);

	// =====================================================================
	// Upload de arquivo
	// =====================================================================
	const handleFileUpload = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const file = event.target.files?.[0];
			if (!file) return;

			if (file.type.startsWith('image/')) {
				processImageFile(file);
			} else {
				toast.error('Apenas imagens são suportadas no momento');
			}

			if (fileInputRef.current) {
				fileInputRef.current.value = '';
			}
		},
		[processImageFile],
	);

	// =====================================================================
	// Drag-and-Drop
	// =====================================================================
	const handleDragOver = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(true);
	}, []);

	const handleDragLeave = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setIsDragging(false);
	}, []);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			e.stopPropagation();
			setIsDragging(false);

			const file = e.dataTransfer.files[0];
			if (file?.type.startsWith('image/')) {
				processImageFile(file);
				toast.success(`Imagem "${file.name}" adicionada`);
			} else if (file) {
				toast.error('Apenas imagens são suportadas');
			}
		},
		[processImageFile],
	);

	// =====================================================================
	// Copiar mensagem
	// =====================================================================
	const copyMessage = useCallback((messageId: string, content: string) => {
		navigator.clipboard.writeText(content);
		setCopiedId(messageId);
		setTimeout(() => setCopiedId(null), 2000);
	}, []);

	// =====================================================================
	// Regenerar resposta
	// =====================================================================
	const regenerateResponse = useCallback(
		async (messageIndex: number) => {
			if (!selectedChat || messageIndex < 1) return;

			const userMessage = messages[messageIndex - 1];
			if (userMessage?.role !== 'user') return;

			setMessages((prev) => prev.slice(0, messageIndex));
			setIsSending(true);

			const tempAiId = `temp-ai-${Date.now()}`;
			setMessages((prev) => [
				...prev,
				{
					id: tempAiId,
					role: 'assistant',
					content: '',
					createdAt: new Date().toISOString(),
					sequenceOrder: messageIndex + 1,
				},
			]);

			try {
				const response = await fetch(
					`/api/ia/chats/${selectedChat.id}/messages`,
					{
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							content: userMessage.content,
							attachments: userMessage.attachments || [],
						}),
					},
				);

				if (!response.ok) {
					setMessages((prev) => prev.filter((m) => !m.id.startsWith('temp-')));
					return;
				}

				const contentType = response.headers.get('content-type') || '';

				if (contentType.includes('text/event-stream')) {
					const reader = response.body?.getReader();
					if (!reader) {
						toast.error('Erro ao ler resposta do servidor');
						return;
					}
					const decoder = new TextDecoder();
					let buffer = '';

					while (true) {
						const { done, value } = await reader.read();
						if (done) break;

						buffer += decoder.decode(value, { stream: true });
						const lines = buffer.split('\n');
						buffer = lines.pop() || '';

						for (const line of lines) {
							if (!line.startsWith('data: ')) continue;
							try {
								const event = JSON.parse(line.slice(6));
								if (event.type === 'delta') {
									setMessages((prev) =>
										prev.map((m) =>
											m.id === tempAiId
												? { ...m, content: m.content + event.content }
												: m,
										),
									);
								} else if (event.type === 'done') {
									setMessages((prev) => {
										const filtered = prev.filter(
											(m) => !m.id.startsWith('temp-'),
										);
										return [...filtered, event.message].sort(
											(a, b) => a.sequenceOrder - b.sequenceOrder,
										);
									});
								}
							} catch {
								// Ignorar
							}
						}
					}
				} else {
					const data = await response.json();
					if (data.aiMessage) {
						setMessages((prev) => {
							const filtered = prev.filter((m) => !m.id.startsWith('temp-'));
							return [...filtered, data.aiMessage].sort(
								(a, b) => a.sequenceOrder - b.sequenceOrder,
							);
						});
					}
				}
			} catch (error) {
				console.error('Erro ao regenerar:', error);
				setMessages((prev) => prev.filter((m) => !m.id.startsWith('temp-')));
				toast.error('Erro ao regenerar resposta');
			} finally {
				setIsSending(false);
			}
		},
		[selectedChat, messages],
	);

	// =====================================================================
	// Auto-resize textarea
	// =====================================================================
	const handleTextareaChange = useCallback(
		(e: React.ChangeEvent<HTMLTextAreaElement>) => {
			setMessageInput(e.target.value);
			const textarea = e.target;
			textarea.style.height = 'auto';
			textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
		},
		[],
	);

	// =====================================================================
	// Efeitos
	// =====================================================================
	useEffect(() => {
		loadChats();
	}, [loadChats]);

	useEffect(() => {
		if (selectedChat && !isCreatingChat && !isCreatingChatRef.current) {
			loadMessages(selectedChat.id);
		}
	}, [selectedChat, loadMessages, isCreatingChat]);

	useEffect(() => {
		scrollToBottom();
	}, [scrollToBottom]);

	// =====================================================================
	// Helpers de UI
	// =====================================================================
	const formatDate = (dateStr: string) => {
		const date = new Date(dateStr);
		const now = new Date();
		const diffDays = Math.floor(
			(now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24),
		);

		if (diffDays === 0) return 'Hoje';
		if (diffDays === 1) return 'Ontem';
		if (diffDays < 7) return format(date, 'EEEE', { locale: ptBR });
		return format(date, 'dd/MM/yyyy', { locale: ptBR });
	};

	const groupedChats = chats.reduce(
		(groups, chat) => {
			const dateKey = formatDate(chat.updatedAt);
			if (!groups[dateKey]) groups[dateKey] = [];
			groups[dateKey].push(chat);
			return groups;
		},
		{} as Record<string, IAChat[]>,
	);

	// =====================================================================
	// Renderizar mensagem
	// =====================================================================
	const renderMessage = (message: IAMessage, index: number) => {
		const isUser = message.role === 'user';
		const isLoading = message.id.startsWith('temp-ai-') && !message.content;
		const hasAttachments =
			message.attachments && message.attachments.length > 0;

		// Detectar se está gerando/editando imagem para o loading especial
		let isGeneratingImage = false;
		if (isLoading && index > 0) {
			const previousMessage = messages[index - 1];
			if (previousMessage?.role === 'user') {
				const userText = previousMessage.content.toLowerCase();
				const hasImgAttachments = !!previousMessage.attachments?.some(
					(att: Attachment) => att.type === 'image',
				);

				const imageGenKeywords = [
					'gerar imagem',
					'criar imagem',
					'gerar foto',
					'criar foto',
					'gerar uma imagem',
					'criar uma imagem',
					'imagem de',
					'foto de',
					'generate image',
					'create image',
					'draw',
					'illustrate',
				];
				const imageEditKeywords = [
					'editar imagem',
					'edite a imagem',
					'modificar imagem',
					'alterar imagem',
					'mudar imagem',
					'transformar imagem',
					'edit image',
					'modify image',
					'change image',
				];

				isGeneratingImage =
					imageGenKeywords.some((kw) => userText.includes(kw)) ||
					imageEditKeywords.some((kw) => userText.includes(kw)) ||
					(hasImgAttachments &&
						imageEditKeywords.some((kw) => userText.includes(kw))) ||
					!!previousMessage.metadata?.contextualImage;
			}
		}

		// Detectar se esta mensagem de IA é uma imagem gerada/editada
		const isGeneratedImageMessage =
			!isUser &&
			(message.metadata?.generatedImage ||
				message.metadata?.intent === 'generate_image' ||
				message.metadata?.intent === 'edit_image' ||
				message.content?.includes('![Imagem Gerada]') ||
				message.content?.includes('![Imagem Editada]'));

		// Nome do modelo para exibição
		const modelDisplay = message.metadata?.model
			? message.metadata.model
					.split('/')
					.pop()
					?.replace(/-preview$/, '') || ''
			: '';

		return (
			<div
				key={`msg-${message.id}-${message.sequenceOrder}-${index}`}
				className="py-5 px-4"
			>
				<div className="max-w-4xl mx-auto w-full overflow-hidden">
					{isUser ? (
						/* Mensagem do usuário */
						<div className="flex justify-end gap-3 animate-modal-bubble-user">
							<div className="flex flex-col items-end max-w-[80%] md:max-w-[70%] min-w-0">
								{/* Indicador de edição contextual */}
								{message.metadata?.contextualImage && (
									<div className="text-xs text-emerald-500 dark:text-emerald-400 mb-1 flex items-center gap-1">
										<Wand2 className="w-3 h-3" />
										Editando imagem anterior
									</div>
								)}

								{/* Anexos */}
								{hasAttachments && (
									<div className="mb-2 flex flex-wrap gap-2 justify-end">
										{message.attachments
											?.filter((att) => !att.contextual)
											.map((att, idx) => (
												<div
													// biome-ignore lint/suspicious/noArrayIndexKey: message attachments have no stable id field, list is immutable once rendered
													key={idx}
													className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700"
												>
													{att.type === 'image' && (
														// biome-ignore lint/performance/noImgElement: dynamic user-uploaded/AI image attachment, next/image not straightforward here
														<img
															src={att.url}
															alt={att.name || 'Anexo'}
															className="max-w-xs max-h-48 object-contain rounded-lg"
														/>
													)}
												</div>
											))}
									</div>
								)}

								{/* Conteúdo */}
								{message.content && (
									<div className="bg-gradient-to-br from-emerald-600 to-lime-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm max-w-full">
										<p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
											{message.content}
										</p>
									</div>
								)}
							</div>

							{/* Avatar do Usuário */}
							<div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br from-emerald-600 to-lime-600 shadow-sm">
								<span className="text-white text-sm font-medium">
									{user?.nome?.charAt(0)?.toUpperCase() || 'U'}
								</span>
							</div>
						</div>
					) : (
						/* Mensagem da IA */
						<div className="flex justify-start gap-3 animate-modal-bubble-ia">
							{/* Avatar da IA */}
							<div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br from-emerald-600 to-lime-600 shadow-sm shadow-emerald-500/20">
								<Sparkles className="w-4 h-4 text-white" />
							</div>

							<div className="flex flex-col flex-1 min-w-0 max-w-[85%] w-full">
								{/* Nome + modelo */}
								<div className="flex items-center gap-2 mb-1">
									<span className="font-semibold text-sm text-foreground">
										IA
									</span>
									{modelDisplay && (
										<span className="text-xs text-emerald-600/70 dark:text-emerald-400/70 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/30">
											{modelDisplay}
										</span>
									)}
								</div>

								{/* Conteúdo ou Loading */}
								{isLoading ? (
									isGeneratingImage ? (
										/* ============================================================
										   LOADING DE GERAÇÃO DE IMAGEM — Design dinâmico e completo
										   ============================================================ */
										<div className="bg-white dark:bg-gray-800/90 rounded-2xl rounded-tl-sm shadow-sm overflow-hidden border border-emerald-100/60 dark:border-emerald-900/30 max-w-sm">
											{/* Barra de progresso no topo */}
											<div className="h-0.5 w-full overflow-hidden bg-emerald-100 dark:bg-emerald-950/60">
												<div className="h-full bg-gradient-to-r from-emerald-500 via-pink-500 to-orange-400 animate-progress-bar" />
											</div>

											<div className="px-6 py-7 flex flex-col items-center gap-5">
												{/* Animação central com orbitação */}
												<div className="relative w-28 h-28 flex items-center justify-center">
													{/* Anel externo girando */}
													<div
														className="absolute inset-0 rounded-full border-2 border-dashed border-emerald-300/60 dark:border-emerald-700/40"
														style={{ animation: 'spin 4s linear infinite' }}
													/>
													{/* Anel médio girando ao contrário */}
													<div
														className="absolute inset-4 rounded-full border-2 border-dotted border-pink-400/50 dark:border-pink-600/40"
														style={{
															animation: 'spin 2.5s linear infinite reverse',
														}}
													/>
													{/* Glow blur atrás */}
													<div className="absolute inset-8 rounded-xl bg-gradient-to-br from-emerald-500 via-pink-500 to-orange-400 blur-md opacity-50 animate-pulse" />
													{/* Core gradiente */}
													<div className="absolute inset-8 rounded-xl bg-gradient-to-br from-emerald-600 via-pink-500 to-orange-400 flex items-center justify-center shadow-lg">
														<ImageIcon className="w-5 h-5 text-white" />
													</div>
													{/* Partículas orbitando */}
													<div className="absolute top-0.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
													<div
														className="absolute bottom-1 right-[22%] w-2 h-2 bg-pink-500 rounded-full animate-ping"
														style={{ animationDelay: '0.4s' }}
													/>
													<div
														className="absolute top-[30%] -right-0.5 w-2 h-2 bg-orange-400 rounded-full animate-ping"
														style={{ animationDelay: '0.8s' }}
													/>
													<div
														className="absolute top-[55%] -left-0.5 w-1.5 h-1.5 bg-lime-400 rounded-full animate-ping"
														style={{ animationDelay: '1.2s' }}
													/>
												</div>

												{/* Texto ciclando de estágio */}
												<ImageGenerationStages />

												{/* Barras de frequência animadas */}
												<div className="flex items-end justify-center gap-1">
													{[
														16, 32, 24, 44, 28, 52, 20, 40, 48, 24, 36, 44, 20,
														30, 38, 18,
													].map((h, i) => {
														const clrs = [
															'bg-emerald-400/70',
															'bg-pink-400/70',
															'bg-orange-300/70',
															'bg-lime-400/70',
														];
														return (
															<div
																// biome-ignore lint/suspicious/noArrayIndexKey: static fixed-size decorative bar list, never reordered/filtered
																key={i}
																className={`w-1 rounded-full animate-pulse ${clrs[i % 4]}`}
																style={{
																	height: `${h}px`,
																	animationDelay: `${(i * 0.08) % 0.9}s`,
																	animationDuration: `${0.7 + (i % 5) * 0.15}s`,
																}}
															/>
														);
													})}
												</div>
											</div>
										</div>
									) : (
										/* Loading padrão — chat/pesquisa */
										<div className="inline-flex items-center gap-3 bg-white dark:bg-gray-800/80 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100/60 dark:border-gray-700/30">
											<div className="flex gap-1 items-center">
												{[0, 150, 300].map((delay, i) => (
													<span
														// biome-ignore lint/suspicious/noArrayIndexKey: static fixed-size decorative dot list, never reordered/filtered
														key={i}
														className="w-2 h-2 bg-gradient-to-b from-emerald-500 to-lime-500 rounded-full animate-bounce"
														style={{ animationDelay: `${delay}ms` }}
													/>
												))}
											</div>
											<span className="text-sm text-muted-foreground">
												Pensando...
											</span>
										</div>
									)
								) : (
									<div className="bg-white dark:bg-gray-800/90 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm max-w-full overflow-hidden border border-gray-100/60 dark:border-gray-700/30">
										<div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-gray-900 dark:prose-headings:text-gray-100 prose-p:text-gray-800 dark:prose-p:text-gray-200 prose-strong:text-gray-900 dark:prose-strong:text-gray-100 prose-ul:text-gray-800 dark:prose-ul:text-gray-200 prose-code:text-emerald-600 dark:prose-code:text-emerald-400 break-words">
											<ReactMarkdown
												remarkPlugins={[remarkGfm]}
												components={{
													p: ({ children }) => (
														<p className="mb-3 last:mb-0 leading-relaxed break-words">
															{children}
														</p>
													),
													h1: ({ children }) => (
														<h1 className="text-xl font-bold mb-2 mt-4 first:mt-0">
															{children}
														</h1>
													),
													h2: ({ children }) => (
														<h2 className="text-lg font-bold mb-2 mt-4 first:mt-0">
															{children}
														</h2>
													),
													h3: ({ children }) => (
														<h3 className="text-base font-semibold mb-2 mt-3 first:mt-0">
															{children}
														</h3>
													),
													ul: ({ children }) => (
														<ul className="list-disc list-inside mb-3 space-y-1">
															{children}
														</ul>
													),
													ol: ({ children }) => (
														<ol className="list-decimal list-inside mb-3 space-y-1">
															{children}
														</ol>
													),
													li: ({ children }) => (
														<li className="ml-2">{children}</li>
													),
													strong: ({ children }) => (
														<strong className="font-semibold">
															{children}
														</strong>
													),
													em: ({ children }) => (
														<em className="italic">{children}</em>
													),
													code: ({ children, className }) => {
														const isInline = !className;
														return isInline ? (
															<code className="bg-gray-100 dark:bg-gray-900 px-1.5 py-0.5 rounded text-sm font-mono break-all">
																{children}
															</code>
														) : (
															<code className={className}>{children}</code>
														);
													},
													pre: ({ children }) => (
														<CodeBlock>{children}</CodeBlock>
													),
													blockquote: ({ children }) => (
														<blockquote className="border-l-4 border-emerald-500 pl-4 my-3 italic text-gray-600 dark:text-gray-400">
															{children}
														</blockquote>
													),
													hr: () => (
														<hr className="my-4 border-gray-300 dark:border-gray-700" />
													),
													table: ({ children }) => (
														<div className="overflow-x-auto my-3">
															<table className="w-full text-sm border-collapse">
																{children}
															</table>
														</div>
													),
													th: ({ children }) => (
														<th className="border border-gray-300 dark:border-gray-600 px-3 py-2 bg-gray-100 dark:bg-gray-700 font-semibold text-left">
															{children}
														</th>
													),
													td: ({ children }) => (
														<td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
															{children}
														</td>
													),
													img: ({ src, alt }) => {
														const srcStr = typeof src === 'string' ? src : '';
														if (!srcStr || srcStr.trim() === '') return null;
														const isGenerated =
															isGeneratedImageMessage ||
															alt?.includes('gerada') ||
															alt?.includes('editada') ||
															alt?.includes('Gerada') ||
															alt?.includes('Editada');

														return (
															<GeneratedImage
																src={srcStr}
																alt={alt || 'Imagem'}
																isGenerated={!!isGenerated}
															/>
														);
													},
													a: ({ href, children }) => (
														<a
															href={href}
															target="_blank"
															rel="noopener noreferrer"
															className="text-emerald-600 dark:text-emerald-400 hover:underline break-all"
														>
															{children || href}
														</a>
													),
												}}
											>
												{message.content}
											</ReactMarkdown>
										</div>
									</div>
								)}

								{/* Ações da mensagem da IA */}
								{!isLoading && message.content && (
									<div className="flex items-center gap-1 mt-2">
										<Button
											variant="ghost"
											size="sm"
											className="h-7 px-2 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 text-xs"
											onClick={() => copyMessage(message.id, message.content)}
										>
											{copiedId === message.id ? (
												<>
													<Check className="w-3 h-3 mr-1 text-green-500" />
													Copiado
												</>
											) : (
												<>
													<Copy className="w-3 h-3 mr-1" />
													Copiar
												</>
											)}
										</Button>
										<Button
											variant="ghost"
											size="sm"
											className="h-7 px-2 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 text-xs"
											onClick={() => regenerateResponse(index)}
											disabled={isSending}
										>
											<RefreshCw className="w-3 h-3 mr-1" />
											Regenerar
										</Button>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			</div>
		);
	};

	// =====================================================================
	// Sugestões da tela inicial
	// =====================================================================
	const suggestions = [
		{
			icon: '✍️',
			text: 'Escreva um texto profissional',
			prompt: 'Escreva um texto profissional sobre ',
		},
		{
			icon: '💡',
			text: 'Explique um conceito',
			prompt: 'Explique de forma simples e clara: ',
		},
		{
			icon: '🎨',
			text: 'Gere uma imagem criativa',
			prompt: 'Gere uma imagem de ',
		},
		{
			icon: '🌐',
			text: 'Pesquise na web',
			prompt: 'Pesquise as últimas notícias sobre ',
		},
		{
			icon: '💻',
			text: 'Ajude com código',
			prompt: 'Como implementar em JavaScript: ',
		},
		{
			icon: '📊',
			text: 'Analise ou resuma',
			prompt: 'Analise e resuma o seguinte: ',
		},
	];

	// =====================================================================
	// RENDER
	// =====================================================================
	return (
		<div className="flex h-[calc(100vh-4rem)] bg-background overflow-hidden rounded-xl border border-border shadow-sm">
			{/* Sidebar */}
			<div
				className={`${sidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 flex-shrink-0 border-r border-border bg-muted/30 overflow-hidden relative`}
			>
				<div className="flex flex-col h-full w-72">
					{/* Header Sidebar */}
					<div className="p-4 border-b border-border bg-gradient-to-b from-emerald-50/60 to-transparent dark:from-emerald-950/30">
						{/* Logo */}
						<div className="flex items-center gap-2.5 mb-3">
							<div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-lime-600 flex items-center justify-center shadow-sm flex-shrink-0">
								<Sparkles className="w-4 h-4 text-white" />
							</div>
							<span className="font-bold text-sm bg-gradient-to-r from-emerald-700 to-lime-600 dark:from-emerald-400 dark:to-lime-400 bg-clip-text text-transparent">
								IA Completa
							</span>
						</div>

						<div className="flex items-center gap-2">
							<Button
								data-tutorial="ia-nova-conversa"
								onClick={startNewChat}
								className="flex-1 justify-start gap-2 bg-white dark:bg-gray-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-gray-800 dark:text-gray-200 border border-border hover:border-emerald-300 dark:hover:border-emerald-700/60 shadow-sm transition-all text-sm"
							>
								<Plus className="w-4 h-4" />
								Nova conversa
							</Button>
							<Button
								variant="ghost"
								size="sm"
								className="h-9 w-9 p-0 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 border border-border hover:border-emerald-300 dark:hover:border-emerald-700/40 shadow-sm flex-shrink-0 transition-all"
								onClick={() => setSidebarOpen(!sidebarOpen)}
								title={sidebarOpen ? 'Ocultar conversas' : 'Mostrar conversas'}
							>
								{sidebarOpen ? (
									<ChevronLeft className="w-4 h-4" />
								) : (
									<ChevronRight className="w-4 h-4" />
								)}
							</Button>
						</div>
					</div>

					{/* Search */}
					<div className="p-3">
						<div className="relative">
							<Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
							<Input
								placeholder="Pesquisar conversas..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="pl-9 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
							/>
						</div>
					</div>

					{/* Lista de Conversas */}
					<div data-tutorial="ia-historico" className="flex-1 overflow-y-auto">
						{isLoadingChats ? (
							<div className="flex items-center justify-center py-8">
								<Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
							</div>
						) : chats.length === 0 ? (
							<div className="px-4 py-8 text-center text-gray-500">
								<MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-50" />
								<p className="text-sm">Nenhuma conversa ainda</p>
							</div>
						) : (
							<div className="px-2 py-1">
								{Object.entries(groupedChats).map(([date, dateChats]) => (
									<div key={date} className="mb-4">
										<div className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
											{date}
										</div>
										{dateChats.map((chat) => (
											// biome-ignore lint/a11y/useSemanticElements: cannot be a <button> because it contains a nested interactive DropdownMenu trigger (button-in-button is invalid HTML)
											<div
												key={chat.id}
												onClick={() => setSelectedChat(chat)}
												onKeyDown={(e) => {
													if (e.key === 'Enter' || e.key === ' ') {
														e.preventDefault();
														setSelectedChat(chat);
													}
												}}
												role="button"
												tabIndex={0}
												className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
													selectedChat?.id === chat.id
														? 'bg-gradient-to-r from-emerald-100 to-lime-100/60 dark:from-emerald-900/40 dark:to-lime-900/20 text-emerald-900 dark:text-emerald-100 border border-emerald-200/60 dark:border-emerald-700/40 shadow-sm'
														: 'hover:bg-gray-100 dark:hover:bg-gray-800/60 text-gray-700 dark:text-gray-300 border border-transparent'
												}`}
											>
												<MessageSquare className="w-4 h-4 flex-shrink-0 opacity-60" />
												<span className="flex-1 text-sm truncate">
													{chat.title}
												</span>
												<DropdownMenu>
													<DropdownMenuTrigger asChild>
														<Button
															variant="ghost"
															size="sm"
															className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
															onClick={(e) => e.stopPropagation()}
														>
															<MoreHorizontal className="w-4 h-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end" className="w-48">
														<DropdownMenuItem
															onClick={(e) => {
																e.stopPropagation();
																setChatToRename(chat);
																setRenameValue(chat.title);
																setIsRenamingChat(true);
															}}
														>
															<Pencil className="w-4 h-4 mr-2" />
															Renomear
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															onClick={(e) => {
																e.stopPropagation();
																if (
																	confirm(
																		'Tem certeza que deseja deletar esta conversa?',
																	)
																) {
																	deleteChat(chat.id);
																}
															}}
															className="text-red-600"
														>
															<Trash2 className="w-4 h-4 mr-2" />
															Deletar
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</div>
										))}
									</div>
								))}
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Área Principal */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: drag-and-drop file upload is a progressive enhancement over the main content area; an accessible file input (fileInputRef) already covers keyboard/AT users */}
			<div
				className="flex-1 flex flex-col min-w-0 relative"
				onDragOver={handleDragOver}
				onDragLeave={handleDragLeave}
				onDrop={handleDrop}
			>
				{/* Overlay de drag-and-drop */}
				{isDragging && (
					<div className="absolute inset-0 z-50 bg-emerald-500/10 border-2 border-dashed border-emerald-500 rounded-lg flex items-center justify-center pointer-events-none">
						<div className="text-center">
							<ImageIcon className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
							<p className="text-emerald-600 dark:text-emerald-400 font-medium">
								Solte a imagem aqui
							</p>
						</div>
					</div>
				)}

				{/* Header */}
				<div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
					<div className="flex items-center gap-3">
						{!sidebarOpen && (
							<Button
								variant="ghost"
								size="sm"
								className="h-9 w-9 p-0 hover:bg-gray-100 dark:hover:bg-gray-800"
								onClick={() => setSidebarOpen(true)}
								title="Mostrar conversas"
							>
								<ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
							</Button>
						)}
						<div className="p-1.5 bg-gradient-to-br from-emerald-600 to-lime-600 rounded-lg shadow-sm shadow-emerald-500/20">
							<Sparkles className="w-4 h-4 text-white" />
						</div>
						<h2 className="font-semibold text-foreground truncate max-w-md">
							{selectedChat?.title || 'IA Completa'}
						</h2>
					</div>
					<ModuleTutorialButton moduleId="ia-completa" />
				</div>

				{/* Mensagens ou Tela Inicial */}
				<div data-tutorial="ia-chat" className="flex-1 overflow-y-auto">
					{!selectedChat && messages.length === 0 ? (
						<div className="flex flex-col items-center justify-center h-full px-4 py-8 overflow-y-auto">
							<div className="max-w-2xl w-full text-center">
								{/* Logo animado */}
								<div className="mb-8 animate-fade-up">
									<div className="relative inline-flex items-center justify-center">
										<div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-600 via-lime-600 to-pink-600 flex items-center justify-center shadow-xl shadow-emerald-500/30">
											<Sparkles className="w-10 h-10 text-white" />
										</div>
										<div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-600 via-lime-600 to-pink-600 blur-xl opacity-25 scale-110 -z-10" />
									</div>
								</div>

								{/* Saudação com animação */}
								<h1
									className="text-4xl font-bold mb-3 animate-fade-up"
									style={{ animationDelay: '60ms', animationFillMode: 'both' }}
								>
									<span className="bg-gradient-to-r from-emerald-600 via-lime-500 to-pink-500 dark:from-emerald-400 dark:via-lime-400 dark:to-pink-400 bg-clip-text text-transparent">
										Olá, {user?.nome?.split(' ')[0] || 'usuário'}! 👋
									</span>
								</h1>
								<p
									className="text-lg text-muted-foreground mb-10 animate-fade-up"
									style={{ animationDelay: '120ms', animationFillMode: 'both' }}
								>
									Com o que posso te ajudar hoje?
								</p>

								{/* Sugestões com stagger animation */}
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-w-2xl mx-auto">
									{suggestions.map((suggestion, idx) => (
										<button
											type="button"
											key={suggestion.text}
											onClick={() => setMessageInput(suggestion.prompt)}
											className="flex items-start gap-3 p-4 rounded-xl border border-border hover:border-emerald-300 dark:hover:border-emerald-700/60 hover:bg-accent/40 transition-all text-left group bg-card shadow-sm hover:shadow-md hover:-translate-y-0.5"
											style={{
												animation: `fade-up 0.4s ease-out ${180 + idx * 60}ms both`,
											}}
										>
											<span className="w-9 h-9 rounded-lg flex items-center justify-center text-lg bg-gradient-to-br from-emerald-100 to-lime-100 dark:from-emerald-900/40 dark:to-lime-900/30 group-hover:from-emerald-200 group-hover:to-lime-200 dark:group-hover:from-emerald-800/40 dark:group-hover:to-lime-800/30 transition-all flex-shrink-0 shadow-sm">
												{suggestion.icon}
											</span>
											<span className="text-sm text-foreground font-medium leading-snug pt-1">
												{suggestion.text}
											</span>
										</button>
									))}
								</div>

								{/* Dica */}
								<p
									className="text-xs text-muted-foreground mt-8 animate-fade-up"
									style={{ animationDelay: '540ms', animationFillMode: 'both' }}
								>
									💡 Dica: arraste e solte imagens para analisar ou editar com
									IA
								</p>
							</div>
						</div>
					) : (
						<div className="py-4">
							{isLoadingMessages ? (
								<div className="flex items-center justify-center py-20">
									<Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
								</div>
							) : messages.length === 0 ? (
								<div className="flex flex-col items-center justify-center py-20 text-gray-500">
									<Bot className="w-12 h-12 mb-3 opacity-50" />
									<p>Nenhuma mensagem ainda</p>
									<p className="text-sm">Envie uma mensagem para começar</p>
								</div>
							) : (
								<>
									{messages.map((msg, idx) => renderMessage(msg, idx))}
									<div ref={messagesEndRef} />
								</>
							)}
						</div>
					)}
				</div>

				{/* Área de Input */}
				<div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
					<div className="max-w-3xl mx-auto">
						{/* Preview de Anexos */}
						{attachments.length > 0 && (
							<div className="flex gap-2 mb-3 flex-wrap">
								{attachments.map((att, idx) => (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: ephemeral pending-upload list with no stable id; removed/added only by index before send
										key={idx}
										className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 group"
									>
										{att.type === 'image' && (
											// biome-ignore lint/performance/noImgElement: dynamic user-uploaded image preview (data URL), next/image not straightforward here
											<img
												src={att.url}
												alt={att.name}
												className="w-20 h-20 object-cover"
											/>
										)}
										<button
											type="button"
											onClick={() =>
												setAttachments((prev) =>
													prev.filter((_, i) => i !== idx),
												)
											}
											className="absolute top-1 right-1 p-1 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
										>
											<X className="w-3 h-3 text-white" />
										</button>
									</div>
								))}
							</div>
						)}

						{/* Seletor de Modo */}
						{!selectedMode ? (
							<div className="flex items-center gap-2 mb-2 justify-center">
								<Button
									variant="outline"
									size="sm"
									className="h-9 px-4 text-xs border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 hover:border-emerald-400"
									onClick={() => setSelectedMode('image')}
								>
									<ImageIcon className="w-4 h-4 mr-2" />
									Criar/Editar Imagem
								</Button>
								<Button
									variant="outline"
									size="sm"
									className="h-9 px-4 text-xs border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 hover:border-blue-400"
									onClick={() => setSelectedMode('research')}
								>
									<Globe className="w-4 h-4 mr-2" />
									Pesquisar na Web
								</Button>
							</div>
						) : (
							<div className="flex items-center gap-2 mb-2 justify-center">
								<div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg border border-emerald-300 dark:border-emerald-700">
									{selectedMode === 'image' && (
										<>
											<ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
											<span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
												Modo: Criar/Editar Imagem
											</span>
										</>
									)}
									{selectedMode === 'research' && (
										<>
											<Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
											<span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
												Modo: Pesquisa Web
											</span>
										</>
									)}
									<Button
										variant="ghost"
										size="sm"
										className="h-5 w-5 p-0 hover:bg-emerald-200 dark:hover:bg-emerald-800"
										onClick={() => setSelectedMode(null)}
									>
										<X className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
									</Button>
								</div>
							</div>
						)}

						{/* Input Container */}
						<div
							className={`relative flex items-end gap-2 bg-gray-100 dark:bg-gray-800 rounded-2xl p-2 border transition-all ${
								isDragging
									? 'border-emerald-500 ring-2 ring-emerald-500/20'
									: 'border-gray-200 dark:border-gray-700 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
							}`}
						>
							{/* Botão de Anexo */}
							<input
								ref={fileInputRef}
								type="file"
								accept="image/*"
								className="hidden"
								onChange={handleFileUpload}
							/>
							<Button
								variant="ghost"
								size="sm"
								className="h-10 w-10 p-0 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 flex-shrink-0"
								onClick={() => fileInputRef.current?.click()}
								title="Anexar imagem"
							>
								<Paperclip className="w-5 h-5" />
							</Button>

							{/* Textarea */}
							<textarea
								ref={textareaRef}
								value={messageInput}
								onChange={handleTextareaChange}
								onKeyDown={(e) => {
									if (e.key === 'Enter' && !e.shiftKey) {
										e.preventDefault();
										sendMessage();
									}
								}}
								placeholder={
									selectedMode === 'image'
										? 'Descreva a imagem que deseja gerar ou editar...'
										: selectedMode === 'research'
											? 'Pesquise sobre qualquer assunto...'
											: 'Pergunte qualquer coisa... (Enter para enviar, Shift+Enter para nova linha)'
								}
								rows={1}
								className="flex-1 bg-transparent border-none resize-none text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:outline-none py-2.5 px-2 max-h-48"
								disabled={isSending}
							/>

							{/* Botão de Enviar */}
							<Button
								onClick={sendMessage}
								disabled={
									isSending ||
									(!messageInput.trim() && attachments.length === 0)
								}
								className={`h-10 w-10 p-0 rounded-xl flex-shrink-0 transition-all ${
									messageInput.trim() || attachments.length > 0
										? 'bg-gradient-to-r from-emerald-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700 text-white shadow-lg'
										: 'bg-gray-200 dark:bg-gray-700 text-gray-400'
								}`}
							>
								{isSending ? (
									<Loader2 className="w-5 h-5 animate-spin" />
								) : (
									<ArrowUp className="w-5 h-5" />
								)}
							</Button>
						</div>

						{/* Footer */}
						<p className="text-xs text-center text-gray-400 mt-3">
							A IA pode cometer erros. Verifique informações importantes.
						</p>
					</div>
				</div>
			</div>

			{/* Modal de Renomear */}
			<Dialog open={isRenamingChat} onOpenChange={setIsRenamingChat}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Renomear conversa</DialogTitle>
					</DialogHeader>
					<div className="space-y-4 py-4">
						<Input
							value={renameValue}
							onChange={(e) => setRenameValue(e.target.value)}
							placeholder="Nome da conversa"
							onKeyDown={(e) => {
								if (e.key === 'Enter' && chatToRename && renameValue.trim()) {
									renameChat(chatToRename.id, renameValue.trim());
								}
							}}
						/>
						<div className="flex justify-end gap-2">
							<Button
								variant="outline"
								onClick={() => {
									setIsRenamingChat(false);
									setChatToRename(null);
									setRenameValue('');
								}}
							>
								Cancelar
							</Button>
							<Button
								onClick={() => {
									if (chatToRename && renameValue.trim()) {
										renameChat(chatToRename.id, renameValue.trim());
									}
								}}
								disabled={!renameValue.trim()}
								className="bg-gradient-to-r from-emerald-600 to-pink-600"
							>
								Salvar
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
