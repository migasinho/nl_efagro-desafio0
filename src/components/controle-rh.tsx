'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	Activity,
	AlertCircle,
	Calendar,
	CheckCircle,
	Download,
	Edit,
	Eye,
	Filter,
	Search,
	Shield,
	Trash2,
	UserCog,
	UserPlus,
	Users,
	XCircle,
} from 'lucide-react';
import { useState } from 'react';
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Funcionario {
	id: string;
	nome: string;
	email: string;
	cargo: string;
	departamento: string;
	status: 'ativo' | 'inativo' | 'ferias';
	dataAdmissao: string;
	ultimoAcesso: string;
	permissoes: string[];
}

interface AtividadeSistema {
	id: string;
	funcionarioId: string;
	funcionarioNome: string;
	acao: string;
	modulo: string;
	descricao: string;
	data: string;
	status: 'sucesso' | 'erro' | 'aviso';
	ip: string;
}

export function ControleRH() {
	const [funcionarios, _setFuncionarios] = useState<Funcionario[]>([
		{
			id: '1',
			nome: 'João Silva',
			email: 'joao@metalaser.com',
			cargo: 'Gerente',
			departamento: 'Vendas',
			status: 'ativo',
			dataAdmissao: '2023-01-15',
			ultimoAcesso: '2025-01-11T14:30:00',
			permissoes: ['vendas', 'estoque', 'dashboard', 'relatorios'],
		},
		{
			id: '2',
			nome: 'Maria Santos',
			email: 'maria@metalaser.com',
			cargo: 'Analista',
			departamento: 'Financeiro',
			status: 'ativo',
			dataAdmissao: '2023-05-20',
			ultimoAcesso: '2025-01-11T10:15:00',
			permissoes: ['financeiro', 'custos', 'relatorios'],
		},
		{
			id: '3',
			nome: 'Pedro Oliveira',
			email: 'pedro@metalaser.com',
			cargo: 'Assistente',
			departamento: 'Estoque',
			status: 'ativo',
			dataAdmissao: '2024-02-10',
			ultimoAcesso: '2025-01-11T13:45:00',
			permissoes: ['estoque'],
		},
		{
			id: '4',
			nome: 'Ana Costa',
			email: 'ana@metalaser.com',
			cargo: 'Vendedora',
			departamento: 'Vendas',
			status: 'ferias',
			dataAdmissao: '2023-08-12',
			ultimoAcesso: '2025-01-05T16:20:00',
			permissoes: ['vendas'],
		},
		{
			id: '5',
			nome: 'Carlos Mendes',
			email: 'carlos@metalaser.com',
			cargo: 'Supervisor',
			departamento: 'Produção',
			status: 'inativo',
			dataAdmissao: '2022-11-01',
			ultimoAcesso: '2024-12-20T09:00:00',
			permissoes: ['estoque', 'producao'],
		},
	]);

	const [atividades, _setAtividades] = useState<AtividadeSistema[]>([
		{
			id: '1',
			funcionarioId: '1',
			funcionarioNome: 'João Silva',
			acao: 'Criou pedido',
			modulo: 'Vendas',
			descricao: 'Pedido #1234 - Cliente: Empresa XYZ',
			data: '2025-01-11T14:30:00',
			status: 'sucesso',
			ip: '192.168.1.100',
		},
		{
			id: '2',
			funcionarioId: '2',
			funcionarioNome: 'Maria Santos',
			acao: 'Atualizou transação',
			modulo: 'Financeiro',
			descricao: 'Transação #5678 - Valor alterado',
			data: '2025-01-11T10:15:00',
			status: 'sucesso',
			ip: '192.168.1.101',
		},
		{
			id: '3',
			funcionarioId: '3',
			funcionarioNome: 'Pedro Oliveira',
			acao: 'Adicionou produto',
			modulo: 'Estoque',
			descricao: 'Produto: Garrafa Térmica 800ml',
			data: '2025-01-11T13:45:00',
			status: 'sucesso',
			ip: '192.168.1.102',
		},
		{
			id: '4',
			funcionarioId: '1',
			funcionarioNome: 'João Silva',
			acao: 'Tentou excluir',
			modulo: 'Vendas',
			descricao: 'Tentativa de exclusão sem permissão',
			data: '2025-01-11T14:00:00',
			status: 'erro',
			ip: '192.168.1.100',
		},
		{
			id: '5',
			funcionarioId: '2',
			funcionarioNome: 'Maria Santos',
			acao: 'Exportou relatório',
			modulo: 'Relatórios',
			descricao: 'Relatório financeiro - Janeiro/2025',
			data: '2025-01-11T09:30:00',
			status: 'sucesso',
			ip: '192.168.1.101',
		},
	]);

	const [isAddFuncionarioOpen, setIsAddFuncionarioOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');

	// Cálculos
	const totalFuncionarios = funcionarios.length;
	const funcionariosAtivos = funcionarios.filter(
		(f) => f.status === 'ativo',
	).length;
	const _funcionariosInativos = funcionarios.filter(
		(f) => f.status === 'inativo',
	).length;
	const funcionariosFerias = funcionarios.filter(
		(f) => f.status === 'ferias',
	).length;

	const getStatusBadge = (status: string) => {
		const badges = {
			ativo: { label: 'Ativo', className: 'bg-green-100 text-green-800' },
			inativo: { label: 'Inativo', className: 'bg-red-100 text-red-800' },
			ferias: { label: 'Férias', className: 'bg-blue-100 text-blue-800' },
		};
		return badges[status as keyof typeof badges] || badges.ativo;
	};

	const getAtividadeStatus = (status: string) => {
		const icons = {
			sucesso: <CheckCircle className="h-4 w-4 text-green-600" />,
			erro: <XCircle className="h-4 w-4 text-red-600" />,
			aviso: <AlertCircle className="h-4 w-4 text-yellow-600" />,
		};
		return icons[status as keyof typeof icons] || icons.sucesso;
	};

	const filteredFuncionarios = funcionarios.filter(
		(f) =>
			f.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
			f.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
			f.cargo.toLowerCase().includes(searchTerm.toLowerCase()),
	);

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Controle de RH</h1>
					<p className="text-muted-foreground">
						Gerenciamento de funcionários e auditoria de sistema
					</p>
				</div>
				<div className="flex gap-2">
					<Button variant="outline">
						<Download className="mr-2 h-4 w-4" />
						Exportar Relatório
					</Button>
					<Dialog
						open={isAddFuncionarioOpen}
						onOpenChange={setIsAddFuncionarioOpen}
					>
						<DialogTrigger asChild>
							<Button>
								<UserPlus className="mr-2 h-4 w-4" />
								Novo Funcionário
							</Button>
						</DialogTrigger>
						<DialogContent className="max-w-2xl">
							<DialogHeader>
								<DialogTitle>Adicionar Funcionário</DialogTitle>
								<DialogDescription>
									Cadastre um novo funcionário no sistema
								</DialogDescription>
							</DialogHeader>
							<div className="grid gap-4 py-4">
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Nome Completo</Label>
										<Input placeholder="Digite o nome" />
									</div>
									<div className="space-y-2">
										<Label>E-mail</Label>
										<Input type="email" placeholder="email@metalaser.com" />
									</div>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Cargo</Label>
										<Select>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="gerente">Gerente</SelectItem>
												<SelectItem value="supervisor">Supervisor</SelectItem>
												<SelectItem value="analista">Analista</SelectItem>
												<SelectItem value="assistente">Assistente</SelectItem>
												<SelectItem value="vendedor">Vendedor</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-2">
										<Label>Departamento</Label>
										<Select>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="vendas">Vendas</SelectItem>
												<SelectItem value="financeiro">Financeiro</SelectItem>
												<SelectItem value="estoque">Estoque</SelectItem>
												<SelectItem value="producao">Produção</SelectItem>
												<SelectItem value="rh">RH</SelectItem>
												<SelectItem value="ti">TI</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
								<div className="space-y-2">
									<Label>Data de Admissão</Label>
									<Input type="date" />
								</div>
								<div className="space-y-2">
									<Label>Permissões de Acesso</Label>
									<div className="grid grid-cols-2 gap-2 p-4 border rounded-lg">
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-dashboard"
												className="rounded"
											/>
											<label htmlFor="perm-dashboard" className="text-sm">
												Dashboard
											</label>
										</div>
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-estoque"
												className="rounded"
											/>
											<label htmlFor="perm-estoque" className="text-sm">
												Estoque
											</label>
										</div>
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-vendas"
												className="rounded"
											/>
											<label htmlFor="perm-vendas" className="text-sm">
												Vendas
											</label>
										</div>
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-financeiro"
												className="rounded"
											/>
											<label htmlFor="perm-financeiro" className="text-sm">
												Financeiro
											</label>
										</div>
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-relatorios"
												className="rounded"
											/>
											<label htmlFor="perm-relatorios" className="text-sm">
												Relatórios
											</label>
										</div>
										<div className="flex items-center space-x-2">
											<input
												type="checkbox"
												id="perm-custos"
												className="rounded"
											/>
											<label htmlFor="perm-custos" className="text-sm">
												Custos
											</label>
										</div>
									</div>
								</div>
							</div>
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => setIsAddFuncionarioOpen(false)}
								>
									Cancelar
								</Button>
								<Button onClick={() => setIsAddFuncionarioOpen(false)}>
									Adicionar Funcionário
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</div>
			</div>

			{/* Cards de Resumo */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">
							Total de Funcionários
						</CardTitle>
						<Users className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{totalFuncionarios}</div>
						<p className="text-xs text-muted-foreground">
							Cadastrados no sistema
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">
							Funcionários Ativos
						</CardTitle>
						<CheckCircle className="h-4 w-4 text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{funcionariosAtivos}
						</div>
						<p className="text-xs text-muted-foreground">
							{((funcionariosAtivos / totalFuncionarios) * 100).toFixed(0)}% do
							total
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">Em Férias</CardTitle>
						<Calendar className="h-4 w-4 text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">
							{funcionariosFerias}
						</div>
						<p className="text-xs text-muted-foreground">
							Ausentes temporariamente
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">
							Atividades Hoje
						</CardTitle>
						<Activity className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{atividades.length}</div>
						<p className="text-xs text-muted-foreground">Ações registradas</p>
					</CardContent>
				</Card>
			</div>

			{/* Tabs Principal */}
			<Tabs defaultValue="funcionarios" className="space-y-4">
				<TabsList>
					<TabsTrigger value="funcionarios">
						<Users className="mr-2 h-4 w-4" />
						Funcionários
					</TabsTrigger>
					<TabsTrigger value="atividades">
						<Activity className="mr-2 h-4 w-4" />
						Atividades do Sistema
					</TabsTrigger>
					<TabsTrigger value="permissoes">
						<Shield className="mr-2 h-4 w-4" />
						Permissões
					</TabsTrigger>
				</TabsList>

				{/* Tab Funcionários */}
				<TabsContent value="funcionarios" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Lista de Funcionários</CardTitle>
									<CardDescription>
										Gerenciamento completo da equipe
									</CardDescription>
								</div>
								<div className="flex gap-2">
									<div className="relative">
										<Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
										<Input
											placeholder="Buscar funcionário..."
											className="pl-8 w-64"
											value={searchTerm}
											onChange={(e) => setSearchTerm(e.target.value)}
										/>
									</div>
									<Button variant="outline" size="sm">
										<Filter className="mr-2 h-4 w-4" />
										Filtros
									</Button>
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
										<TableHead>Departamento</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Admissão</TableHead>
										<TableHead>Último Acesso</TableHead>
										<TableHead className="text-center">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredFuncionarios.map((funcionario) => (
										<TableRow key={funcionario.id}>
											<TableCell className="font-medium">
												{funcionario.nome}
											</TableCell>
											<TableCell>{funcionario.email}</TableCell>
											<TableCell>
												<Badge variant="outline">{funcionario.cargo}</Badge>
											</TableCell>
											<TableCell>{funcionario.departamento}</TableCell>
											<TableCell>
												<Badge
													className={
														getStatusBadge(funcionario.status).className
													}
												>
													{getStatusBadge(funcionario.status).label}
												</Badge>
											</TableCell>
											<TableCell>
												{format(
													new Date(funcionario.dataAdmissao),
													'dd/MM/yyyy',
													{ locale: ptBR },
												)}
											</TableCell>
											<TableCell className="text-sm">
												{format(
													new Date(funcionario.ultimoAcesso),
													'dd/MM/yyyy HH:mm',
													{ locale: ptBR },
												)}
											</TableCell>
											<TableCell className="text-center">
												<div className="flex justify-center gap-2">
													<Button variant="ghost" size="sm" title="Visualizar">
														<Eye className="h-4 w-4" />
													</Button>
													<Button variant="ghost" size="sm" title="Editar">
														<Edit className="h-4 w-4" />
													</Button>
													<Button variant="ghost" size="sm" title="Permissões">
														<Shield className="h-4 w-4 text-blue-600" />
													</Button>
													<Button variant="ghost" size="sm" title="Excluir">
														<Trash2 className="h-4 w-4 text-red-600" />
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

				{/* Tab Atividades */}
				<TabsContent value="atividades" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Auditoria de Atividades</CardTitle>
									<CardDescription>
										Registro completo de ações no sistema
									</CardDescription>
								</div>
								<div className="flex gap-2">
									<Select defaultValue="hoje">
										<SelectTrigger className="w-40">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="hoje">Hoje</SelectItem>
											<SelectItem value="semana">Esta semana</SelectItem>
											<SelectItem value="mes">Este mês</SelectItem>
											<SelectItem value="todos">Todos</SelectItem>
										</SelectContent>
									</Select>
									<Button variant="outline" size="sm">
										<Filter className="mr-2 h-4 w-4" />
										Filtrar por Funcionário
									</Button>
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Data/Hora</TableHead>
										<TableHead>Funcionário</TableHead>
										<TableHead>Módulo</TableHead>
										<TableHead>Ação</TableHead>
										<TableHead>Descrição</TableHead>
										<TableHead>IP</TableHead>
										<TableHead className="text-center">Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{atividades.map((atividade) => (
										<TableRow key={atividade.id}>
											<TableCell className="font-medium">
												{format(
													new Date(atividade.data),
													'dd/MM/yyyy HH:mm:ss',
													{ locale: ptBR },
												)}
											</TableCell>
											<TableCell>{atividade.funcionarioNome}</TableCell>
											<TableCell>
												<Badge variant="outline">{atividade.modulo}</Badge>
											</TableCell>
											<TableCell className="font-medium">
												{atividade.acao}
											</TableCell>
											<TableCell className="max-w-xs truncate">
												{atividade.descricao}
											</TableCell>
											<TableCell className="text-sm text-muted-foreground">
												{atividade.ip}
											</TableCell>
											<TableCell className="text-center">
												{getAtividadeStatus(atividade.status)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Permissões */}
				<TabsContent value="permissoes" className="space-y-4">
					<div className="grid gap-4 md:grid-cols-2">
						{funcionarios
							.filter((f) => f.status === 'ativo')
							.map((funcionario) => (
								<Card key={funcionario.id}>
									<CardHeader>
										<div className="flex items-center justify-between">
											<div>
												<CardTitle className="text-lg">
													{funcionario.nome}
												</CardTitle>
												<CardDescription>
													{funcionario.cargo} - {funcionario.departamento}
												</CardDescription>
											</div>
											<Button variant="outline" size="sm">
												<UserCog className="mr-2 h-3 w-3" />
												Editar
											</Button>
										</div>
									</CardHeader>
									<CardContent>
										<div className="space-y-2">
											<p className="text-sm font-medium">
												Permissões de Acesso:
											</p>
											<div className="flex flex-wrap gap-2">
												{funcionario.permissoes.map((perm) => (
													<Badge key={perm} variant="secondary">
														<Shield className="mr-1 h-3 w-3" />
														{perm}
													</Badge>
												))}
											</div>
											<div className="pt-2 text-xs text-muted-foreground">
												<p>
													Último acesso:{' '}
													{format(
														new Date(funcionario.ultimoAcesso),
														"dd/MM/yyyy 'às' HH:mm",
														{ locale: ptBR },
													)}
												</p>
											</div>
										</div>
									</CardContent>
								</Card>
							))}
					</div>
				</TabsContent>
			</Tabs>
		</div>
	);
}
