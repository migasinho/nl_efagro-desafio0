'use client';

import {
	AlertTriangle,
	ArrowRight,
	Bot,
	Calendar,
	CheckCircle,
	Database,
	Download,
	Edit,
	Eye,
	FileText,
	HardDrive,
	Image,
	Loader2 as LoaderIcon,
	Lock,
	MessageSquare,
	Package,
	RefreshCw,
	RotateCcw,
	Save,
	Settings,
	Shield,
	Smartphone,
	Trash2,
	Upload,
	UserPlus,
	Users,
	Webhook,
	Wifi,
	WifiOff,
	XCircle,
} from 'lucide-react';
import dynamic from 'next/dynamic';

const SchemaValidation = dynamic(() => import('./schema-validation'), {
	ssr: false,
});
const isDev = process.env.NODE_ENV !== 'production';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import { ContadorEnvio } from '@/components/contador/contador-envio';
import {
	CertificadoFiscalForm,
	ConfiguracaoFiscalForm,
	ControleFiscalForm,
	PadroesFiscaisForm,
	VincularEmpresaEnotas,
} from '@/components/controle-fiscal-forms';
import type {
	ModeloPermissoes,
	UserSystem,
} from '@/components/estoque-context';
import { useEstoque } from '@/components/estoque-context';
import { useNavigation } from '@/components/navigation-context';
import { NfeInutilizacao } from '@/components/nfe-inutilizacao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCompanyLogo } from '@/hooks/use-company-logo';
import { useSocket } from '@/hooks/use-socket';
import {
	getDefaultPermissionsForCargo,
	mergeWithDefaults,
} from '@/lib/default-permissions';
import {
	getRequiredPlanFor,
	hasPlanOrAbove,
	PLAN_LABELS,
	type PlanType,
} from '@/lib/plan-features';

function LogoEmpresaTab() {
	const { logoUrl, refresh } = useCompanyLogo();
	const [uploading, setUploading] = useState(false);
	const [removing, setRemoving] = useState(false);

	async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith('image/')) {
			toast.error('Apenas imagens são permitidas');
			return;
		}

		setUploading(true);
		try {
			const formData = new FormData();
			formData.append('file', file);
			formData.append('pasta', 'loja');

			const uploadRes = await fetch('/api/upload-imagem', {
				method: 'POST',
				body: formData,
			});

			if (!uploadRes.ok) throw new Error('Falha no upload');
			const { url } = await uploadRes.json();

			const saveRes = await fetch('/api/company-logo', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ logoUrl: url }),
			});

			if (!saveRes.ok) throw new Error('Falha ao salvar');

			await refresh();
			toast.success('Logo atualizada com sucesso!');
		} catch {
			toast.error('Erro ao fazer upload da logo');
		} finally {
			setUploading(false);
			e.target.value = '';
		}
	}

	async function handleRemove() {
		setRemoving(true);
		try {
			const res = await fetch('/api/company-logo', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ logoUrl: null }),
			});

			if (!res.ok) throw new Error('Falha ao remover');

			await refresh();
			toast.success('Logo removida. Será usada a logo padrão.');
		} catch {
			toast.error('Erro ao remover logo');
		} finally {
			setRemoving(false);
		}
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Image className="h-5 w-5" />
					Logo da Empresa
				</CardTitle>
				<CardDescription>
					Configure o logo exibido no sistema (sidebar, tela de login e barra
					superior). Se nenhum logo for configurado, será exibido o logo padrão
					do sistema.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-6">
				<div className="flex items-start gap-8">
					{/* Preview */}
					<div className="space-y-2">
						<Label>Logo Atual</Label>
						<div className="w-32 h-32 rounded-xl border-2 border-dashed border-muted-foreground/25 flex items-center justify-center bg-muted/50 overflow-hidden">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							{/* biome-ignore lint/performance/noImgElement: logo enviada pelo usuário via upload (URL dinâmica/externa), sem dimensões fixas conhecidas para next/image */}
							<img
								src={logoUrl || '/images/fraga-legumes-logo.png'}
								alt="Logo da empresa"
								className="max-w-full max-h-full object-contain"
							/>
						</div>
						{!logoUrl && (
							<p className="text-xs text-muted-foreground">
								Logo padrão do sistema
							</p>
						)}
						{logoUrl && (
							<p className="text-xs text-emerald-600">Logo personalizada</p>
						)}
					</div>

					{/* Upload */}
					<div className="space-y-4 flex-1">
						<div className="space-y-2">
							<Label htmlFor="logo-upload">Enviar nova logo</Label>
							<div className="flex items-center gap-3">
								<label
									htmlFor="logo-upload"
									className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground text-sm font-medium transition-colors"
								>
									<Upload className="h-4 w-4" />
									{uploading ? 'Enviando...' : 'Escolher arquivo'}
								</label>
								<input
									id="logo-upload"
									type="file"
									accept="image/*"
									className="hidden"
									onChange={handleUpload}
									disabled={uploading}
								/>
							</div>
							<p className="text-xs text-muted-foreground">
								Formatos aceitos: PNG, JPG, WebP. Recomendado: imagem quadrada,
								mínimo 200x200px.
							</p>
						</div>

						{logoUrl && (
							<Button
								variant="outline"
								size="sm"
								onClick={handleRemove}
								disabled={removing}
								className="text-red-600 hover:text-red-700 hover:bg-red-50"
							>
								<Trash2 className="mr-2 h-4 w-4" />
								{removing ? 'Removendo...' : 'Remover logo personalizada'}
							</Button>
						)}
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

export function GerenciamentoSistema({ initialTab }: { initialTab?: string }) {
	const {
		usuarios,
		removerUsuario,
		atualizarUsuario,
		refreshData,
		permissoesUsuario,
		company,
	} = useEstoque();
	const { user } = useAuth();
	const { socket, isConnected, error } = useSocket(user?.id);
	const { setGerenciamentoInitialTab } = useNavigation();

	const [activeTab, setActiveTab] = useState(initialTab ?? 'usuarios');
	const [isAddUsuarioOpen, setIsAddUsuarioOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');

	// Estados para modais de usuário
	const [isViewUsuarioOpen, setIsViewUsuarioOpen] = useState(false);
	const [isEditUsuarioOpen, setIsEditUsuarioOpen] = useState(false);
	const [isPermissaoUsuarioOpen, setIsPermissaoUsuarioOpen] = useState(false);
	const [isDeleteUsuarioOpen, setIsDeleteUsuarioOpen] = useState(false);
	const [usuarioSelecionado, setUsuarioSelecionado] =
		useState<UserSystem | null>(null);

	// Estados para formulário de edição
	const [formData, setFormData] = useState({
		nome: '',
		email: '',
		cargo: '',
		permissoes: [] as string[],
	});

	// Estados para formulário de novo usuário
	const [novoUsuarioData, setNovoUsuarioData] = useState({
		nome: '',
		email: '',
		cargo: '',
		senha: '',
		confirmarSenha: '',
	});

	// Função para gerar o domínio do email baseado na variável de ambiente
	const gerarDominioEmail = () => {
		const companySystem = process.env.NEXT_PUBLIC_COMPANY_SYSTEM || '';
		// Remove espaços e converte para minúsculas
		return companySystem.replace(/\s+/g, '').toLowerCase();
	};

	// Função para gerar email automaticamente baseado no nome
	const gerarEmailAutomatico = (nome: string) => {
		if (!nome.trim()) return '';

		const dominio = gerarDominioEmail();
		if (!dominio) return '';

		// Remove acentos e caracteres especiais, converte para minúsculas
		const nomeNormalizado = nome
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim()
			.replace(/\s+/g, '.')
			.replace(/[^a-z0-9.]/g, '');

		return `${nomeNormalizado}@${dominio}.com`;
	};

	// Estados para edição de permissões
	const [permissoesEditadas, setPermissoesEditadas] =
		useState<ModeloPermissoes | null>(null);
	const [permissaoTab, setPermissaoTab] = useState('principal');

	// Configurações do Omni
	const [omniStatus, setOmniStatus] = useState<
		'conectado' | 'desconectado' | 'carregando'
	>('carregando');
	const [agenteIAAtivo, setAgenteIAAtivo] = useState(true);
	const [loadingOmniAction, setLoadingOmniAction] = useState(false);
	const [loadingIAToggle, setLoadingIAToggle] = useState(false);
	const [loadingRecriarIA, setLoadingRecriarIA] = useState(false);
	const [omniSetupStatus, setOmniSetupStatus] = useState<string | null>(null);
	const [omniInstanceInfo, setOmniInstanceInfo] = useState<{
		instanceName?: string;
		phoneNumber?: string;
		profileName?: string;
	} | null>(null);

	// Estados para gerenciamento de imagens
	const [loadingImageStats, setLoadingImageStats] = useState(false);
	const [cleaningImages, setCleaningImages] = useState(false);
	const [imageStats, setImageStats] = useState<{
		pedidosComImagensAntigas: number;
		totalImagensAntigas: number;
		dataLimite: string;
	} | null>(null);

	// Estados para Controle Fiscal
	const [fiscalDados, setFiscalDados] = useState<Record<
		string,
		unknown
	> | null>(null);
	const [fiscalConfig, setFiscalConfig] = useState<Record<
		string,
		unknown
	> | null>(null);
	const [fiscalPadroes, setFiscalPadroes] = useState<Record<string, unknown>[]>(
		[],
	);
	const [emissaoNfeAtiva, setEmissaoNfeAtiva] = useState(true);
	const [loadingFiscal, setLoadingFiscal] = useState(false);
	const [loadingFiscalAction, setLoadingFiscalAction] = useState(false);

	// Estados para Senha de Ação (cancelar pedido)
	const [passwordActionAtiva, setPasswordActionAtiva] = useState(false);
	const [passwordActionSenha, setPasswordActionSenha] = useState('');
	const [loadingPasswordAction, setLoadingPasswordAction] = useState(false);

	const usuariosFiltrados = usuarios.filter(
		(u) =>
			u.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
			u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
			u.cargo.toLowerCase().includes(searchTerm.toLowerCase()),
	);

	const getStatusBadge = (status: string) => {
		const badges = {
			ativo: {
				label: 'Ativo',
				className:
					'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800',
			},
			inativo: {
				label: 'Inativo',
				className:
					'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800',
			},
		};
		return badges[status as keyof typeof badges] || badges.ativo;
	};

	const _getNivelBadge = (nivel: string) => {
		const badges = {
			view: {
				label: 'Visualizar',
				className:
					'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
			},
			edit: {
				label: 'Editar',
				className:
					'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
			},
			admin: {
				label: 'Administrar',
				className:
					'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
			},
		};
		return badges[nivel as keyof typeof badges] || badges.view;
	};

	const getOmniStatusBadge = () => {
		if (omniStatus === 'carregando') {
			return {
				label: 'Verificando...',
				className:
					'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
				icon: <LoaderIcon className="h-4 w-4 animate-spin" />,
			};
		}
		return omniStatus === 'conectado'
			? {
					label: 'Conectado',
					className:
						'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
					icon: <Wifi className="h-4 w-4" />,
				}
			: {
					label: 'Desconectado',
					className:
						'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
					icon: <WifiOff className="h-4 w-4" />,
				};
	};

	const getSocketStatusBadge = () => {
		if (!socket) {
			return {
				label: 'Não inicializado',
				className:
					'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
				icon: <WifiOff className="h-4 w-4" />,
			};
		}

		if (isConnected) {
			return {
				label: 'Conectado',
				className:
					'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
				icon: <Wifi className="h-4 w-4" />,
			};
		}

		if (error) {
			return {
				label: 'Erro de conexão',
				className:
					'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
				icon: <XCircle className="h-4 w-4" />,
			};
		}

		return {
			label: 'Desconectado',
			className:
				'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
			icon: <WifiOff className="h-4 w-4" />,
		};
	};

	// Abrir aba inicial quando navegando de NFes Emitidas (cadastro fiscal)
	useEffect(() => {
		if (initialTab) {
			setActiveTab(initialTab);
			setGerenciamentoInitialTab(null);
		}
	}, [initialTab, setGerenciamentoInitialTab]);

	// Carregar dados fiscais quando abrir a aba
	useEffect(() => {
		if (activeTab === 'fiscal') {
			const carregarFiscal = async () => {
				setLoadingFiscal(true);
				try {
					const [dadosRes, configRes, padroesRes, toggleRes] =
						await Promise.all([
							fetch('/api/gerencia-system/fiscal/dados-empresa', {
								credentials: 'include',
							}),
							fetch('/api/gerencia-system/fiscal/configuracao', {
								credentials: 'include',
							}),
							fetch('/api/gerencia-system/fiscal/padroes', {
								credentials: 'include',
							}),
							fetch('/api/gerencia-system/fiscal/toggle-emissao', {
								credentials: 'include',
							}),
						]);
					const dados = dadosRes.ok ? await dadosRes.json() : null;
					const config = configRes.ok ? await configRes.json() : null;
					const padroes = padroesRes.ok ? await padroesRes.json() : [];
					const toggle = toggleRes.ok
						? await toggleRes.json()
						: { emissaoNfeAtiva: true };
					setFiscalDados(dados);
					setFiscalConfig(config);
					setFiscalPadroes(Array.isArray(padroes) ? padroes : []);
					setEmissaoNfeAtiva(toggle?.emissaoNfeAtiva ?? true);
				} catch (err) {
					console.error('Erro ao carregar dados fiscais:', err);
					toast.error('Erro ao carregar dados fiscais');
				} finally {
					setLoadingFiscal(false);
				}
			};
			carregarFiscal();
		}
	}, [activeTab]);

	// Carregar configuração de senha de ação quando abrir aba de permissões
	useEffect(() => {
		if (activeTab === 'permissoes') {
			const carregarPasswordAction = async () => {
				try {
					const res = await fetch('/api/gerencia-system/password-action', {
						credentials: 'include',
					});
					if (res.ok) {
						const data = await res.json();
						setPasswordActionAtiva(data.passwordActionAtiva ?? false);
					}
				} catch (err) {
					console.error('Erro ao carregar senha de ação:', err);
				}
			};
			carregarPasswordAction();
		}
	}, [activeTab]);

	// Verificar status do Omni quando abrir a aba (chamando a API imediatamente)
	useEffect(() => {
		if (activeTab === 'omni') {
			console.log('[ZAPI Debug] Aba Omni aberta - Verificando status da ZAPI');

			// Função para verificar status imediatamente
			const verificarStatusImediato = async () => {
				setOmniStatus('carregando');
				setLoadingOmniAction(true);

				try {
					console.log(
						'[ZAPI Debug] Fazendo chamada para /api/omni/instance/status',
					);
					const response = await fetch('/api/omni/instance/status', {
						credentials: 'include',
					});

					if (response.ok) {
						const data = await response.json();
						const novoStatus = data.connected ? 'conectado' : 'desconectado';
						console.log('[ZAPI Debug] Status recebido ao abrir aba:', {
							connected: data.connected,
							status: novoStatus,
							instanceName: data.instanceName,
							phoneNumber: data.instance?.phoneNumber,
							profileName: data.instance?.profileName,
							is_active: data.is_active,
						});

						setOmniStatus(novoStatus);
						setOmniSetupStatus(data.setupStatus || null);

						// Atualizar status da IA de atendimento
						if (typeof data.is_active === 'boolean') {
							setAgenteIAAtivo(data.is_active);
						}

						// Atualizar informações da instância ZAPI
						setOmniInstanceInfo({
							instanceName: data.instanceName || 'ZAPI Instance',
							phoneNumber: data.instance?.phoneNumber || undefined,
							profileName: data.instance?.profileName || undefined,
						});
					} else {
						console.warn('[ZAPI Debug] Erro na resposta:', response.status);
						setOmniStatus('desconectado');
					}
				} catch (error) {
					console.error('[ZAPI Debug] Erro ao verificar status:', error);
					setOmniStatus('desconectado');
				} finally {
					setLoadingOmniAction(false);
				}
			};

			verificarStatusImediato();
		}
	}, [activeTab]);

	// Logs para debugar conexão WebSocket
	useEffect(() => {
		console.log('[WebSocket Debug] Estado do socket:', {
			socketExists: !!socket,
			socketId: socket?.id,
			isConnected,
			error: error
				? {
						message: error.message,
						name: error.name,
						stack: error.stack,
					}
				: null,
			socketConnected: socket?.connected,
			socketDisconnected: socket?.disconnected,
		});
	}, [socket, isConnected, error]);

	// Monitorar eventos do socket
	useEffect(() => {
		if (!socket) {
			console.log('[WebSocket Debug] Socket não inicializado');
			return;
		}

		console.log('[WebSocket Debug] Configurando listeners do socket');

		const handleConnect = () => {
			console.log('[WebSocket Debug] ✅ Socket conectado', {
				id: socket.id,
				transport: socket.io?.engine?.transport?.name,
				url: socket.io?.uri,
			});
		};

		const handleDisconnect = (reason: string) => {
			console.log('[WebSocket Debug] ❌ Socket desconectado', {
				reason,
				id: socket.id,
				wasConnected: socket.connected,
			});
		};

		const handleConnectError = (err: Error) => {
			console.error('[WebSocket Debug] 🔴 Erro de conexão:', {
				message: err.message,
				name: err.name,
				stack: err.stack,
				socketId: socket.id,
			});
		};

		const handleError = (err: Error) => {
			console.error('[WebSocket Debug] 🔴 Erro no socket:', {
				message: err.message,
				name: err.name,
				stack: err.stack,
				socketId: socket.id,
			});
		};

		socket.on('connect', handleConnect);
		socket.on('disconnect', handleDisconnect);
		socket.on('connect_error', handleConnectError);
		socket.on('error', handleError);

		return () => {
			console.log('[WebSocket Debug] Removendo listeners do socket');
			socket.off('connect', handleConnect);
			socket.off('disconnect', handleDisconnect);
			socket.off('connect_error', handleConnectError);
			socket.off('error', handleError);
		};
	}, [socket]);

	const verificarStatusOmni = async () => {
		try {
			console.log('[ZAPI Debug] Iniciando verificação de status da ZAPI...');
			const response = await fetch('/api/omni/instance/status', {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				const novoStatus = data.connected ? 'conectado' : 'desconectado';
				console.log('[ZAPI Debug] Status recebido:', {
					connected: data.connected,
					status: novoStatus,
					instanceName: data.instanceName,
					phoneNumber: data.instance?.phoneNumber,
					profileName: data.instance?.profileName,
					is_active: data.is_active,
				});

				setOmniStatus(novoStatus);
				setOmniSetupStatus(data.setupStatus || null);

				// Atualizar status da IA de atendimento
				if (typeof data.is_active === 'boolean') {
					setAgenteIAAtivo(data.is_active);
				}

				// Atualizar informações da instância ZAPI
				setOmniInstanceInfo({
					instanceName: data.instanceName || 'ZAPI Instance',
					phoneNumber: data.instance?.phoneNumber || undefined,
					profileName: data.instance?.profileName || undefined,
				});
			} else {
				const errorText = await response.text();
				console.warn('[ZAPI Debug] Erro ao verificar status:', {
					status: response.status,
					statusText: response.statusText,
					error: errorText,
				});
				setOmniStatus('desconectado');
				setOmniInstanceInfo({
					instanceName: 'ZAPI Instance',
					phoneNumber: undefined,
					profileName: undefined,
				});
			}
		} catch (error) {
			console.error('[ZAPI Debug] Erro ao verificar status da ZAPI:', error);
			setOmniStatus('desconectado');
			setOmniInstanceInfo({
				instanceName: 'ZAPI Instance',
				phoneNumber: undefined,
				profileName: undefined,
			});
		}
	};

	const toggleOmniConnection = async () => {
		if (omniStatus === 'conectado') {
			// Desconectar
			setLoadingOmniAction(true);
			try {
				const response = await fetch('/api/omni/instance/disconnect', {
					method: 'POST',
					credentials: 'include',
				});

				if (response.ok) {
					setOmniStatus('desconectado');
					toast.success('WhatsApp desconectado com sucesso!');
				} else {
					toast.error('Erro ao desconectar WhatsApp');
				}
			} catch (error) {
				console.error('Erro:', error);
				toast.error('Erro ao desconectar WhatsApp');
			} finally {
				setLoadingOmniAction(false);
			}
		} else {
			// Conectar
			setLoadingOmniAction(true);
			try {
				const response = await fetch('/api/omni/instance/connect', {
					method: 'POST',
					credentials: 'include',
				});

				if (response.ok) {
					const data = await response.json();

					// Atualizar informações da instância
					if (data.instanceName) {
						setOmniInstanceInfo({
							instanceName: data.instanceName,
							phoneNumber: data.instance?.phoneNumber || undefined,
							profileName: data.instance?.profileName || undefined,
						});
					}

					if (data.qrCode) {
						setOmniStatus('conectado'); // Atualizar status mesmo com QR Code
						toast.success('QR Code gerado! Escaneie para conectar', {
							description: 'Abra o Omni para ver o QR Code',
						});
					} else if (
						data.status === 'connected' ||
						data.status === 'connecting'
					) {
						setOmniStatus('conectado');
						toast.success('WhatsApp conectado com sucesso via ZAPI!');
					}
				} else {
					toast.error('Erro ao conectar WhatsApp');
				}
			} catch (error) {
				console.error('Erro:', error);
				toast.error('Erro ao conectar WhatsApp');
			} finally {
				setLoadingOmniAction(false);
			}
		}
	};

	const reiniciarOmni = async () => {
		setLoadingOmniAction(true);
		try {
			// Desconectar
			await fetch('/api/omni/instance/disconnect', {
				method: 'POST',
				credentials: 'include',
			});

			setOmniStatus('desconectado');
			toast.info('Reiniciando WhatsApp...');

			// Aguardar 2 segundos
			await new Promise((resolve) => setTimeout(resolve, 2000));

			// Reconectar
			const response = await fetch('/api/omni/instance/connect', {
				method: 'POST',
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setOmniStatus('conectado'); // Sempre atualizar status ao reconectar

				// Atualizar informações da instância
				if (data.instanceName) {
					setOmniInstanceInfo({
						instanceName: data.instanceName,
						phoneNumber: data.instance?.phoneNumber || undefined,
						profileName: data.instance?.profileName || undefined,
					});
				}

				if (data.status === 'connected') {
					toast.success('WhatsApp reiniciado com sucesso via ZAPI!');
				} else {
					toast.info('QR Code gerado. Abra o Omni para conectar');
				}
			}
		} catch (error) {
			console.error('Erro:', error);
			toast.error('Erro ao reiniciar WhatsApp');
		} finally {
			setLoadingOmniAction(false);
		}
	};

	const voltarChamadosParaIA = async () => {
		if (
			!confirm(
				'Tem certeza que deseja transferir TODAS as conversas para o Agente IA?',
			)
		) {
			return;
		}

		setLoadingOmniAction(true);
		try {
			const response = await fetch('/api/omni/chats/transfer-all', {
				method: 'POST',
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				toast.success(
					`${data.transferredCount} conversas transferidas para o Agente IA!`,
				);
			} else {
				toast.error('Erro ao transferir conversas');
			}
		} catch (error) {
			console.error('Erro:', error);
			toast.error('Erro ao transferir conversas');
		} finally {
			setLoadingOmniAction(false);
		}
	};

	const recreateWorkflows = async () => {
		if (
			!confirm(
				'Tem certeza que deseja recriar os workflows de IA? Os workflows antigos serão deletados e novos serão criados.',
			)
		) {
			return;
		}

		setLoadingRecriarIA(true);
		try {
			const response = await fetch(
				'/api/omni/instance/setup-workflows?force=true',
				{
					method: 'POST',
					credentials: 'include',
				},
			);

			if (response.ok) {
				toast.success('Workflows de IA recriados com sucesso!');
				setOmniSetupStatus('ready');
				await verificarStatusOmni();
			} else {
				const errorData = await response.json();
				toast.error(
					errorData.details || errorData.error || 'Erro ao recriar workflows',
				);
			}
		} catch (error) {
			console.error('Erro ao recriar workflows:', error);
			toast.error('Erro ao recriar workflows de IA');
		} finally {
			setLoadingRecriarIA(false);
		}
	};

	const toggleAgenteIA = async (novoStatus: boolean) => {
		setLoadingIAToggle(true);
		try {
			const response = await fetch('/api/omni/instance/toggle-ia', {
				method: 'POST',
				credentials: 'include',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ is_active: novoStatus }),
			});

			if (response.ok) {
				const data = await response.json();
				setAgenteIAAtivo(data.is_active);
				toast.success(data.message);
			} else {
				const errorData = await response.json();
				toast.error(errorData.error || 'Erro ao atualizar status da IA');
			}
		} catch (error) {
			console.error('Erro ao alternar status da IA:', error);
			toast.error('Erro ao atualizar status da IA de atendimento');
		} finally {
			setLoadingIAToggle(false);
		}
	};

	// Funções para gerenciamento de imagens
	const buscarEstatisticasImagens = async () => {
		setLoadingImageStats(true);
		try {
			const response = await fetch('/api/limpar-imagens-antigas');
			if (response.ok) {
				const data = await response.json();
				setImageStats(data);
				toast.success('Estatísticas carregadas com sucesso!');
			} else {
				toast.error('Erro ao carregar estatísticas');
			}
		} catch (error) {
			console.error('Erro ao buscar estatísticas:', error);
			toast.error('Erro ao buscar estatísticas');
		} finally {
			setLoadingImageStats(false);
		}
	};

	const limparImagensAntigas = async () => {
		if (
			!confirm(
				'Tem certeza que deseja remover todas as imagens de pedidos com mais de 3 meses? Esta ação não pode ser desfeita.',
			)
		) {
			return;
		}

		setCleaningImages(true);
		try {
			const response = await fetch('/api/limpar-imagens-antigas', {
				method: 'POST',
			});

			if (response.ok) {
				const result = await response.json();
				toast.success(
					`Limpeza concluída! ${result.estatisticas.imagensRemovidas} imagens removidas de ${result.estatisticas.pedidosProcessados} pedidos.`,
				);
				// Atualizar estatísticas após limpeza
				await buscarEstatisticasImagens();
			} else {
				const error = await response.json();
				toast.error(
					`Erro ao limpar imagens: ${error.details || 'Erro desconhecido'}`,
				);
			}
		} catch (error) {
			console.error('Erro ao limpar imagens:', error);
			toast.error('Erro ao limpar imagens antigas');
		} finally {
			setCleaningImages(false);
		}
	};

	const salvarPasswordAction = async () => {
		setLoadingPasswordAction(true);
		try {
			const res = await fetch('/api/gerencia-system/password-action', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					ativa: passwordActionAtiva,
					password: passwordActionSenha || undefined,
				}),
				credentials: 'include',
			});
			if (res.ok) {
				toast.success('Configuração de senha de ação salva com sucesso!');
				setPasswordActionSenha('');
				await refreshData();
			} else {
				const err = await res.json();
				toast.error(err.error || 'Erro ao salvar');
			}
		} catch (_err) {
			toast.error('Erro ao salvar configuração');
		} finally {
			setLoadingPasswordAction(false);
		}
	};

	// Mapeamento de nomes de módulos (todas as permissões do sistema)
	const modulosDisplay: Record<string, string> = {
		dashboard: 'Dashboard',
		estoque: 'Estoque',
		estoqueLoja: 'Estoque por Loja',
		vendas: 'Vendas',
		perdas: 'Perdas',
		financeiro: 'Financeiro',
		custos: 'Custos',
		relatorios: 'Relatórios',
		nfesEmitidas: 'NFes Emitidas',
		rh: 'RH',
		configuracoes: 'Configurações',
		arquivos: 'Arquivos',
		profissaoLaser: 'Profissão Laser',
		iaCompleta: 'IA Completa',
		aiprevias: 'IA Prévias',
		editorCanva: 'Editor Canva',
		omni: 'Omni Chat',
		personalizacaoLoja: 'Personalizar Loja',
	};

	// Categorias dos módulos para o modal de permissões em tabs
	const modulosCategorias: Record<string, string[]> = {
		principal: ['dashboard', 'estoque', 'estoqueLoja', 'vendas', 'perdas'],
		financeiro: ['financeiro', 'custos', 'relatorios', 'nfesEmitidas'],
		sistema: ['rh', 'configuracoes', 'arquivos', 'profissaoLaser'],
		ia: ['iaCompleta', 'aiprevias', 'editorCanva', 'omni'],
		loja: ['personalizacaoLoja'],
	};

	// Mapeamento de chave de permissão para component name do plan-features
	const PERM_KEY_TO_COMPONENT: Record<string, string> = {
		dashboard: 'dashboard',
		estoque: 'estoque',
		estoqueLoja: 'estoque-loja',
		vendas: 'vendas',
		perdas: 'perdas',
		financeiro: 'financeiro',
		custos: 'custos',
		relatorios: 'relatorios',
		nfesEmitidas: 'nfes-emitidas',
		rh: 'rh',
		configuracoes: 'gerenciamento',
		arquivos: 'arquivos',
		profissaoLaser: 'profissao-laser',
		iaCompleta: 'ia-completa',
		aiprevias: 'ia-previsoes',
		editorCanva: 'editor-canva',
		omni: 'omni',
		personalizacaoLoja: 'personalizacao-loja',
	};

	const PLAN_BADGE_STYLES: Record<string, string> = {
		OURO: 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-600',
		PLATINA:
			'bg-emerald-100 text-emerald-700 border-emerald-400 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-600',
	};

	// Funções para gerenciar modais de usuário
	const handleViewUsuario = (usuario: UserSystem) => {
		setUsuarioSelecionado(usuario);
		setIsViewUsuarioOpen(true);
	};

	const handleEditUsuario = (usuario: UserSystem) => {
		setUsuarioSelecionado(usuario);
		setFormData({
			nome: usuario.nome,
			email: usuario.email,
			cargo: usuario.cargo,
			permissoes: [],
		});
		setIsEditUsuarioOpen(true);
	};

	const handlePermissaoUsuario = (usuario: UserSystem) => {
		setUsuarioSelecionado(usuario);
		setPermissaoTab('principal');
		// Garante que todos os módulos têm permissões, usando defaults do cargo para campos faltantes
		const permissoesCompletas = mergeWithDefaults(
			usuario.permissoes || {},
			usuario.cargo || 'assistente',
		);
		setPermissoesEditadas(permissoesCompletas);
		setIsPermissaoUsuarioOpen(true);
	};

	const aplicarPadroesCargo = () => {
		if (!usuarioSelecionado) return;
		const defaults = getDefaultPermissionsForCargo(
			usuarioSelecionado.cargo || 'assistente',
		);
		setPermissoesEditadas(defaults);
		toast.info(
			`Padrões do cargo "${usuarioSelecionado.cargo || 'assistente'}" aplicados`,
		);
	};

	const handleDeleteUsuario = (usuario: UserSystem) => {
		setUsuarioSelecionado(usuario);
		setIsDeleteUsuarioOpen(true);
	};

	const confirmarExclusao = async () => {
		if (usuarioSelecionado) {
			try {
				await removerUsuario(usuarioSelecionado.id);
				toast.success('Usuário removido com sucesso!');
				setIsDeleteUsuarioOpen(false);
				setUsuarioSelecionado(null);
			} catch (_error) {
				toast.error('Erro ao remover usuário');
			}
		}
	};

	const salvarEdicaoUsuario = async () => {
		if (usuarioSelecionado) {
			try {
				await atualizarUsuario(usuarioSelecionado.id, {
					nome: formData.nome,
					email: formData.email,
					cargo: formData.cargo,
					ativo: usuarioSelecionado.ativo,
				});
				toast.success('Usuário atualizado com sucesso!');
				setIsEditUsuarioOpen(false);
				setUsuarioSelecionado(null);
			} catch (_error) {
				toast.error('Erro ao atualizar usuário');
			}
		}
	};

	const salvarPermissoesUsuario = async () => {
		if (usuarioSelecionado && permissoesEditadas) {
			try {
				await atualizarUsuario(usuarioSelecionado.id, {
					permissoes: permissoesEditadas,
				});
				toast.success('Permissões atualizadas com sucesso!');
				setIsPermissaoUsuarioOpen(false);
				setUsuarioSelecionado(null);
				setPermissoesEditadas(null);
			} catch (_error) {
				toast.error('Erro ao atualizar permissões');
			}
		}
	};

	const criarNovoUsuario = async () => {
		// Validações
		if (
			!novoUsuarioData.nome ||
			!novoUsuarioData.cargo ||
			!novoUsuarioData.senha
		) {
			toast.error('Preencha todos os campos obrigatórios');
			return;
		}

		// Gerar email automaticamente se não existir
		const emailFinal =
			novoUsuarioData.email || gerarEmailAutomatico(novoUsuarioData.nome);

		if (!emailFinal) {
			toast.error('Erro ao gerar email. Verifique a configuração do sistema.');
			return;
		}

		if (novoUsuarioData.senha !== novoUsuarioData.confirmarSenha) {
			toast.error('As senhas não coincidem');
			return;
		}

		if (novoUsuarioData.senha.length < 6) {
			toast.error('A senha deve ter no mínimo 6 caracteres');
			return;
		}

		try {
			const response = await fetch('/api/gerencia-system/usuarios/create', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					nome: novoUsuarioData.nome,
					email: emailFinal,
					cargo: novoUsuarioData.cargo,
					senha: novoUsuarioData.senha,
					ativo: true,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Erro ao criar usuário');
			}

			const _result = await response.json();
			toast.success('Usuário criado com sucesso!');

			// Limpar formulário
			setNovoUsuarioData({
				nome: '',
				email: '',
				cargo: '',
				senha: '',
				confirmarSenha: '',
			});
			setIsAddUsuarioOpen(false);

			// Recarregar dados sem sair da aba
			await refreshData();
		} catch (error) {
			console.error('Erro ao criar usuário:', error);
			toast.error(
				error instanceof Error ? error.message : 'Erro ao criar usuário',
			);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">
						Gerenciamento do Sistema
					</h1>
					<p className="text-muted-foreground">
						Controle completo de usuários, permissões e configurações
					</p>
				</div>
				<div className="flex gap-2">
					<Button variant="outline">
						<Download className="mr-2 h-4 w-4" />
						Exportar Configurações
					</Button>
					<Button variant="outline">
						<Upload className="mr-2 h-4 w-4" />
						Importar Configurações
					</Button>
				</div>
			</div>

			{/* Tabs Principal */}
			<Tabs
				defaultValue="usuarios"
				className="space-y-4"
				onValueChange={setActiveTab}
			>
				<TabsList
					data-tutorial="gerenciamento-config"
					className={`grid w-full ${isDev ? 'grid-cols-7' : 'grid-cols-6'}`}
				>
					<TabsTrigger value="usuarios">
						<Users className="mr-2 h-4 w-4" />
						Usuários
					</TabsTrigger>
					<TabsTrigger value="permissoes">
						<Shield className="mr-2 h-4 w-4" />
						Permissões
					</TabsTrigger>
					<TabsTrigger value="fiscal">
						<FileText className="mr-2 h-4 w-4" />
						Controle Fiscal
					</TabsTrigger>
					<TabsTrigger value="armazenamento">
						<HardDrive className="mr-2 h-4 w-4" />
						Armazenamento
					</TabsTrigger>
					<TabsTrigger value="omni">
						<MessageSquare className="mr-2 h-4 w-4" />
						Omni
					</TabsTrigger>
					<TabsTrigger value="logo-empresa">
						<Image className="mr-2 h-4 w-4" />
						Logo da Empresa
					</TabsTrigger>
					{isDev && (
						<TabsTrigger value="validacao-db">
							<Database className="mr-2 h-4 w-4" />
							Validação DB
						</TabsTrigger>
					)}
				</TabsList>

				{/* Tab Gerenciamento de Usuários */}
				<TabsContent value="usuarios" className="space-y-4">
					<Card data-tutorial="gerenciamento-usuarios">
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Usuários do Sistema</CardTitle>
									<CardDescription>
										Gerencie usuários e suas permissões de acesso
									</CardDescription>
								</div>
								<div className="flex gap-2">
									<div className="relative">
										<Input
											placeholder="Buscar usuário..."
											className="pl-8 w-64"
											value={searchTerm}
											onChange={(e) => setSearchTerm(e.target.value)}
										/>
									</div>
									<Dialog
										open={isAddUsuarioOpen}
										onOpenChange={setIsAddUsuarioOpen}
									>
										<DialogTrigger asChild>
											<Button>
												<UserPlus className="mr-2 h-4 w-4" />
												Novo Usuário
											</Button>
										</DialogTrigger>
										<DialogContent className="max-w-2xl">
											<DialogHeader>
												<DialogTitle>Adicionar Usuário</DialogTitle>
												<DialogDescription>
													Cadastre um novo usuário no sistema
												</DialogDescription>
											</DialogHeader>
											<div className="grid gap-4 py-4">
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<Label>Nome Completo *</Label>
														<Input
															placeholder="Digite o nome"
															value={novoUsuarioData.nome}
															onChange={(e) => {
																const nome = e.target.value;
																const emailGerado = gerarEmailAutomatico(nome);
																setNovoUsuarioData({
																	...novoUsuarioData,
																	nome: nome,
																	email: emailGerado,
																});
															}}
														/>
													</div>
													<div className="space-y-2">
														<Label>E-mail * (gerado automaticamente)</Label>
														<Input
															type="email"
															placeholder={`email@${gerarDominioEmail()}.com`}
															value={novoUsuarioData.email}
															disabled
															className="bg-gray-50 dark:bg-gray-900 cursor-not-allowed"
														/>
														<p className="text-xs text-muted-foreground">
															O email é gerado automaticamente usando o domínio
															da empresa e não pode ser alterado
														</p>
													</div>
												</div>
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<Label>Cargo *</Label>
														<Select
															value={novoUsuarioData.cargo}
															onValueChange={(value) =>
																setNovoUsuarioData({
																	...novoUsuarioData,
																	cargo: value,
																})
															}
														>
															<SelectTrigger>
																<SelectValue placeholder="Selecione o cargo" />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="administrador">
																	Administrador
																</SelectItem>
																<SelectItem value="gerente">Gerente</SelectItem>
																<SelectItem value="funcionario">
																	Funcionário
																</SelectItem>
																<SelectItem value="contador">
																	Contador (acesso fiscal restrito)
																</SelectItem>
															</SelectContent>
														</Select>
													</div>
												</div>
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<Label>Senha *</Label>
														<Input
															type="password"
															placeholder="Mínimo 6 caracteres"
															value={novoUsuarioData.senha}
															onChange={(e) =>
																setNovoUsuarioData({
																	...novoUsuarioData,
																	senha: e.target.value,
																})
															}
														/>
													</div>
													<div className="space-y-2">
														<Label>Confirmar Senha *</Label>
														<Input
															type="password"
															placeholder="Digite a senha novamente"
															value={novoUsuarioData.confirmarSenha}
															onChange={(e) =>
																setNovoUsuarioData({
																	...novoUsuarioData,
																	confirmarSenha: e.target.value,
																})
															}
														/>
													</div>
												</div>
												<div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
													<p className="text-sm text-blue-800 dark:text-blue-300 mb-2">
														<strong>Permissões Automáticas por Cargo:</strong>
													</p>
													<ul className="text-xs text-blue-700 dark:text-blue-400 space-y-1 ml-4">
														<li>
															<strong>• Administrador:</strong> Acesso total a
															todos os módulos
														</li>
														<li>
															<strong>• Gerente:</strong> Gerenciamento de
															Vendas, Estoque, Custos, Perdas, Omni e Dashboard
														</li>
														<li>
															<strong>• Funcionário:</strong> Gerenciamento de
															Vendas e Estoque + visualização de Omni
														</li>
													</ul>
													<p className="text-xs text-blue-700 dark:text-blue-400 mt-2">
														💡 Você pode ajustar as permissões posteriormente
														clicando no ícone de escudo (🛡️).
													</p>
												</div>
											</div>
											<DialogFooter>
												<Button
													variant="outline"
													onClick={() => {
														setIsAddUsuarioOpen(false);
														setNovoUsuarioData({
															nome: '',
															email: '',
															cargo: '',
															senha: '',
															confirmarSenha: '',
														});
													}}
												>
													Cancelar
												</Button>
												<Button onClick={criarNovoUsuario}>
													<UserPlus className="mr-2 h-4 w-4" />
													Adicionar Usuário
												</Button>
											</DialogFooter>
										</DialogContent>
									</Dialog>
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Nome</TableHead>
										<TableHead>E-mail</TableHead>
										<TableHead>Cargo</TableHead>
										<TableHead>Data de Criação</TableHead>
										<TableHead className="text-center">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{usuariosFiltrados.map((usuario) => (
										<TableRow key={usuario.id}>
											<TableCell className="font-medium">
												{usuario.nome}
											</TableCell>
											<TableCell>{usuario.email}</TableCell>
											<TableCell>
												<Badge variant="outline" className="capitalize">
													{usuario.cargo}
												</Badge>
											</TableCell>
											<TableCell className="text-sm text-muted-foreground">
												{new Date(usuario.data_criacao).toLocaleDateString(
													'pt-BR',
													{
														day: '2-digit',
														month: '2-digit',
														year: 'numeric',
														hour: '2-digit',
														minute: '2-digit',
													},
												)}
											</TableCell>
											<TableCell className="text-center">
												<div className="flex justify-center gap-2">
													<Button
														variant="ghost"
														size="sm"
														title="Visualizar"
														onClick={() => handleViewUsuario(usuario)}
													>
														<Eye className="h-4 w-4" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														title="Editar"
														onClick={() => handleEditUsuario(usuario)}
													>
														<Edit className="h-4 w-4" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														title="Permissões"
														onClick={() => handlePermissaoUsuario(usuario)}
													>
														<Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														title="Excluir"
														onClick={() => handleDeleteUsuario(usuario)}
													>
														<Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Permissões do Sistema */}
				<TabsContent value="permissoes" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
								Controle de Permissões
							</CardTitle>
							<CardDescription>
								Gerencie o acesso dos usuários aos módulos do sistema
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								{/* Instruções */}
								<div className="p-4 bg-gradient-to-r from-blue-50 to-lime-50 dark:from-blue-950/30 dark:to-lime-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
									<div className="flex items-start gap-3">
										<div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
											<Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
										</div>
										<div>
											<h4 className="font-medium text-blue-900 dark:text-blue-200 mb-1">
												Como configurar permissões
											</h4>
											<p className="text-sm text-blue-800 dark:text-blue-300">
												Vá para a aba{' '}
												<strong>"Gerenciamento de Usuários"</strong> e clique no
												ícone de escudo (🛡️) ao lado do usuário para configurar
												suas permissões individuais.
											</p>
										</div>
									</div>
								</div>

								{/* Resumo de Permissões */}
								<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
									{Object.entries(modulosDisplay).map(([key, nome]) => {
										const usuariosComAcessoTotal = usuarios.filter((u) => {
											const perm =
												u.permissoes?.[key as keyof typeof u.permissoes];
											return perm?.canView && perm?.canEdit && perm?.canAdmin;
										});

										const usuariosComAcessoBasico = usuarios.filter((u) => {
											const perm =
												u.permissoes?.[key as keyof typeof u.permissoes];
											return perm?.canView && !perm?.canEdit && !perm?.canAdmin;
										});

										const totalUsuarios =
											usuariosComAcessoTotal.length +
											usuariosComAcessoBasico.length;

										return (
											<Card
												key={key}
												className="border-2 hover:shadow-md transition-shadow"
											>
												<CardHeader className="pb-3">
													<div className="flex items-center justify-between">
														<div>
															<CardTitle className="text-lg flex items-center gap-2">
																{nome}
																{totalUsuarios > 0 && (
																	<Badge variant="outline" className="text-xs">
																		{totalUsuarios} usuário
																		{totalUsuarios !== 1 ? 's' : ''}
																	</Badge>
																)}
															</CardTitle>
															<CardDescription className="mt-1">
																{usuarios[0]?.permissoes?.[
																	key as keyof (typeof usuarios)[0]['permissoes']
																]?.description || 'Módulo do sistema'}
															</CardDescription>
														</div>
													</div>
												</CardHeader>
												<CardContent>
													<div className="space-y-3">
														{/* Usuários com acesso total */}
														{usuariosComAcessoTotal.length > 0 && (
															<div>
																<div className="flex items-center gap-2 mb-2">
																	<Badge
																		variant="default"
																		className="text-xs bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800"
																	>
																		Acesso Total
																	</Badge>
																	<span className="text-xs text-muted-foreground">
																		{usuariosComAcessoTotal.length} usuário
																		{usuariosComAcessoTotal.length !== 1
																			? 's'
																			: ''}
																	</span>
																</div>
																<div className="flex flex-wrap gap-2">
																	{usuariosComAcessoTotal.map((user) => (
																		<div
																			key={user.id}
																			className="flex items-center gap-2 px-2 py-1 bg-green-50 dark:bg-green-950/30 rounded-full"
																		>
																			<div className="w-2 h-2 bg-green-500 dark:bg-green-400 rounded-full"></div>
																			<span className="text-xs font-medium text-green-800 dark:text-green-300">
																				{user.nome}
																			</span>
																		</div>
																	))}
																</div>
															</div>
														)}

														{/* Usuários com acesso básico */}
														{usuariosComAcessoBasico.length > 0 && (
															<div>
																<div className="flex items-center gap-2 mb-2">
																	<Badge
																		variant="outline"
																		className="text-xs bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
																	>
																		Acesso Básico
																	</Badge>
																	<span className="text-xs text-muted-foreground">
																		{usuariosComAcessoBasico.length} usuário
																		{usuariosComAcessoBasico.length !== 1
																			? 's'
																			: ''}
																	</span>
																</div>
																<div className="flex flex-wrap gap-2">
																	{usuariosComAcessoBasico.map((user) => (
																		<div
																			key={user.id}
																			className="flex items-center gap-2 px-2 py-1 bg-blue-50 dark:bg-blue-950/30 rounded-full"
																		>
																			<div className="w-2 h-2 bg-blue-500 dark:bg-blue-400 rounded-full"></div>
																			<span className="text-xs font-medium text-blue-800 dark:text-blue-300">
																				{user.nome}
																			</span>
																		</div>
																	))}
																</div>
															</div>
														)}

														{/* Nenhum usuário */}
														{totalUsuarios === 0 && (
															<div className="text-center py-4">
																<div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
																	<Shield className="h-8 w-8 text-gray-400 dark:text-gray-600 mx-auto mb-2" />
																	<p className="text-xs text-gray-500 dark:text-gray-400">
																		Nenhum usuário com acesso
																	</p>
																</div>
															</div>
														)}
													</div>
												</CardContent>
											</Card>
										);
									})}
								</div>

								{/* Senha para Ações Críticas - apenas admin */}
								{(permissoesUsuario?.configuracoes?.canAdmin ||
									permissoesUsuario?.vendas?.canAdmin) && (
									<Card className="border-2 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
										<CardHeader>
											<CardTitle className="flex items-center gap-2">
												<Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
												Senha para Ações Críticas
											</CardTitle>
											<CardDescription>
												Exige senha ao cancelar pedidos. Apenas administradores
												podem configurar.
											</CardDescription>
										</CardHeader>
										<CardContent className="space-y-4">
											<div className="flex items-center justify-between p-4 border rounded-lg">
												<div>
													<p className="font-medium">Proteção ativa</p>
													<p className="text-sm text-muted-foreground">
														{passwordActionAtiva
															? 'Será solicitada senha ao cancelar pedidos'
															: 'Cancelamento de pedidos liberado sem senha'}
													</p>
												</div>
												<Switch
													checked={passwordActionAtiva}
													onCheckedChange={setPasswordActionAtiva}
													disabled={loadingPasswordAction}
												/>
											</div>
											{(passwordActionAtiva || passwordActionSenha) && (
												<div className="space-y-2">
													<Label>Senha para ações (ex: cancelar pedido)</Label>
													<Input
														type="password"
														placeholder="Digite a senha (deixe em branco para manter a atual)"
														value={passwordActionSenha}
														onChange={(e) =>
															setPasswordActionSenha(e.target.value)
														}
														disabled={loadingPasswordAction}
													/>
												</div>
											)}
											<Button
												onClick={salvarPasswordAction}
												disabled={loadingPasswordAction}
											>
												{loadingPasswordAction ? (
													<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
												) : (
													<Save className="mr-2 h-4 w-4" />
												)}
												Salvar
											</Button>
										</CardContent>
									</Card>
								)}

								{/* Estatísticas Resumo */}
								<Card className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900/50 dark:to-gray-900/50 border-slate-200 dark:border-slate-800">
									<CardHeader>
										<CardTitle className="text-lg flex items-center gap-2">
											<Users className="h-5 w-5 text-slate-600 dark:text-slate-400" />
											Resumo do Sistema
										</CardTitle>
									</CardHeader>
									<CardContent>
										<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
											<div className="text-center p-3 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
												<div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
													{usuarios.length}
												</div>
												<div className="text-xs text-muted-foreground">
													Total de Usuários
												</div>
											</div>
											<div className="text-center p-3 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
												<div className="text-2xl font-bold text-green-600 dark:text-green-400">
													{
														usuarios.filter(
															(u) => u.permissoes?.dashboard?.canView,
														).length
													}
												</div>
												<div className="text-xs text-muted-foreground">
													Acesso ao Dashboard
												</div>
											</div>
											<div className="text-center p-3 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
												<div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
													{
														usuarios.filter(
															(u) => u.permissoes?.vendas?.canEdit,
														).length
													}
												</div>
												<div className="text-xs text-muted-foreground">
													Podem Criar Pedidos
												</div>
											</div>
											<div className="text-center p-3 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
												<div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
													{
														usuarios.filter(
															(u) => u.permissoes?.configuracoes?.canAdmin,
														).length
													}
												</div>
												<div className="text-xs text-muted-foreground">
													Administradores
												</div>
											</div>
										</div>
									</CardContent>
								</Card>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Controle Fiscal */}
				<TabsContent value="fiscal" className="space-y-4">
					{loadingFiscal ? (
						<Card>
							<CardContent className="flex items-center justify-center py-12">
								<LoaderIcon className="h-8 w-8 animate-spin text-muted-foreground" />
							</CardContent>
						</Card>
					) : (
						<>
							{/* Card 1 - Toggle Emissão NFe */}
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
										Emissão de NFe
									</CardTitle>
									<CardDescription>
										Ative ou desative a emissão de Notas Fiscais eletrônicas no
										sistema
									</CardDescription>
								</CardHeader>
								<CardContent>
									{!(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas) && (
										<div className="mb-4 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-900 dark:text-amber-100">
											Cadastre a empresa no eNotas (card abaixo) antes de ativar
											a emissão de notas.
										</div>
									)}
									<div className="flex items-center justify-between p-4 border rounded-lg">
										<div>
											<p className="font-medium">
												Emissão de NFe ativa no sistema
											</p>
											<p className="text-sm text-muted-foreground">
												{!(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
													? 'Cadastre a empresa no eNotas para habilitar'
													: emissaoNfeAtiva
														? 'As notas podem ser emitidas para pedidos e entradas'
														: 'A emissão de notas está desativada'}
											</p>
										</div>
										<div className="flex items-center gap-2">
											<Badge
												className={
													emissaoNfeAtiva
														? 'bg-green-100 dark:bg-green-900/30 text-green-800'
														: 'bg-red-100 dark:bg-red-900/30 text-red-800'
												}
											>
												{emissaoNfeAtiva ? 'Ativa' : 'Desativada'}
											</Badge>
											<Switch
												checked={emissaoNfeAtiva}
												onCheckedChange={async (checked) => {
													if (
														!(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
													) {
														toast.error(
															'Cadastre a empresa no eNotas antes de ativar a emissão',
														);
														return;
													}
													setLoadingFiscalAction(true);
													try {
														const res = await fetch(
															'/api/gerencia-system/fiscal/toggle-emissao',
															{
																method: 'POST',
																headers: { 'Content-Type': 'application/json' },
																body: JSON.stringify({ ativa: checked }),
																credentials: 'include',
															},
														);
														if (res.ok) {
															setEmissaoNfeAtiva(checked);
															toast.success(
																checked
																	? 'Emissão de NFe ativada'
																	: 'Emissão de NFe desativada',
															);
														} else {
															const err = await res.json();
															toast.error(err.error || 'Erro ao atualizar');
														}
													} catch (_err) {
														toast.error('Erro ao atualizar emissão');
													} finally {
														setLoadingFiscalAction(false);
													}
												}}
												disabled={
													loadingFiscalAction ||
													!(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
												}
											/>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Card 2 - Dados da Empresa */}
							<Card>
								<CardHeader>
									<div className="flex items-center justify-between gap-2">
										<CardTitle>Dados da Empresa</CardTitle>
										<Badge
											variant={
												(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
													? 'default'
													: 'secondary'
											}
											className={
												(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
													? 'bg-green-600 hover:bg-green-600'
													: ''
											}
										>
											{(fiscalDados?.idEnotas ?? fiscalDados?.id_enotas)
												? 'Cadastrado no eNotas'
												: 'Não cadastrado'}
										</Badge>
									</div>
									<CardDescription>
										Preencha os dados, salve e clique em Cadastrar para
										registrar no eNotas
									</CardDescription>
								</CardHeader>
								<CardContent>
									<VincularEmpresaEnotas
										companyName={String(
											fiscalDados?.razaoSocial ??
												fiscalDados?.nomeFantasia ??
												'',
										)}
										idEnotas={
											(typeof fiscalDados?.idEnotas === 'string'
												? fiscalDados.idEnotas
												: null) ??
											(typeof fiscalDados?.id_enotas === 'string'
												? fiscalDados.id_enotas
												: null) ??
											null
										}
										onVincular={async (idEnotas: string) => {
											setLoadingFiscalAction(true);
											try {
												const res = await fetch(
													'/api/gerencia-system/fiscal/dados-empresa',
													{
														method: 'POST',
														headers: { 'Content-Type': 'application/json' },
														body: JSON.stringify({ idEnotas }),
														credentials: 'include',
													},
												);
												if (res.ok) {
													setFiscalDados(await res.json());
													toast.success(
														'Empresa vinculada ao eNotas com sucesso! Agora envie o certificado digital.',
													);
												} else {
													const err = await res.json().catch(() => ({}));
													toast.error(err.error || 'Erro ao vincular empresa');
												}
											} catch {
												toast.error('Erro ao vincular empresa');
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										loading={loadingFiscalAction}
									/>
									<ControleFiscalForm
										dados={fiscalDados}
										onSave={async (data) => {
											setLoadingFiscalAction(true);
											try {
												const res = await fetch(
													'/api/gerencia-system/fiscal/dados-empresa',
													{
														method: 'POST',
														headers: { 'Content-Type': 'application/json' },
														body: JSON.stringify(data),
														credentials: 'include',
													},
												);
												if (res.ok) {
													setFiscalDados(await res.json());
													toast.success('Dados salvos');
												} else {
													const err = await res.json();
													toast.error(err.error || 'Erro ao salvar');
												}
											} catch (_err) {
												toast.error('Erro ao salvar dados');
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										onEnviarEnotas={async (
											payloadOverride?: Record<string, unknown>,
										) => {
											setLoadingFiscalAction(true);
											try {
												const payload = payloadOverride ?? {
													...fiscalDados,
													...fiscalConfig,
												};
												const res = await fetch(
													'/api/gerencia-system/fiscal/empresas-enotas',
													{
														method: 'POST',
														headers: { 'Content-Type': 'application/json' },
														body: JSON.stringify(payload),
														credentials: 'include',
													},
												);
												const data = await res.json().catch(() => ({}));
												if (res.ok) {
													toast.success(
														data.updated
															? 'Empresa atualizada no eNotas com sucesso. Emissão de NFe disponível.'
															: 'Empresa cadastrada no eNotas com sucesso. Próximo: envie o certificado digital e configure NCM/CFOP.',
													);
													const dadosRes = await fetch(
														'/api/gerencia-system/fiscal/dados-empresa',
														{ credentials: 'include' },
													);
													if (dadosRes.ok)
														setFiscalDados(await dadosRes.json());
												} else {
													toast.error(
														data.error ||
															'Falha ao cadastrar. Verifique os dados e tente novamente.',
													);
												}
											} catch (_err) {
												toast.error(
													'Falha ao cadastrar. Verifique a conexão e a variável ENOTASGW_API_KEY.',
												);
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										loading={loadingFiscalAction}
									/>
								</CardContent>
							</Card>

							{/* Card 3 - Certificado Digital */}
							<Card>
								<CardHeader>
									<CardTitle>Certificado Digital</CardTitle>
									<CardDescription>
										Envie o certificado A1 (.pfx ou .p12) para emissão de NFe
									</CardDescription>
								</CardHeader>
								<CardContent>
									<CertificadoFiscalForm
										onUpload={async (formData) => {
											setLoadingFiscalAction(true);
											try {
												const res = await fetch(
													'/api/gerencia-system/fiscal/certificado-digital',
													{
														method: 'POST',
														body: formData,
														credentials: 'include',
													},
												);
												if (res.ok) {
													toast.success('Certificado enviado com sucesso');
													const dadosRes = await fetch(
														'/api/gerencia-system/fiscal/dados-empresa',
														{ credentials: 'include' },
													);
													if (dadosRes.ok)
														setFiscalDados(await dadosRes.json());
												} else {
													const err = await res.json();
													toast.error(
														err.error || 'Erro ao enviar certificado',
													);
												}
											} catch (_err) {
												toast.error('Erro ao enviar certificado');
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										loading={loadingFiscalAction}
									/>
								</CardContent>
							</Card>

							{/* Card 4 - Configuração Fiscal */}
							<Card>
								<CardHeader>
									<CardTitle>Configuração Fiscal</CardTitle>
									<CardDescription>
										NCM padrão, CFOP e alíquotas para emissão de NFe
									</CardDescription>
								</CardHeader>
								<CardContent>
									<ConfiguracaoFiscalForm
										config={fiscalConfig}
										regimeTributario={Number(
											fiscalDados?.codigoRegimeTributario ?? 1,
										)}
										onSave={async (data) => {
											setLoadingFiscalAction(true);
											try {
												const res = await fetch(
													'/api/gerencia-system/fiscal/configuracao',
													{
														method: 'POST',
														headers: { 'Content-Type': 'application/json' },
														body: JSON.stringify(data),
														credentials: 'include',
													},
												);
												if (res.ok) {
													setFiscalConfig(await res.json());
													toast.success('Configuração salva');
												} else {
													const err = await res.json();
													toast.error(err.error || 'Erro ao salvar');
												}
											} catch (_err) {
												toast.error('Erro ao salvar configuração');
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										loading={loadingFiscalAction}
									/>
								</CardContent>
							</Card>

							{/* Card 5 - Padrões Fiscais */}
							<Card>
								<CardHeader>
									<CardTitle>Padrões Fiscais</CardTitle>
									<CardDescription>
										Até 4 padrões de NCM/CFOP para diferentes tipos de venda
									</CardDescription>
								</CardHeader>
								<CardContent>
									<PadroesFiscaisForm
										padroes={fiscalPadroes}
										onSave={async (padroes) => {
											setLoadingFiscalAction(true);
											try {
												const res = await fetch(
													'/api/gerencia-system/fiscal/padroes',
													{
														method: 'POST',
														headers: { 'Content-Type': 'application/json' },
														body: JSON.stringify({ padroes }),
														credentials: 'include',
													},
												);
												if (res.ok) {
													setFiscalPadroes(await res.json());
													toast.success('Padrões salvos');
												} else {
													const err = await res.json();
													toast.error(err.error || 'Erro ao salvar');
												}
											} catch (_err) {
												toast.error('Erro ao salvar padrões');
											} finally {
												setLoadingFiscalAction(false);
											}
										}}
										loading={loadingFiscalAction}
									/>
								</CardContent>
							</Card>

							{/* Inutilização de Numeração */}
							<NfeInutilizacao serieAtual={Number(fiscalDados?.serie ?? 1)} />

							{/* Contador: resumo mensal das NF-e por e-mail */}
							<ContadorEnvio />
						</>
					)}
				</TabsContent>

				{/* Tab Gerenciamento de Armazenamento */}
				<TabsContent value="armazenamento" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle className="flex items-center gap-2">
										<HardDrive className="h-5 w-5 text-blue-600 dark:text-blue-400" />
										Gerenciamento de Armazenamento
									</CardTitle>
									<CardDescription>
										Gerencie imagens e arquivos armazenados no sistema
									</CardDescription>
								</div>
								<Button
									variant="outline"
									onClick={buscarEstatisticasImagens}
									disabled={loadingImageStats}
								>
									{loadingImageStats ? (
										<>
											<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
											Carregando...
										</>
									) : (
										<>
											<RefreshCw className="mr-2 h-4 w-4" />
											Atualizar Estatísticas
										</>
									)}
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								{/* Card de Limpeza de Imagens Antigas */}
								<Card className="border-2 border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/30">
									<CardHeader>
										<div className="flex items-center gap-3">
											<div className="p-3 bg-orange-100 dark:bg-orange-900/50 rounded-lg">
												<Image className="h-6 w-6 text-orange-600 dark:text-orange-400" />
											</div>
											<div>
												<CardTitle className="text-lg">
													Limpeza Automática de Imagens
												</CardTitle>
												<CardDescription className="mt-1">
													Remove imagens de pedidos com mais de 3 meses
													automaticamente
												</CardDescription>
											</div>
										</div>
									</CardHeader>
									<CardContent className="space-y-4">
										{imageStats ? (
											<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
												<div className="p-4 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
													<div className="flex items-center gap-2 mb-2">
														<Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
														<p className="text-sm font-medium text-muted-foreground">
															Pedidos Antigos
														</p>
													</div>
													<p className="text-2xl font-bold">
														{imageStats.pedidosComImagensAntigas}
													</p>
													<p className="text-xs text-muted-foreground mt-1">
														pedidos com imagens antigas
													</p>
												</div>
												<div className="p-4 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
													<div className="flex items-center gap-2 mb-2">
														<Image className="h-4 w-4 text-orange-600 dark:text-orange-400" />
														<p className="text-sm font-medium text-muted-foreground">
															Total de Imagens
														</p>
													</div>
													<p className="text-2xl font-bold">
														{imageStats.totalImagensAntigas}
													</p>
													<p className="text-xs text-muted-foreground mt-1">
														imagens podem ser removidas
													</p>
												</div>
												<div className="p-4 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
													<div className="flex items-center gap-2 mb-2">
														<Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
														<p className="text-sm font-medium text-muted-foreground">
															Data Limite
														</p>
													</div>
													<p className="text-sm font-bold">
														{new Date(imageStats.dataLimite).toLocaleDateString(
															'pt-BR',
														)}
													</p>
													<p className="text-xs text-muted-foreground mt-1">
														pedidos anteriores a esta data
													</p>
												</div>
											</div>
										) : (
											<div className="p-8 text-center bg-white dark:bg-gray-900 rounded-lg border border-dashed dark:border-gray-800">
												<HardDrive className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
												<p className="text-sm text-muted-foreground mb-4">
													Clique em "Atualizar Estatísticas" para carregar
													informações sobre imagens antigas
												</p>
											</div>
										)}

										<div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
											<AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
											<div className="space-y-2 flex-1">
												<p className="text-sm font-medium text-yellow-900 dark:text-yellow-200">
													Atenção: Esta ação é irreversível
												</p>
												<p className="text-sm text-yellow-800 dark:text-yellow-300">
													A limpeza removerá permanentemente todas as imagens
													(logos, logos raw, prévias e etiquetas) de pedidos com
													data superior a 3 meses. As referências no banco de
													dados serão limpas, mas os dados do pedido
													permanecerão intactos.
												</p>
											</div>
										</div>

										<div className="flex items-center justify-between pt-4">
											<div className="space-y-1">
												<p className="text-sm font-medium">
													Limpeza Automática
												</p>
												<p className="text-xs text-muted-foreground">
													Remover imagens de pedidos com mais de 3 meses
												</p>
											</div>
											<Button
												onClick={limparImagensAntigas}
												disabled={
													cleaningImages ||
													!imageStats ||
													imageStats.totalImagensAntigas === 0
												}
												variant="destructive"
											>
												{cleaningImages ? (
													<>
														<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
														Limpando...
													</>
												) : (
													<>
														<Trash2 className="mr-2 h-4 w-4" />
														Executar Limpeza
													</>
												)}
											</Button>
										</div>
									</CardContent>
								</Card>

								{/* Informações Adicionais */}
								<Card>
									<CardHeader>
										<CardTitle className="text-lg">
											Informações do Sistema
										</CardTitle>
									</CardHeader>
									<CardContent>
										<div className="space-y-3">
											<div className="flex items-center justify-between py-2 border-b">
												<span className="text-sm text-muted-foreground">
													Armazenamento em uso
												</span>
												<span className="text-sm font-medium">
													Vercel Blob Storage
												</span>
											</div>
											<div className="flex items-center justify-between py-2 border-b">
												<span className="text-sm text-muted-foreground">
													Política de retenção
												</span>
												<span className="text-sm font-medium">3 meses</span>
											</div>
											<div className="flex items-center justify-between py-2">
												<span className="text-sm text-muted-foreground">
													Tipos de arquivo
												</span>
												<span className="text-sm font-medium">
													Imagens (PNG, JPG) e PDF
												</span>
											</div>
										</div>
									</CardContent>
								</Card>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Gerenciamento do Omni */}
				<TabsContent value="omni" className="space-y-4">
					{/* Status do Socket WebSocket */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Webhook className="h-5 w-5 text-blue-600 dark:text-blue-400" />
								Status do WebSocket
							</CardTitle>
							<CardDescription>
								Monitoramento da conexão WebSocket em tempo real
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="flex items-center justify-between p-4 border rounded-lg">
									<div className="flex items-center gap-3">
										<div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
											<Webhook className="h-6 w-6 text-blue-600 dark:text-blue-400" />
										</div>
										<div>
											<p className="font-semibold">Conexão WebSocket</p>
											<p className="text-sm text-muted-foreground">
												{typeof window !== 'undefined'
													? process.env.NEXT_PUBLIC_SOCKET_URL ||
														'http://localhost:3000'
													: 'http://localhost:3000'}
											</p>
										</div>
									</div>
									<div className="flex items-center gap-2">
										<Badge
											className={`${getSocketStatusBadge().className} flex items-center gap-1`}
										>
											{getSocketStatusBadge().icon}
											{getSocketStatusBadge().label}
										</Badge>
									</div>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<div className="p-4 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
										<div className="flex items-center gap-2 mb-2">
											<Wifi className="h-4 w-4 text-blue-600 dark:text-blue-400" />
											<p className="text-sm font-medium text-muted-foreground">
												Socket ID
											</p>
										</div>
										<p className="text-sm font-bold">{socket?.id || 'N/A'}</p>
									</div>
									<div className="p-4 bg-white dark:bg-gray-900 rounded-lg border dark:border-gray-800">
										<div className="flex items-center gap-2 mb-2">
											<Settings className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
											<p className="text-sm font-medium text-muted-foreground">
												Status da Conexão
											</p>
										</div>
										<p className="text-sm font-bold">
											{socket?.connected ? 'Conectado' : 'Desconectado'}
										</p>
									</div>
								</div>

								{error && (
									<div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
										<div className="flex items-start gap-3">
											<AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
											<div className="space-y-1 flex-1">
												<p className="text-sm font-medium text-red-900 dark:text-red-200">
													Erro na conexão WebSocket
												</p>
												<p className="text-sm text-red-800 dark:text-red-300">
													{error.message || 'Erro desconhecido'}
												</p>
											</div>
										</div>
									</div>
								)}

								<div className="flex gap-2">
									<Button
										variant="outline"
										onClick={() => {
											console.log(
												'[WebSocket Debug] Botão Conectar/Desconectar clicado',
												{
													socketExists: !!socket,
													currentStatus: socket?.connected
														? 'conectado'
														: 'desconectado',
													socketId: socket?.id,
												},
											);

											if (socket) {
												if (socket.connected) {
													console.log(
														'[WebSocket Debug] Desconectando socket manualmente...',
													);
													socket.disconnect();
												} else {
													console.log(
														'[WebSocket Debug] Conectando socket manualmente...',
														{
															url: socket.io?.uri,
															transport: socket.io?.engine?.transport?.name,
														},
													);
													socket.connect();
												}
											} else {
												console.warn(
													'[WebSocket Debug] ⚠️ Tentativa de conectar/desconectar sem socket inicializado',
												);
											}
										}}
										disabled={!socket}
									>
										{socket?.connected ? 'Desconectar' : 'Conectar'}
									</Button>
									<Button
										variant="outline"
										onClick={() => {
											console.log(
												'[WebSocket Debug] Botão Reiniciar Conexão clicado',
												{
													socketExists: !!socket,
													currentStatus: socket?.connected
														? 'conectado'
														: 'desconectado',
													socketId: socket?.id,
												},
											);

											if (socket) {
												console.log(
													'[WebSocket Debug] Iniciando reinicialização do socket...',
												);
												socket.disconnect();

												setTimeout(() => {
													console.log(
														'[WebSocket Debug] Reconectando socket após 1 segundo...',
													);
													socket.connect();
												}, 1000);
											} else {
												console.warn(
													'[WebSocket Debug] ⚠️ Tentativa de reiniciar sem socket inicializado',
												);
											}
										}}
										disabled={!socket || !socket.connected}
									>
										<RefreshCw className="mr-2 h-4 w-4" />
										Reiniciar Conexão
									</Button>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Configurações da Instância */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Settings className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
								Configurações da Instância OmniChat
							</CardTitle>
							<CardDescription>
								Gerencie a conexão com o WhatsApp através do OmniChat
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="flex items-center justify-between p-4 border rounded-lg">
									<div className="flex items-center gap-3">
										<div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
											<Smartphone className="h-6 w-6 text-blue-600 dark:text-blue-400" />
										</div>
										<div>
											<p className="font-semibold">
												{omniInstanceInfo?.instanceName ||
													omniInstanceInfo?.profileName ||
													'Instância OmniChat'}
											</p>
											<p className="text-sm text-muted-foreground">
												{omniInstanceInfo?.phoneNumber
													? `WhatsApp Business - ${omniInstanceInfo.phoneNumber}`
													: 'OmniChat WhatsApp Business API'}
											</p>
										</div>
									</div>
									<div className="flex items-center gap-2">
										<Badge
											className={`${getOmniStatusBadge().className} flex items-center gap-1`}
										>
											{getOmniStatusBadge().icon}
											{getOmniStatusBadge().label}
										</Badge>
									</div>
								</div>
								<div className="flex gap-2">
									<Button
										variant="outline"
										className="bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/50"
										onClick={toggleOmniConnection}
										disabled={loadingOmniAction || omniStatus === 'carregando'}
									>
										{loadingOmniAction ? (
											<>
												<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
												Processando...
											</>
										) : omniStatus === 'conectado' ? (
											'Desconectar'
										) : (
											'Conectar'
										)}
									</Button>
									<Button
										variant="outline"
										className="bg-gray-50 dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800"
										onClick={reiniciarOmni}
										disabled={loadingOmniAction || omniStatus === 'carregando'}
									>
										<RefreshCw
											className={`mr-2 h-4 w-4 ${loadingOmniAction ? 'animate-spin' : ''}`}
										/>
										Reiniciar
									</Button>
									<Button
										variant="outline"
										onClick={verificarStatusOmni}
										disabled={loadingOmniAction}
									>
										Atualizar Status
									</Button>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Gerenciamento do Agente IA */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Bot className="h-5 w-5 text-green-600 dark:text-green-400" />
								Gerenciamento do Agente IA
							</CardTitle>
							<CardDescription>
								Gerencie a distribuição de conversas para o Agente IA
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								{/* Status da IA de Atendimento */}
								<div
									className={`flex items-center justify-between p-4 border-2 rounded-lg ${
										agenteIAAtivo
											? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
											: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800'
									}`}
								>
									<div className="flex items-center gap-3">
										<div
											className={`p-2 rounded-lg ${
												agenteIAAtivo
													? 'bg-green-100 dark:bg-green-900/50'
													: 'bg-red-100 dark:bg-red-900/50'
											}`}
										>
											<Bot
												className={`h-6 w-6 ${
													agenteIAAtivo
														? 'text-green-600 dark:text-green-400'
														: 'text-red-600 dark:text-red-400'
												}`}
											/>
										</div>
										<div>
											<p className="font-semibold">
												IA de Atendimento{' '}
												{agenteIAAtivo ? 'Ativa' : 'Desativada'}
											</p>
											<p className="text-sm text-muted-foreground">
												{agenteIAAtivo
													? 'Mensagens estão sendo processadas e enviadas ao OmniChat IA'
													: 'Mensagens NÃO estão sendo enviadas ao OmniChat IA'}
											</p>
										</div>
									</div>
									<div className="flex items-center gap-3">
										{loadingIAToggle && (
											<LoaderIcon className="h-4 w-4 animate-spin text-muted-foreground" />
										)}
										<Badge
											className={
												agenteIAAtivo
													? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
													: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
											}
										>
											{agenteIAAtivo ? 'ON' : 'OFF'}
										</Badge>
										<Switch
											checked={agenteIAAtivo}
											onCheckedChange={toggleAgenteIA}
											disabled={loadingIAToggle}
										/>
									</div>
								</div>

								{/* Alerta quando desativado */}
								{!agenteIAAtivo && (
									<div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
										<AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
										<div className="space-y-1 flex-1">
											<p className="text-sm font-medium text-yellow-900 dark:text-yellow-200">
												Atenção: IA de Atendimento Desativada
											</p>
											<p className="text-sm text-yellow-800 dark:text-yellow-300">
												As mensagens recebidas pelo WhatsApp{' '}
												<strong>não serão enviadas ao OmniChat IA</strong>. Os
												clientes não receberão respostas automáticas da IA.
											</p>
										</div>
									</div>
								)}

								{/* Voltar Chamados para IA */}
								<div className="flex items-center justify-between p-4 border rounded-lg bg-blue-50 dark:bg-blue-950/30">
									<div className="flex items-center gap-3">
										<ArrowRight className="h-6 w-6 text-blue-600 dark:text-blue-400" />
										<div>
											<h4 className="font-semibold">
												Voltar Chamados para Agente IA
											</h4>
											<p className="text-sm text-muted-foreground">
												Transfere todas as conversas atuais que não estão com o
												Agente IA para ele
											</p>
										</div>
									</div>
									<Button
										onClick={voltarChamadosParaIA}
										className="bg-blue-600 hover:bg-blue-700 text-white"
										disabled={loadingOmniAction}
									>
										{loadingOmniAction ? (
											<>
												<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
												Processando...
											</>
										) : (
											'Executar Ação'
										)}
									</Button>
								</div>

								<div className="space-y-3">
									<h4 className="font-medium">Esta ação irá:</h4>
									<ul className="space-y-2 text-sm text-muted-foreground">
										<li className="flex items-center gap-2">
											<CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
											Identificar todos os chats que não estão atribuídos ao
											Agente IA
										</li>
										<li className="flex items-center gap-2">
											<CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
											Transferir automaticamente essas conversas para o Agente
											IA
										</li>
										<li className="flex items-center gap-2">
											<CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
											Manter as conversas já atribuídas ao Agente IA inalteradas
										</li>
										<li className="flex items-center gap-2">
											<CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
											Atualizar a interface em tempo real
										</li>
									</ul>
								</div>

								{/* Recriar Workflows IA */}
								<div className="flex items-center justify-between p-4 border rounded-lg bg-orange-50 dark:bg-orange-950/30">
									<div className="flex items-center gap-3">
										<RotateCcw className="h-6 w-6 text-orange-600 dark:text-orange-400" />
										<div>
											<h4 className="font-semibold">Recriar Workflows de IA</h4>
											<p className="text-sm text-muted-foreground">
												Deleta os workflows e credenciais antigos no n8n e
												recria do zero
											</p>
											{omniSetupStatus && (
												<Badge
													variant="outline"
													className={`mt-1 text-xs ${
														omniSetupStatus === 'ready'
															? 'border-green-300 text-green-600'
															: omniSetupStatus === 'error'
																? 'border-red-300 text-red-600'
																: 'border-yellow-300 text-yellow-600'
													}`}
												>
													{omniSetupStatus === 'ready'
														? 'IA Configurada'
														: omniSetupStatus === 'error'
															? 'Erro na Configuração'
															: omniSetupStatus === 'n8n_creating'
																? 'Criando...'
																: `Status: ${omniSetupStatus}`}
												</Badge>
											)}
										</div>
									</div>
									<Button
										variant="outline"
										onClick={recreateWorkflows}
										className="border-orange-300 text-orange-600 hover:bg-orange-100 dark:hover:bg-orange-950"
										disabled={loadingRecriarIA}
									>
										{loadingRecriarIA ? (
											<>
												<LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
												Recriando...
											</>
										) : (
											<>
												<RotateCcw className="mr-2 h-4 w-4" />
												Recriar IA
											</>
										)}
									</Button>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Logo da Empresa */}
				<TabsContent value="logo-empresa" className="space-y-4">
					<LogoEmpresaTab />
				</TabsContent>

				{/* Tab Validação DB (dev-only) */}
				{isDev && (
					<TabsContent value="validacao-db" className="space-y-4">
						<SchemaValidation />
					</TabsContent>
				)}
			</Tabs>

			{/* Modal de Visualização de Usuário */}
			<Dialog open={isViewUsuarioOpen} onOpenChange={setIsViewUsuarioOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Detalhes do Usuário</DialogTitle>
						<DialogDescription>
							Informações completas do usuário selecionado
						</DialogDescription>
					</DialogHeader>
					{usuarioSelecionado && (
						<div className="space-y-4">
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label>Nome Completo</Label>
									<p className="text-sm font-medium p-2 bg-gray-50 dark:bg-gray-900 rounded">
										{usuarioSelecionado.nome}
									</p>
								</div>
								<div className="space-y-2">
									<Label>E-mail</Label>
									<p className="text-sm font-medium p-2 bg-gray-50 dark:bg-gray-900 rounded">
										{usuarioSelecionado.email}
									</p>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label>Cargo</Label>
									<Badge variant="outline" className="text-sm p-2">
										{usuarioSelecionado.cargo}
									</Badge>
								</div>
								<div className="space-y-2">
									<Label>Status</Label>
									<Badge
										className={
											getStatusBadge(
												usuarioSelecionado.ativo ? 'ativo' : 'inativo',
											).className
										}
									>
										{
											getStatusBadge(
												usuarioSelecionado.ativo ? 'ativo' : 'inativo',
											).label
										}
									</Badge>
								</div>
							</div>
							<div className="space-y-2">
								<Label>Data de Criação</Label>
								<p className="text-sm font-medium p-2 bg-gray-50 dark:bg-gray-900 rounded">
									{new Date(usuarioSelecionado.data_criacao).toLocaleDateString(
										'pt-BR',
										{
											day: '2-digit',
											month: '2-digit',
											year: 'numeric',
											hour: '2-digit',
											minute: '2-digit',
										},
									)}
								</p>
							</div>
							<div className="space-y-2">
								<Label>Permissões de Módulos</Label>
								<div className="space-y-2 p-3 bg-gray-50 dark:bg-gray-900 rounded max-h-64 overflow-y-auto">
									{Object.entries(modulosDisplay).map(([key, nome]) => {
										const perm = usuarioSelecionado.permissoes?.[
											key as keyof ModeloPermissoes
										] || {
											canView: false,
											canEdit: false,
											canAdmin: false,
											canPrice: false,
											description: `Módulo ${nome}`,
										};

										return (
											<div
												key={key}
												className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border dark:border-gray-700"
											>
												<div>
													<p className="font-medium text-sm">{nome}</p>
													<p className="text-xs text-muted-foreground">
														{perm.description}
													</p>
												</div>
												<div className="flex gap-1">
													{perm.canView && (
														<Badge
															variant="outline"
															className="text-xs bg-blue-50 dark:bg-blue-950/30"
														>
															Ver
														</Badge>
													)}
													{perm.canEdit && (
														<Badge
															variant="outline"
															className="text-xs bg-yellow-50 dark:bg-yellow-950/30"
														>
															Editar
														</Badge>
													)}
													{perm.canAdmin && (
														<Badge
															variant="outline"
															className="text-xs bg-red-50 dark:bg-red-950/30"
														>
															Admin
														</Badge>
													)}
													{perm.canPrice && (
														<Badge
															variant="outline"
															className="text-xs bg-green-50 dark:bg-green-950/30"
														>
															Preço
														</Badge>
													)}
													{!perm.canView &&
														!perm.canEdit &&
														!perm.canAdmin &&
														!perm.canPrice && (
															<Badge
																variant="outline"
																className="text-xs bg-gray-100 dark:bg-gray-800"
															>
																Sem acesso
															</Badge>
														)}
												</div>
											</div>
										);
									})}
								</div>
							</div>
						</div>
					)}
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setIsViewUsuarioOpen(false)}
						>
							Fechar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Modal de Edição de Usuário */}
			<Dialog open={isEditUsuarioOpen} onOpenChange={setIsEditUsuarioOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Editar Usuário</DialogTitle>
						<DialogDescription>
							Modifique as informações do usuário
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Nome Completo</Label>
								<Input
									value={formData.nome}
									onChange={(e) =>
										setFormData({ ...formData, nome: e.target.value })
									}
									placeholder="Digite o nome"
								/>
							</div>
							<div className="space-y-2">
								<Label>E-mail</Label>
								<Input
									type="email"
									value={formData.email}
									onChange={(e) =>
										setFormData({ ...formData, email: e.target.value })
									}
									placeholder={`email@${process.env.NEXT_PUBLIC_COMPANY_SYSTEM?.replace(' ', '').toLowerCase()}.com`}
								/>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Cargo</Label>
								<Select
									value={formData.cargo}
									onValueChange={(value) =>
										setFormData({ ...formData, cargo: value })
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="administrador">Administrador</SelectItem>
										<SelectItem value="gerente">Gerente</SelectItem>
										<SelectItem value="analista">Analista</SelectItem>
										<SelectItem value="assistente">Assistente</SelectItem>
										<SelectItem value="vendedor">Vendedor</SelectItem>
										<SelectItem value="contador">Contador</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Status</Label>
								<Select
									value={usuarioSelecionado?.ativo ? 'ativo' : 'inativo'}
									onValueChange={(value) => {
										if (usuarioSelecionado) {
											setUsuarioSelecionado({
												...usuarioSelecionado,
												ativo: value === 'ativo',
											});
										}
									}}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="ativo">Ativo</SelectItem>
										<SelectItem value="inativo">Inativo</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setIsEditUsuarioOpen(false)}
						>
							Cancelar
						</Button>
						<Button onClick={salvarEdicaoUsuario}>
							<Save className="mr-2 h-4 w-4" />
							Salvar Alterações
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Modal de Gerenciamento de Permissões do Usuário */}
			<Dialog
				open={isPermissaoUsuarioOpen}
				onOpenChange={setIsPermissaoUsuarioOpen}
			>
				<DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
					<DialogHeader className="shrink-0">
						<DialogTitle className="flex items-center gap-2">
							<Shield className="h-5 w-5 text-primary" />
							Permissões — {usuarioSelecionado?.nome}
						</DialogTitle>
						<DialogDescription className="flex items-center gap-2 flex-wrap">
							<Badge variant="secondary" className="capitalize">
								{usuarioSelecionado?.cargo || 'sem cargo'}
							</Badge>
							<span className="text-muted-foreground text-xs">
								Plano da empresa:
							</span>
							<Badge
								variant="outline"
								className={
									company?.plan === 'PLATINA'
										? 'border-emerald-400 text-emerald-700'
										: company?.plan === 'OURO'
											? 'border-amber-400 text-amber-800'
											: 'border-slate-300 text-slate-700'
								}
							>
								{PLAN_LABELS[(company?.plan as PlanType) ?? 'PRATA']}
							</Badge>
						</DialogDescription>
					</DialogHeader>

					{usuarioSelecionado && permissoesEditadas && (
						<div className="flex flex-col gap-3 min-h-0 flex-1">
							{/* Barra de ações + legenda */}
							<div className="shrink-0 flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
								<div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
									<span>
										<strong className="text-foreground">Ver:</strong> Visualizar
										dados
									</span>
									<span>
										<strong className="text-foreground">Editar:</strong> Criar e
										modificar
									</span>
									<span>
										<strong className="text-foreground">Admin:</strong> Controle
										total
									</span>
									<span>
										<strong className="text-foreground">Preço:</strong> Ver
										valores e preços
									</span>
								</div>
								<Button
									variant="outline"
									size="sm"
									className="shrink-0 gap-2"
									onClick={aplicarPadroesCargo}
								>
									<RotateCcw className="h-3.5 w-3.5" />
									Aplicar Padrões do Cargo
								</Button>
							</div>

							{/* Tabs de categorias */}
							<Tabs
								value={permissaoTab}
								onValueChange={setPermissaoTab}
								className="flex flex-col min-h-0 flex-1"
							>
								<TabsList className="shrink-0 grid grid-cols-5 w-full">
									<TabsTrigger value="principal">Principal</TabsTrigger>
									<TabsTrigger value="financeiro">Financeiro</TabsTrigger>
									<TabsTrigger value="sistema">Sistema</TabsTrigger>
									<TabsTrigger value="ia">IA</TabsTrigger>
									<TabsTrigger value="loja">Loja</TabsTrigger>
								</TabsList>

								{Object.entries(modulosCategorias).map(
									([categoria, modulos]) => (
										<TabsContent
											key={categoria}
											value={categoria}
											className="overflow-y-auto flex-1 mt-3 space-y-2 pr-1"
										>
											{modulos.map((key) => {
												const nome = modulosDisplay[key] ?? key;
												const perm = permissoesEditadas[
													key as keyof ModeloPermissoes
												] || {
													canView: false,
													canEdit: false,
													canAdmin: false,
													canPrice: false,
													description: '',
												};
												const componentName = PERM_KEY_TO_COMPONENT[key];
												const planInfo = componentName
													? getRequiredPlanFor(componentName)
													: undefined;
												const planRequired = planInfo?.requiredPlan;
												const planCovered =
													!planRequired ||
													hasPlanOrAbove(
														company?.plan as PlanType,
														planRequired,
													);
												const showPlanBadge =
													planRequired && planRequired !== 'PRATA';

												return (
													<Card
														key={key}
														className={`border ${!planCovered ? 'opacity-60' : ''}`}
													>
														<CardHeader className="pb-2 pt-3 px-4">
															<div className="flex items-center justify-between gap-2">
																<CardTitle className="text-sm font-medium">
																	{nome}
																</CardTitle>
																{showPlanBadge && planRequired && (
																	<Badge
																		variant="outline"
																		className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${PLAN_BADGE_STYLES[planRequired] ?? ''}`}
																	>
																		{PLAN_LABELS[planRequired]}
																	</Badge>
																)}
															</div>
															{!planCovered && planRequired && (
																<p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
																	Requer plano {PLAN_LABELS[planRequired]} —
																	toggles desabilitados
																</p>
															)}
														</CardHeader>
														<CardContent className="pb-3 px-4">
															<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
																{(
																	[
																		{ field: 'canView', label: 'Ver' },
																		{ field: 'canEdit', label: 'Editar' },
																		{ field: 'canAdmin', label: 'Admin' },
																		{ field: 'canPrice', label: 'Preço' },
																	] as const
																).map(({ field, label }) => (
																	<div
																		key={field}
																		className="flex items-center gap-2"
																	>
																		<Switch
																			id={`${key}-${field}`}
																			checked={perm[field] || false}
																			disabled={!planCovered}
																			onCheckedChange={(checked) => {
																				setPermissoesEditadas({
																					...permissoesEditadas,
																					[key]: { ...perm, [field]: checked },
																				});
																			}}
																		/>
																		<Label
																			htmlFor={`${key}-${field}`}
																			className="text-xs cursor-pointer"
																		>
																			{label}
																		</Label>
																	</div>
																))}
															</div>
														</CardContent>
													</Card>
												);
											})}
										</TabsContent>
									),
								)}
							</Tabs>
						</div>
					)}

					<DialogFooter className="shrink-0 pt-2">
						<Button
							variant="outline"
							onClick={() => {
								setIsPermissaoUsuarioOpen(false);
								setPermissoesEditadas(null);
							}}
						>
							Cancelar
						</Button>
						<Button onClick={salvarPermissoesUsuario}>
							<Save className="mr-2 h-4 w-4" />
							Salvar Permissões
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Modal de Confirmação de Exclusão */}
			<Dialog open={isDeleteUsuarioOpen} onOpenChange={setIsDeleteUsuarioOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
							Confirmar Exclusão
						</DialogTitle>
						<DialogDescription>
							Esta ação não pode ser desfeita. O usuário será permanentemente
							removido do sistema.
						</DialogDescription>
					</DialogHeader>
					{usuarioSelecionado && (
						<div className="space-y-4">
							<div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
								<p className="font-medium text-red-800 dark:text-red-200">
									Usuário a ser excluído:
								</p>
								<p className="text-red-700 dark:text-red-300">
									{usuarioSelecionado.nome}
								</p>
								<p className="text-sm text-red-600 dark:text-red-400">
									{usuarioSelecionado.email}
								</p>
							</div>
							<div className="space-y-2">
								<p className="font-medium">Esta ação irá:</p>
								<ul className="space-y-1 text-sm text-muted-foreground">
									<li className="flex items-center gap-2">
										<XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
										Remover o usuário permanentemente
									</li>
									<li className="flex items-center gap-2">
										<XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
										Revogar todas as permissões de acesso
									</li>
									<li className="flex items-center gap-2">
										<XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
										Impedir futuros acessos ao sistema
									</li>
								</ul>
							</div>
						</div>
					)}
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setIsDeleteUsuarioOpen(false)}
						>
							Cancelar
						</Button>
						<Button
							variant="destructive"
							onClick={confirmarExclusao}
							className="bg-red-600 hover:bg-red-700"
						>
							<Trash2 className="mr-2 h-4 w-4" />
							Confirmar Exclusão
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
