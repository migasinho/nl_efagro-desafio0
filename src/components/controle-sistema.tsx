'use client';

import { format } from 'date-fns';
import {
	AlertCircle,
	Clock,
	LogOut,
	RefreshCcw,
	Shield,
	Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import { useEstoque } from '@/components/estoque-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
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

type UserRow = {
	id: string;
	nome: string;
	email: string;
	cargo: string;
	ativo: boolean;
	dataCriacao?: string;
	janelaAcessoInicio?: string | null;
	janelaAcessoFim?: string | null;
	forcarLogout?: boolean;
	bloqueadoAte?: string | null;
};

export function ControleSistema() {
	const { user } = useAuth();
	const { permissoesUsuario, refreshData } = useEstoque();
	const [loading, setLoading] = useState(false);
	const [users, setUsers] = useState<UserRow[]>([]);
	const [search, setSearch] = useState('');
	const [cargoFilter, setCargoFilter] = useState<string | undefined>(undefined);

	// Permissões do módulo RH
	const canViewRH = permissoesUsuario?.rh?.canView || false;
	const canEditRH = permissoesUsuario?.rh?.canEdit || false;
	const canAdminRH = permissoesUsuario?.rh?.canAdmin || false;

	// Fallback: manter verificação de cargo admin como backup
	const isAdmin =
		(user?.cargo || '').toLowerCase() === 'admin' ||
		!!permissoesUsuario?.configuracoes?.canAdmin;
	const hasAccess = canViewRH || isAdmin;

	const filtered = useMemo(() => {
		return users.filter((u) => {
			const matchText = [u.nome, u.email, u.cargo].some((t) =>
				t.toLowerCase().includes(search.toLowerCase()),
			);
			const matchCargo = cargoFilter ? u.cargo === cargoFilter : true;
			return matchText && matchCargo;
		});
	}, [users, search, cargoFilter]);

	async function fetchUsers() {
		setLoading(true);
		try {
			const res = await fetch('/api/admin/users', {
				cache: 'no-store',
				credentials: 'include',
			});
			if (!res.ok) throw new Error('Erro ao buscar usuários');
			const data = await res.json();
			setUsers(data.users as UserRow[]);
		} finally {
			setLoading(false);
		}
	}

	async function toggleAtivo(id: string, ativo: boolean) {
		if (!canEditRH && !isAdmin) {
			toast.error(
				'Você não tem permissão para editar usuários. Necessário: RH - Editar',
			);
			return;
		}
		setLoading(true);
		try {
			const res = await fetch(`/api/admin/users/${id}/toggle`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify({ ativo }),
			});
			if (!res.ok) throw new Error('Falha ao atualizar');
			toast.success(`Usuário ${ativo ? 'ativado' : 'desativado'} com sucesso`);
			await refreshData();
			await fetchUsers();
		} catch (_error) {
			toast.error('Erro ao atualizar status do usuário');
		} finally {
			setLoading(false);
		}
	}

	async function updateJanela(id: string, inicio?: string, fim?: string) {
		if (!canEditRH && !isAdmin) {
			toast.error(
				'Você não tem permissão para editar janelas de acesso. Necessário: RH - Editar',
			);
			return;
		}
		setLoading(true);
		try {
			const res = await fetch(`/api/admin/users/${id}/acesso`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify({ inicio, fim }),
			});
			if (!res.ok) throw new Error('Falha ao salvar janela');
			toast.success('Janela de acesso atualizada com sucesso');
			await refreshData();
			await fetchUsers();
		} catch (_error) {
			toast.error('Erro ao atualizar janela de acesso');
		} finally {
			setLoading(false);
		}
	}

	async function forcarLogout(id: string) {
		if (!canAdminRH && !isAdmin) {
			toast.error(
				'Você não tem permissão para forçar logout. Necessário: RH - Administrar',
			);
			return;
		}
		setLoading(true);
		try {
			const res = await fetch(`/api/admin/users/${id}/forcar-logout`, {
				method: 'POST',
				credentials: 'include',
			});
			if (!res.ok) throw new Error('Falha ao forçar logout');
			toast.success('Logout forçado com sucesso');
			await refreshData();
			await fetchUsers();
		} catch (_error) {
			toast.error('Erro ao forçar logout');
		} finally {
			setLoading(false);
		}
	}

	async function liberarAcesso(id: string) {
		if (!canAdminRH && !isAdmin) {
			toast.error(
				'Você não tem permissão para liberar acesso. Necessário: RH - Administrar',
			);
			return;
		}
		setLoading(true);
		try {
			const res = await fetch(`/api/admin/users/${id}/liberar-acesso`, {
				method: 'POST',
				credentials: 'include',
			});
			if (!res.ok) throw new Error('Falha ao liberar acesso');
			toast.success('Acesso liberado com sucesso');
			await refreshData();
			await fetchUsers();
		} catch (_error) {
			toast.error('Erro ao liberar acesso');
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		if (!hasAccess) return;
		fetchUsers();
	}, [hasAccess, fetchUsers]);

	if (!hasAccess) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>Acesso restrito</CardTitle>
					<CardDescription>
						Você precisa ter permissão de visualização no módulo RH para acessar
						este componente.
					</CardDescription>
				</CardHeader>
				<CardContent className="text-sm text-muted-foreground flex items-center gap-2">
					<Shield className="h-4 w-4" />
					Permissão insuficiente - Módulo RH: Visualizar
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">
						Controle de Acesso ao Sistema
					</h1>
					<p className="text-muted-foreground">
						Gerencie usuários, acessos e janelas de uso
					</p>
				</div>
				<Button
					variant="outline"
					onClick={() => {
						void refreshData();
						fetchUsers();
					}}
					disabled={loading}
				>
					<RefreshCcw className="mr-2 h-4 w-4" /> Atualizar
				</Button>
			</div>

			<Tabs defaultValue="usuarios" className="space-y-4">
				<TabsList>
					<TabsTrigger value="usuarios">
						<Users className="mr-2 h-4 w-4" /> Usuários
					</TabsTrigger>
				</TabsList>

				<TabsContent value="usuarios" className="space-y-4">
					<Card data-tutorial="rh-usuarios">
						<CardHeader>
							<div className="flex items-center justify-between gap-4">
								<div>
									<CardTitle>Lista de Usuários</CardTitle>
									<CardDescription>
										Habilite/Desabilite e defina janelas de acesso
									</CardDescription>
								</div>
								<div className="flex gap-2">
									<div className="relative">
										<Input
											placeholder="Buscar..."
											value={search}
											onChange={(e) => setSearch(e.target.value)}
										/>
									</div>
									<Select
										value={cargoFilter}
										onValueChange={(v) => setCargoFilter(v)}
									>
										<SelectTrigger className="w-40">
											<SelectValue placeholder="Cargo" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="admin">admin</SelectItem>
											<SelectItem value="gerente">gerente</SelectItem>
											<SelectItem value="funcionario">funcionario</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Nome</TableHead>
										<TableHead>Email</TableHead>
										<TableHead>Cargo</TableHead>
										<TableHead>Ativo</TableHead>
										<TableHead>Janela de Acesso</TableHead>
										<TableHead>Acesso</TableHead>
										<TableHead>Criado em</TableHead>
										<TableHead className="text-center">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filtered.map((u) => (
										<TableRow key={u.id}>
											<TableCell className="font-medium">{u.nome}</TableCell>
											<TableCell>{u.email}</TableCell>
											<TableCell>
												<Badge variant="outline">{u.cargo}</Badge>
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<Switch
														checked={u.ativo}
														onCheckedChange={(c) => toggleAtivo(u.id, !!c)}
														disabled={!canEditRH && !isAdmin}
													/>
													{u.ativo ? (
														<Badge className="bg-green-100 text-green-800">
															Ativo
														</Badge>
													) : (
														<Badge className="bg-red-100 text-red-800">
															Inativo
														</Badge>
													)}
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<div className="space-y-1">
														<Label className="text-xs">Início</Label>
														<Input
															type="time"
															defaultValue={u.janelaAcessoInicio ?? ''}
															onBlur={(e) => {
																if (canEditRH || isAdmin) {
																	updateJanela(
																		u.id,
																		e.target.value || undefined,
																		undefined,
																	);
																}
															}}
															className="w-28"
															disabled={!canEditRH && !isAdmin}
														/>
													</div>
													<div className="space-y-1">
														<Label className="text-xs">Fim</Label>
														<Input
															type="time"
															defaultValue={u.janelaAcessoFim ?? ''}
															onBlur={(e) => {
																if (canEditRH || isAdmin) {
																	updateJanela(
																		u.id,
																		undefined,
																		e.target.value || undefined,
																	);
																}
															}}
															className="w-28"
															disabled={!canEditRH && !isAdmin}
														/>
													</div>
												</div>
											</TableCell>
											<TableCell>
												{u.forcarLogout ? (
													<Badge className="bg-red-100 text-red-800">
														Bloqueado{' '}
														{u.bloqueadoAte
															? `até ${new Date(u.bloqueadoAte).toLocaleString('pt-BR')}`
															: ''}
													</Badge>
												) : (
													<Badge className="bg-green-100 text-green-800">
														Liberado
													</Badge>
												)}
											</TableCell>
											<TableCell className="text-sm text-muted-foreground">
												{u.dataCriacao
													? format(new Date(u.dataCriacao), 'dd/MM/yyyy')
													: '-'}
											</TableCell>
											<TableCell className="text-center">
												<div className="flex justify-center gap-2">
													{canAdminRH || isAdmin ? (
														<>
															<Button
																variant="outline"
																size="sm"
																onClick={() => forcarLogout(u.id)}
																disabled={loading}
															>
																<LogOut className="h-4 w-4 mr-1" /> Forçar
																Logout
															</Button>
															<Button
																variant="outline"
																size="sm"
																onClick={() => liberarAcesso(u.id)}
																disabled={loading}
															>
																<Clock className="h-4 w-4 mr-1" /> Liberar
																Acesso
															</Button>
														</>
													) : (
														<span className="text-xs text-muted-foreground">
															Sem permissão administrativa
														</span>
													)}
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							{filtered.length === 0 && (
								<div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
									<AlertCircle className="h-4 w-4" /> Nenhum usuário encontrado
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}

export default ControleSistema;
