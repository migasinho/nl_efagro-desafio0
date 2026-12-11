'use client';

import {
	Bell,
	Calendar,
	ChevronDown,
	ChevronUp,
	Eye,
	EyeOff,
	Globe,
	Lock,
	LogOut,
	Mail,
	Palette,
	PanelLeft,
	Pin,
	Settings,
	Shield,
	User,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { logout } from '@/app/actions/auth';
import { useAuth } from '@/components/auth-context';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSidebarPreferences } from '@/hooks/use-sidebar-preferences';
import {
	DEFAULT_GROUP_ORDER,
	SIDEBAR_GROUPS,
	SIDEBAR_MENU_ITEMS,
	type SidebarPreferences,
} from '@/lib/sidebar-config';

export function UserMenu() {
	const { user } = useAuth();
	const { theme, setTheme } = useTheme();
	const [isProfileOpen, setIsProfileOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isChangingPassword, setIsChangingPassword] = useState(false);
	const [mounted, setMounted] = useState(false);

	// Estados para alteração de senha
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [showCurrentPassword, setShowCurrentPassword] = useState(false);
	const [showNewPassword, setShowNewPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	// Estados para configurações
	const [emailNotifications, setEmailNotifications] = useState(false);
	const [pushNotifications, setPushNotifications] = useState(true);
	const [language, setLanguage] = useState('pt-BR');

	// Estados para configurações de email de pagamentos
	const [emailPessoal, setEmailPessoal] = useState('');
	const [emailNotificacoesPagamentos, setEmailNotificacoesPagamentos] =
		useState(false);
	const [carregandoConfigEmail, setCarregandoConfigEmail] = useState(false);

	// Preferências do sidebar (estado local do editor no modal)
	const {
		preferences: sidebarPreferences,
		updatePreferences: updateSidebarPreferences,
	} = useSidebarPreferences();
	const [sidebarEditorPrefs, setSidebarEditorPrefs] =
		useState<SidebarPreferences>(() => ({}));

	// Sincronizar editor do sidebar apenas quando abrir o modal
	const prevSettingsOpen = useRef(false);
	useEffect(() => {
		if (isSettingsOpen && !prevSettingsOpen.current) {
			setSidebarEditorPrefs({
				groupOrder: sidebarPreferences.groupOrder?.length
					? [...sidebarPreferences.groupOrder]
					: [...DEFAULT_GROUP_ORDER],
				hiddenItems: sidebarPreferences.hiddenItems?.length
					? [...sidebarPreferences.hiddenItems]
					: [],
				itemOrder: sidebarPreferences.itemOrder
					? { ...sidebarPreferences.itemOrder }
					: {},
				pinnedItems: sidebarPreferences.pinnedItems?.length
					? [...sidebarPreferences.pinnedItems]
					: [],
				expandedGroups:
					sidebarPreferences.expandedGroups != null
						? [...sidebarPreferences.expandedGroups]
						: [...DEFAULT_GROUP_ORDER],
			});
		}
		prevSettingsOpen.current = isSettingsOpen;
	}, [isSettingsOpen, sidebarPreferences]);

	// Evita problemas de hidratação com next-themes
	useEffect(() => {
		setMounted(true);
	}, []);

	// Carregar configurações de email do usuário
	useEffect(() => {
		if (user) {
			const carregarConfigEmail = async () => {
				try {
					const res = await fetch(`/api/usuarios/${user.id}/config-email`);
					if (res.ok) {
						const data = await res.json();
						setEmailPessoal(data.email_pessoal || '');
						setEmailNotifications(data.email_notificacoes || false);
						setEmailNotificacoesPagamentos(
							data.email_notificacoes_pagamentos || false,
						);
					}
				} catch (e) {
					console.error('Erro ao carregar configurações de email:', e);
				}
			};
			carregarConfigEmail();
		}
	}, [user]);

	if (!user) return null;
	if (!mounted) return null;

	const getInitials = (nome: string) => {
		return nome
			.split(' ')
			.map((n) => n[0])
			.join('')
			.toUpperCase()
			.slice(0, 2);
	};

	const getCargoLabel = (cargo: string) => {
		const labels = {
			admin: 'Administrador',
			gerente: 'Gerente',
			funcionario: 'Funcionário',
			contador: 'Contador',
		};
		return labels[cargo as keyof typeof labels] || cargo;
	};

	const getCargoVariant = (cargo: string) => {
		const variants = {
			admin: 'default' as const,
			gerente: 'secondary' as const,
			funcionario: 'outline' as const,
		};
		return variants[cargo as keyof typeof variants] || 'outline';
	};

	const handleChangePassword = async () => {
		if (!currentPassword || !newPassword || !confirmPassword) {
			toast.error('Por favor, preencha todos os campos.');
			return;
		}

		if (newPassword !== confirmPassword) {
			toast.error('As senhas não coincidem.');
			return;
		}

		if (newPassword.length < 6) {
			toast.error('A senha deve ter no mínimo 6 caracteres.');
			return;
		}

		try {
			const response = await fetch('/api/users/change-password', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					userId: user.id,
					currentPassword,
					newPassword,
				}),
			});

			const data = await response.json();

			if (response.ok) {
				toast.success('Senha alterada com sucesso!');
				setCurrentPassword('');
				setNewPassword('');
				setConfirmPassword('');
				setIsChangingPassword(false);
			} else {
				toast.error(data.error || 'Erro ao alterar senha.');
			}
		} catch (_error) {
			toast.error('Erro ao conectar com o servidor.');
		}
	};

	const handleSaveSettings = async () => {
		try {
			setCarregandoConfigEmail(true);

			// Validar email se notificações estão habilitadas
			if (emailNotifications && (!emailPessoal || !emailPessoal.trim())) {
				toast.error(
					'É necessário informar um email pessoal para receber notificações por email',
				);
				return;
			}

			const res = await fetch(`/api/usuarios/${user.id}/config-email`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					email_pessoal: emailPessoal,
					email_notificacoes: emailNotifications,
					email_notificacoes_pagamentos: emailNotificacoesPagamentos,
				}),
			});

			const data = await res.json();
			if (!res.ok) {
				toast.error(data.error || 'Erro ao salvar configurações');
				return;
			}

			// Salvar preferências do sidebar
			const sidebarResult = await updateSidebarPreferences(sidebarEditorPrefs);
			if (!sidebarResult.ok) {
				toast.error(sidebarResult.error || 'Erro ao salvar menu lateral');
				return;
			}

			toast.success('Configurações salvas com sucesso!');
			setIsSettingsOpen(false);
		} catch (_error) {
			toast.error('Erro ao conectar com o servidor');
		} finally {
			setCarregandoConfigEmail(false);
		}
	};

	// Helpers do editor do sidebar
	const toggleSidebarItemVisible = (componentId: string) => {
		setSidebarEditorPrefs((p) => {
			const hidden = new Set(p.hiddenItems ?? []);
			if (hidden.has(componentId)) hidden.delete(componentId);
			else hidden.add(componentId);
			return { ...p, hiddenItems: Array.from(hidden) };
		});
	};
	const moveGroup = (index: number, dir: 1 | -1) => {
		const order = sidebarEditorPrefs.groupOrder ?? [...DEFAULT_GROUP_ORDER];
		const next = index + dir;
		if (next < 0 || next >= order.length) return;
		const arr = [...order];
		[arr[index], arr[next]] = [arr[next], arr[index]];
		setSidebarEditorPrefs((p) => ({ ...p, groupOrder: arr }));
	};
	const moveItem = (groupId: string, index: number, dir: 1 | -1) => {
		const items = SIDEBAR_MENU_ITEMS.filter((i) => i.group === groupId);
		const order =
			sidebarEditorPrefs.itemOrder?.[groupId] ?? items.map((i) => i.component);
		const next = index + dir;
		if (next < 0 || next >= order.length) return;
		const arr = [...order];
		[arr[index], arr[next]] = [arr[next], arr[index]];
		setSidebarEditorPrefs((p) => ({
			...p,
			itemOrder: { ...(p.itemOrder ?? {}), [groupId]: arr },
		}));
	};
	const toggleSidebarPin = (componentId: string) => {
		setSidebarEditorPrefs((p) => {
			const current = p.pinnedItems ?? [];
			const next = current.includes(componentId)
				? current.filter((c) => c !== componentId)
				: [...current, componentId];
			return { ...p, pinnedItems: next };
		});
	};
	const restoreSidebarDefault = () => {
		setSidebarEditorPrefs({
			groupOrder: [...DEFAULT_GROUP_ORDER],
			hiddenItems: [],
			itemOrder: {},
			pinnedItems: [],
			expandedGroups: [...DEFAULT_GROUP_ORDER],
		});
	};
	const toggleExpandedGroup = (groupId: string) => {
		setSidebarEditorPrefs((p) => {
			const current = p.expandedGroups ?? [];
			const next = current.includes(groupId)
				? current.filter((g) => g !== groupId)
				: [...current, groupId];
			return { ...p, expandedGroups: next };
		});
	};

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" className="relative h-10 w-10 rounded-full">
						<Avatar className="h-10 w-10">
							<AvatarFallback className="bg-green-100 text-green-700">
								{getInitials(user.nome)}
							</AvatarFallback>
						</Avatar>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent className="w-56" align="end" forceMount>
					<DropdownMenuLabel className="font-normal">
						<div className="flex flex-col space-y-2">
							<p className="text-sm font-medium leading-none">{user.nome}</p>
							<p className="text-xs leading-none text-muted-foreground">
								{user.email}
							</p>
							<Badge variant={getCargoVariant(user.cargo)} className="w-fit">
								{getCargoLabel(user.cargo)}
							</Badge>
						</div>
					</DropdownMenuLabel>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={() => setIsProfileOpen(true)}>
						<User className="mr-2 h-4 w-4" />
						<span>Perfil</span>
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => setIsSettingsOpen(true)}>
						<Settings className="mr-2 h-4 w-4" />
						<span>Configurações</span>
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={() => logout()} className="text-red-600">
						<LogOut className="mr-2 h-4 w-4" />
						<span>Sair</span>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			{/* Modal de Perfil */}
			<Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
				<DialogContent className="sm:max-w-[600px]">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<User className="h-5 w-5 text-emerald-600" />
							Meu Perfil
						</DialogTitle>
						<DialogDescription>
							Visualize e gerencie suas informações de perfil
						</DialogDescription>
					</DialogHeader>

					<Tabs defaultValue="info" className="w-full">
						<TabsList className="grid w-full grid-cols-2">
							<TabsTrigger value="info">Informações</TabsTrigger>
							<TabsTrigger value="security">Segurança</TabsTrigger>
						</TabsList>

						<TabsContent value="info" className="space-y-4 mt-4">
							<div className="flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-950 dark:to-blue-950 rounded-lg border border-emerald-100 dark:border-emerald-800">
								<Avatar className="h-20 w-20">
									<AvatarFallback className="bg-emerald-600 dark:bg-emerald-700 text-white text-2xl">
										{getInitials(user.nome)}
									</AvatarFallback>
								</Avatar>
								<div className="flex-1">
									<h3 className="text-lg font-semibold text-foreground">
										{user.nome}
									</h3>
									<p className="text-sm text-muted-foreground">{user.email}</p>
									<Badge variant={getCargoVariant(user.cargo)} className="mt-2">
										{getCargoLabel(user.cargo)}
									</Badge>
								</div>
							</div>

							<div className="space-y-4">
								<div className="grid gap-3">
									<div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
										<Mail className="h-5 w-5 text-muted-foreground" />
										<div>
											<Label className="text-xs text-muted-foreground">
												E-mail
											</Label>
											<p className="text-sm font-medium text-foreground">
												{user.email}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
										<Shield className="h-5 w-5 text-muted-foreground" />
										<div>
											<Label className="text-xs text-muted-foreground">
												Cargo
											</Label>
											<p className="text-sm font-medium text-foreground">
												{getCargoLabel(user.cargo)}
											</p>
										</div>
									</div>

									<div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
										<Calendar className="h-5 w-5 text-muted-foreground" />
										<div>
											<Label className="text-xs text-muted-foreground">
												Status da Conta
											</Label>
											<div className="flex items-center gap-2">
												<div className="w-2 h-2 bg-green-500 rounded-full"></div>
												<p className="text-sm font-medium text-foreground">
													Ativo
												</p>
											</div>
										</div>
									</div>
								</div>
							</div>
						</TabsContent>

						<TabsContent value="security" className="space-y-4 mt-4">
							{!isChangingPassword ? (
								<div className="space-y-4">
									<div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
										<div className="flex items-start gap-3">
											<Lock className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
											<div className="flex-1">
												<h4 className="font-medium text-blue-900 dark:text-blue-100">
													Senha
												</h4>
												<p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
													Mantenha sua conta segura alterando sua senha
													regularmente
												</p>
											</div>
										</div>
									</div>
									<Button
										onClick={() => setIsChangingPassword(true)}
										className="w-full"
									>
										<Lock className="mr-2 h-4 w-4" />
										Alterar Senha
									</Button>
								</div>
							) : (
								<div className="space-y-4">
									<div className="space-y-2">
										<Label htmlFor="current-password">Senha Atual</Label>
										<div className="relative">
											<Input
												id="current-password"
												type={showCurrentPassword ? 'text' : 'password'}
												value={currentPassword}
												onChange={(e) => setCurrentPassword(e.target.value)}
												placeholder="Digite sua senha atual"
											/>
											<button
												type="button"
												onClick={() =>
													setShowCurrentPassword(!showCurrentPassword)
												}
												className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
											>
												{showCurrentPassword ? (
													<EyeOff className="h-4 w-4" />
												) : (
													<Eye className="h-4 w-4" />
												)}
											</button>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="new-password">Nova Senha</Label>
										<div className="relative">
											<Input
												id="new-password"
												type={showNewPassword ? 'text' : 'password'}
												value={newPassword}
												onChange={(e) => setNewPassword(e.target.value)}
												placeholder="Digite sua nova senha"
											/>
											<button
												type="button"
												onClick={() => setShowNewPassword(!showNewPassword)}
												className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
											>
												{showNewPassword ? (
													<EyeOff className="h-4 w-4" />
												) : (
													<Eye className="h-4 w-4" />
												)}
											</button>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="confirm-password">
											Confirmar Nova Senha
										</Label>
										<div className="relative">
											<Input
												id="confirm-password"
												type={showConfirmPassword ? 'text' : 'password'}
												value={confirmPassword}
												onChange={(e) => setConfirmPassword(e.target.value)}
												placeholder="Confirme sua nova senha"
											/>
											<button
												type="button"
												onClick={() =>
													setShowConfirmPassword(!showConfirmPassword)
												}
												className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
											>
												{showConfirmPassword ? (
													<EyeOff className="h-4 w-4" />
												) : (
													<Eye className="h-4 w-4" />
												)}
											</button>
										</div>
									</div>

									<div className="flex gap-2">
										<Button
											variant="outline"
											onClick={() => {
												setIsChangingPassword(false);
												setCurrentPassword('');
												setNewPassword('');
												setConfirmPassword('');
											}}
											className="flex-1"
										>
											Cancelar
										</Button>
										<Button onClick={handleChangePassword} className="flex-1">
											Salvar Senha
										</Button>
									</div>
								</div>
							)}
						</TabsContent>
					</Tabs>
				</DialogContent>
			</Dialog>

			{/* Modal de Configurações */}
			<Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
				<DialogContent className="sm:max-w-[600px]">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Settings className="h-5 w-5 text-emerald-600" />
							Configurações
						</DialogTitle>
						<DialogDescription>
							Personalize sua experiência no sistema
						</DialogDescription>
					</DialogHeader>

					<Tabs defaultValue="notifications" className="w-full">
						<TabsList className="grid w-full grid-cols-3">
							<TabsTrigger value="notifications">Notificações</TabsTrigger>
							<TabsTrigger value="appearance">Aparência</TabsTrigger>
							<TabsTrigger value="preferences">Preferências</TabsTrigger>
						</TabsList>

						<TabsContent value="notifications" className="space-y-4 mt-4">
							<div className="space-y-4">
								<div className="p-4 bg-gradient-to-r from-blue-50 to-emerald-50 dark:from-blue-950 dark:to-emerald-950 border border-blue-200 dark:border-blue-800 rounded-lg">
									<div className="flex items-center gap-3">
										<Bell className="h-5 w-5 text-blue-600 dark:text-blue-400" />
										<div>
											<h4 className="font-medium text-foreground">
												Central de Notificações
											</h4>
											<p className="text-sm text-muted-foreground mt-0.5">
												Configure como deseja receber notificações
											</p>
										</div>
									</div>
								</div>

								<div className="space-y-3">
									{/* Campo de Email Pessoal */}
									<div className="space-y-2">
										<Label htmlFor="email-pessoal-notificacoes">
											Email Pessoal para Notificações
										</Label>
										<Input
											id="email-pessoal-notificacoes"
											type="email"
											value={emailPessoal}
											onChange={(e) => setEmailPessoal(e.target.value)}
											placeholder="seu-email@exemplo.com"
											disabled={carregandoConfigEmail}
										/>
										<p className="text-xs text-muted-foreground">
											Este email será usado para receber notificações por email
										</p>
									</div>

									<div className="flex items-center justify-between p-3 bg-muted rounded-lg">
										<div className="flex items-center gap-3">
											<Mail className="h-5 w-5 text-muted-foreground" />
											<div>
												<Label className="font-medium text-foreground">
													Notificações por E-mail
												</Label>
												<p className="text-xs text-muted-foreground">
													Receba atualizações por e-mail
												</p>
											</div>
										</div>
										<Switch
											checked={emailNotifications}
											onCheckedChange={(checked) => {
												if (
													checked &&
													(!emailPessoal || !emailPessoal.trim())
												) {
													toast.error(
														'É necessário informar um email pessoal primeiro',
													);
													return;
												}
												setEmailNotifications(checked);
											}}
											disabled={carregandoConfigEmail || !emailPessoal.trim()}
										/>
									</div>

									<div className="flex items-center justify-between p-3 bg-muted rounded-lg">
										<div className="flex items-center gap-3">
											<Bell className="h-5 w-5 text-muted-foreground" />
											<div>
												<Label className="font-medium text-foreground">
													Notificações Push
												</Label>
												<p className="text-xs text-muted-foreground">
													Alertas no navegador
												</p>
											</div>
										</div>
										<Switch
											checked={pushNotifications}
											onCheckedChange={setPushNotifications}
										/>
									</div>
								</div>

								{/* Configurações de Email para Pagamentos (apenas admin) */}
								{user.cargo === 'admin' && (
									<div className="mt-6 pt-6 border-t">
										<div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950 border border-yellow-200 dark:border-yellow-800 rounded-lg mb-4">
											<div className="flex items-center gap-3">
												<Calendar className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
												<div>
													<h4 className="font-medium text-foreground">
														Notificações de Pagamentos Agendados
													</h4>
													<p className="text-sm text-muted-foreground mt-0.5">
														Receba emails quando houver pagamentos agendados
														vencendo
													</p>
												</div>
											</div>
										</div>

										<div className="space-y-3">
											<div className="flex items-center justify-between p-3 bg-muted rounded-lg">
												<div className="flex items-center gap-3 flex-1">
													<Calendar className="h-5 w-5 text-muted-foreground" />
													<div>
														<Label className="font-medium text-foreground">
															Receber Notificações de Pagamentos
														</Label>
														<p className="text-xs text-muted-foreground">
															Email automático quando pagamentos agendados
															vencem hoje
														</p>
													</div>
												</div>
												<Switch
													checked={emailNotificacoesPagamentos}
													onCheckedChange={(checked) => {
														if (checked && !emailPessoal.trim()) {
															toast.error(
																'É necessário informar um email pessoal primeiro',
															);
															return;
														}
														setEmailNotificacoesPagamentos(checked);
													}}
													disabled={
														carregandoConfigEmail || !emailPessoal.trim()
													}
												/>
											</div>
										</div>
									</div>
								)}
							</div>
						</TabsContent>

						<TabsContent value="appearance" className="space-y-4 mt-4">
							<div className="space-y-4">
								<div className="p-4 bg-gradient-to-r from-emerald-50 to-pink-50 dark:from-emerald-950 dark:to-pink-950 border border-emerald-200 dark:border-emerald-800 rounded-lg">
									<div className="flex items-center gap-3">
										<Palette className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
										<div>
											<h4 className="font-medium text-foreground">
												Personalização Visual
											</h4>
											<p className="text-sm text-muted-foreground mt-0.5">
												Ajuste a aparência do sistema
											</p>
										</div>
									</div>
								</div>

								<div className="space-y-3">
									<div className="space-y-2">
										<Label>Tema</Label>
										<div className="grid grid-cols-3 gap-2">
											<button
												onClick={() => setTheme('light')}
												className={`p-3 rounded-lg border-2 transition-all ${
													theme === 'light'
														? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-500'
														: 'border-border bg-card hover:border-emerald-300 dark:hover:border-emerald-700'
												}`}
											>
												<div className="text-sm font-medium text-foreground">
													☀️ Claro
												</div>
											</button>
											<button
												onClick={() => setTheme('dark')}
												className={`p-3 rounded-lg border-2 transition-all ${
													theme === 'dark'
														? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-500'
														: 'border-border bg-card hover:border-emerald-300 dark:hover:border-emerald-700'
												}`}
											>
												<div className="text-sm font-medium text-foreground">
													🌙 Escuro
												</div>
											</button>
											<button
												onClick={() => setTheme('system')}
												className={`p-3 rounded-lg border-2 transition-all ${
													theme === 'system'
														? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-500'
														: 'border-border bg-card hover:border-emerald-300 dark:hover:border-emerald-700'
												}`}
											>
												<div className="text-sm font-medium text-foreground">
													🔄 Sistema
												</div>
											</button>
										</div>
									</div>
								</div>
							</div>
						</TabsContent>

						<TabsContent value="preferences" className="space-y-4 mt-4">
							<div className="space-y-4">
								<div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950 border border-green-200 dark:border-green-800 rounded-lg">
									<div className="flex items-center gap-3">
										<Globe className="h-5 w-5 text-green-600 dark:text-green-400" />
										<div>
											<h4 className="font-medium text-foreground">
												Preferências Gerais
											</h4>
											<p className="text-sm text-muted-foreground mt-0.5">
												Configure opções do sistema
											</p>
										</div>
									</div>
								</div>

								<div className="space-y-3">
									<div className="space-y-2">
										<Label htmlFor="language">Idioma</Label>
										<select
											id="language"
											value={language}
											onChange={(e) => setLanguage(e.target.value)}
											className="w-full h-9 rounded-md border border-input bg-background text-foreground px-3 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:focus:ring-emerald-400/20"
										>
											<option value="pt-BR">Português (Brasil)</option>
											<option value="en-US">English (US)</option>
											<option value="es-ES">Español</option>
										</select>
									</div>

									{/* Personalização do Menu Lateral */}
									<div className="pt-4 border-t border-border">
										<div className="flex items-center justify-between mb-3">
											<div className="flex items-center gap-2">
												<PanelLeft className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
												<div>
													<h4 className="font-medium text-foreground">
														Personalização do Menu Lateral
													</h4>
													<p className="text-xs text-muted-foreground">
														Mostrar/ocultar itens e reordenar categorias e abas
													</p>
												</div>
											</div>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={restoreSidebarDefault}
											>
												Restaurar padrão
											</Button>
										</div>
										<div className="mb-3 rounded-lg border border-border bg-muted/20 p-2">
											<p className="text-xs font-medium text-foreground mb-2">
												Categorias abertas ao iniciar
											</p>
											<p className="text-[11px] text-muted-foreground mb-2">
												Por padrão todas ficam abertas. Desmarque as que devem
												iniciar fechadas.
											</p>
											<div className="flex flex-wrap gap-x-4 gap-y-1.5">
												{(
													sidebarEditorPrefs.groupOrder ?? DEFAULT_GROUP_ORDER
												).map((groupId) => {
													const group = SIDEBAR_GROUPS.find(
														(g) => g.id === groupId,
													);
													const isExpanded = (
														sidebarEditorPrefs.expandedGroups ?? []
													).includes(groupId);
													return (
														<label
															key={groupId}
															className="flex items-center gap-1.5 cursor-pointer text-xs"
														>
															<Checkbox
																checked={isExpanded}
																onCheckedChange={() =>
																	toggleExpandedGroup(groupId)
																}
															/>
															<span className="text-foreground">
																{group?.label ?? groupId}
															</span>
														</label>
													);
												})}
											</div>
										</div>
										<div className="max-h-[280px] overflow-y-auto space-y-3 rounded-lg border border-border bg-muted/30 p-2">
											{(
												sidebarEditorPrefs.groupOrder ?? DEFAULT_GROUP_ORDER
											).map((groupId, groupIndex) => {
												const group = SIDEBAR_GROUPS.find(
													(g) => g.id === groupId,
												);
												const items = SIDEBAR_MENU_ITEMS.filter(
													(i) => i.group === groupId,
												);
												const order =
													sidebarEditorPrefs.itemOrder?.[groupId] ??
													items.map((i) => i.component);
												const orderedItems = order
													.map((c) => items.find((i) => i.component === c))
													.filter(Boolean) as typeof items;
												const hidden = new Set(
													sidebarEditorPrefs.hiddenItems ?? [],
												);
												const pinned = new Set(
													sidebarEditorPrefs.pinnedItems ?? [],
												);
												if (orderedItems.length === 0) return null;
												const GroupIcon = group?.icon ?? Settings;
												return (
													<div
														key={groupId}
														className="rounded-md border border-border bg-background p-2"
													>
														<div className="flex items-center justify-between mb-1.5">
															<div className="flex items-center gap-1.5">
																<GroupIcon className="h-3.5 w-3.5 text-muted-foreground" />
																<span className="text-xs font-semibold text-foreground">
																	{group?.label ?? groupId}
																</span>
															</div>
															<div className="flex items-center gap-0.5">
																<Button
																	type="button"
																	variant="ghost"
																	size="icon"
																	className="h-6 w-6"
																	onClick={() => moveGroup(groupIndex, -1)}
																	disabled={groupIndex === 0}
																>
																	<ChevronUp className="h-3.5 w-3.5" />
																</Button>
																<Button
																	type="button"
																	variant="ghost"
																	size="icon"
																	className="h-6 w-6"
																	onClick={() => moveGroup(groupIndex, 1)}
																	disabled={
																		groupIndex ===
																		(
																			sidebarEditorPrefs.groupOrder ??
																			DEFAULT_GROUP_ORDER
																		).length -
																			1
																	}
																>
																	<ChevronDown className="h-3.5 w-3.5" />
																</Button>
															</div>
														</div>
														<ul className="space-y-1">
															{orderedItems.map((item, itemIndex) => {
																const isHidden = hidden.has(item.component);
																const isPinned = pinned.has(item.component);
																return (
																	<li
																		key={item.component}
																		className="flex items-center justify-between gap-2 rounded px-1.5 py-0.5 hover:bg-muted/50"
																	>
																		<label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
																			<Checkbox
																				checked={!isHidden}
																				onCheckedChange={() =>
																					toggleSidebarItemVisible(
																						item.component,
																					)
																				}
																			/>
																			<span
																				className={`text-xs truncate ${isHidden ? 'text-muted-foreground line-through' : ''}`}
																			>
																				{item.title}
																			</span>
																		</label>
																		<div className="flex items-center gap-0.5 shrink-0">
																			<Button
																				type="button"
																				variant={
																					isPinned ? 'secondary' : 'ghost'
																				}
																				size="icon"
																				className="h-5 w-5"
																				title={
																					isPinned
																						? 'Desfixar do acesso rápido'
																						: 'Fixar no acesso rápido'
																				}
																				onClick={() =>
																					toggleSidebarPin(item.component)
																				}
																			>
																				<Pin
																					className={`h-3 w-3 ${isPinned ? 'fill-current' : ''}`}
																				/>
																			</Button>
																			<Button
																				type="button"
																				variant="ghost"
																				size="icon"
																				className="h-5 w-5"
																				onClick={() =>
																					moveItem(groupId, itemIndex, -1)
																				}
																				disabled={itemIndex === 0}
																			>
																				<ChevronUp className="h-3 w-3" />
																			</Button>
																			<Button
																				type="button"
																				variant="ghost"
																				size="icon"
																				className="h-5 w-5"
																				onClick={() =>
																					moveItem(groupId, itemIndex, 1)
																				}
																				disabled={
																					itemIndex === orderedItems.length - 1
																				}
																			>
																				<ChevronDown className="h-3 w-3" />
																			</Button>
																		</div>
																	</li>
																);
															})}
														</ul>
													</div>
												);
											})}
										</div>
									</div>

									<div className="p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
										<p className="text-sm text-blue-800 dark:text-blue-200">
											💡 <strong>Dica:</strong> Algumas configurações podem
											exigir que você faça login novamente.
										</p>
									</div>
								</div>
							</div>
						</TabsContent>
					</Tabs>

					<DialogFooter>
						<Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
							Cancelar
						</Button>
						<Button onClick={handleSaveSettings}>Salvar Configurações</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
