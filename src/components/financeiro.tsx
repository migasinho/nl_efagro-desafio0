'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	ArrowDownCircle,
	ArrowUpCircle,
	Building2,
	Calendar,
	Check,
	CreditCard,
	Download,
	Edit,
	FileText,
	Filter,
	Plus,
	Receipt,
	Shield,
	Trash2,
	TrendingDown,
	TrendingUp,
	Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth-context';
import type { PagamentoAgendado } from '@/components/estoque-context';
import { useEstoque } from '@/components/estoque-context';
import { SmartEmptyState } from '@/components/smart-empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Textarea } from '@/components/ui/textarea';

interface Transacao {
	id: string;
	tipo: number; // 1 = entrada, 2 = saida
	categoria: number;
	descricao: string | null;
	valor: number | string;
	criado: string;
	status: number; // 1 = pago, 2 = pendente, 3 = atrasado
	metodo: number;
	bancoId: string | null;
	banco?: {
		id: string;
		nome: string;
		agencia: string;
		conta: string;
		tipo: string;
	} | null;
}

interface ContaBancaria {
	id: string;
	nome: string;
	agencia: string;
	conta: string;
	saldo: number; // Saldo calculado dinamicamente
	saldoInicial: number | string;
	tipo: 'corrente' | 'poupanca';
	ativo: boolean;
}

// Payload retornado por GET /api/financeiro/relatorio
interface RelatorioPedido {
	id: string;
	data: string | null;
	valor: number;
	statusPagamento: number | null;
	cliente: string;
}

interface RelatorioPagamentoFornecedor {
	id: string;
	fornecedor: string;
	descricao: string | null;
	valor: number | string;
	dataPagamento: string;
	metodo: string;
}

interface RelatorioPagamentoAgendado {
	id: string;
	favorecido: string;
	descricao: string;
	valor: number | string;
	dataVencimento: string;
	metodo: string;
}

interface RelatorioFinanceiro {
	periodo: { inicio: string; fim: string };
	resumo: {
		totalEntradas: number;
		totalSaidas: number;
		saldoTotal: number;
		totalAgendado: number;
	};
	entradas: {
		total: number;
		quantidade: number;
		pedidos: RelatorioPedido[];
	};
	saidas: {
		total: number;
		quantidade: number;
		pagamentosFornecedores: RelatorioPagamentoFornecedor[];
	};
	agendados: {
		total: number;
		quantidade: number;
		itens: RelatorioPagamentoAgendado[];
	};
	custosPorCategoria: Record<string, { total: number; itens: unknown[] }>;
	pagamentosPorMetodo: Record<string, number>;
}

export function Financeiro() {
	const {
		permissoesUsuario,
		transacoes: transacoesContext,
		contasBancarias: contasContext,
		pagamentosAgendados: pagamentosAgendadosContext,
		pagamentosFornecedores: pagamentosFornecedoresContext,
		adicionarTransacao,
		atualizarTransacao,
		removerTransacao,
		adicionarContaBancaria,
		atualizarContaBancaria,
		removerContaBancaria,
		adicionarPagamentoAgendado,
		atualizarPagamentoAgendado,
		removerPagamentoAgendado,
		adicionarPagamentoFornecedor,
	} = useEstoque();
	const { user } = useAuth();

	// Permissões do módulo Financeiro
	const canViewFinanceiro = permissoesUsuario?.financeiro?.canView || false;
	const canEditFinanceiro = permissoesUsuario?.financeiro?.canEdit || false;
	const canAdminFinanceiro = permissoesUsuario?.financeiro?.canAdmin || false;
	const canPriceFinanceiro = permissoesUsuario?.financeiro?.canPrice || false;

	// Fallback: manter verificação de cargo admin como backup
	const isAdmin =
		(user?.cargo || '').toLowerCase() === 'admin' ||
		!!permissoesUsuario?.configuracoes?.canAdmin;
	const hasAccess = canViewFinanceiro || isAdmin;

	// Usar dados do context ao invés de estados locais
	const transacoes = transacoesContext as Transacao[];
	const contas = contasContext;
	const agenda = pagamentosAgendadosContext;
	const pagamentosFornecedores = pagamentosFornecedoresContext;

	const [carregandoTransacoes, _setCarregandoTransacoes] = useState(false);
	const [_carregandoBancos, _setCarregandoBancos] = useState(false);

	const [isAddTransacaoOpen, setIsAddTransacaoOpen] = useState(false);
	const [isAddContaOpen, setIsAddContaOpen] = useState(false);
	const [isAgendaOpen, setIsAgendaOpen] = useState(false);
	const [isPagarOpen, setIsPagarOpen] = useState(false);
	const [isRelatorioOpen, setIsRelatorioOpen] = useState(false);

	// Estado para opções do relatório
	const [opcoesRelatorio, setOpcoesRelatorio] = useState({
		incluirResumo: true,
		incluirEntradas: true,
		incluirSaidas: true,
		incluirAgendados: true,
		incluirCustosPorCategoria: true,
		incluirPagamentosPorMetodo: true,
		incluirDetalhesPedidos: false,
		incluirDetalhesPagamentos: false,
	});

	// Estado para informações da empresa
	const [infoEmpresa, setInfoEmpresa] = useState({
		nome: `${process.env.NEXT_PUBLIC_COMPANY_SYSTEM}`,
		cnpj: '',
		endereco: '',
		telefone: '',
		email: '',
		observacoes: '',
	});
	const [novoAgendamento, setNovoAgendamento] = useState({
		descricao: '',
		favorecido: '',
		valor: '',
		dataVencimento: '',
		metodo: '',
		bancoId: '',
	});

	const [carregandoFornecedores, _setCarregandoFornecedores] = useState(false);

	// Estado para edição de agenda
	const [editandoAgenda, setEditandoAgenda] =
		useState<PagamentoAgendado | null>(null);

	// Estado local para Pagar Fornecedor
	const [pagamentoFornecedor, setPagamentoFornecedor] = useState({
		fornecedor: '',
		descricao: '',
		valor: '',
		dataPagamento: '',
		metodo: 'PIX',
		bancoId: '',
	});

	// Estado para nova transação
	const [novaTransacao, setNovaTransacao] = useState({
		tipo: '',
		categoria: '',
		descricao: '',
		valor: '',
		data: '',
		metodo: '',
		status: '',
		bancoId: '',
	});

	// Estado para edição de transação
	const [editandoTransacao, setEditandoTransacao] = useState<Transacao | null>(
		null,
	);
	const [isEditTransacaoOpen, setIsEditTransacaoOpen] = useState(false);

	// Estado para nova conta bancária
	const [novaConta, setNovaConta] = useState({
		nome: '',
		agencia: '',
		conta: '',
		tipo: 'corrente' as 'corrente' | 'poupanca',
		saldoInicial: '',
	});

	// Estado para edição de conta bancária
	const [editandoConta, setEditandoConta] = useState<ContaBancaria | null>(
		null,
	);
	const [isEditContaOpen, setIsEditContaOpen] = useState(false);

	// Dados já vêm do context, não precisa de useEffect para carregar
	// Os dados são carregados no servidor e passados via props iniciais

	// Cálculos baseados em dados reais
	const totalEntradas = transacoes
		.filter((t) => t.tipo === 1) // 1 = entrada
		.reduce((acc, t) => acc + Number(t.valor), 0);
	const totalSaidas = transacoes
		.filter((t) => t.tipo === 2) // 2 = saida
		.reduce((acc, t) => acc + Number(t.valor), 0);

	// Total de saídas inclui também pagamentos a fornecedores
	const totalSaidasFornecedor = pagamentosFornecedores.reduce(
		(acc, p) => acc + Number(p.valor || 0),
		0,
	);

	// Total de pagamentos agendados pagos
	const totalSaidasAgendados = agenda
		.filter((a) => a.status === 'pago')
		.reduce((acc, a) => acc + Number(a.valor || 0), 0);

	const totalSaidasCompleto =
		totalSaidas + totalSaidasFornecedor + totalSaidasAgendados;
	const saldoTotal = totalEntradas - totalSaidasCompleto;
	const totalContas = contas.reduce((acc, c) => acc + Number(c.saldo || 0), 0);
	const transacoesPendentes = transacoes.filter((t) => t.status === 2).length; // 2 = pendente

	// Verificar acesso ao componente
	if (!hasAccess) {
		return (
			<div className="space-y-6">
				<Card>
					<CardHeader>
						<CardTitle>Acesso restrito</CardTitle>
						<CardDescription>
							Você precisa ter permissão de visualização no módulo Financeiro
							para acessar este componente.
						</CardDescription>
					</CardHeader>
					<CardContent className="text-sm text-muted-foreground flex items-center gap-2">
						<Shield className="h-4 w-4" />
						Permissão insuficiente - Módulo Financeiro: Visualizar
					</CardContent>
				</Card>
			</div>
		);
	}

	const getStatusBadge = (status: number | string) => {
		const statusNum =
			typeof status === 'string' ? parseInt(status, 10) : status;
		const badges = {
			1: {
				label: 'Pago',
				variant: 'default' as const,
				className: 'bg-green-100 text-green-800',
			},
			2: {
				label: 'Pendente',
				variant: 'secondary' as const,
				className: 'bg-yellow-100 text-yellow-800',
			},
			3: {
				label: 'Atrasado',
				variant: 'destructive' as const,
				className: 'bg-red-100 text-red-800',
			},
		};
		return badges[statusNum as keyof typeof badges] || badges[2];
	};

	// Funções auxiliares para mapear valores
	const _getTipoLabel = (tipo: number) => (tipo === 1 ? 'Entrada' : 'Saída');
	const getMetodoLabel = (metodo: number) => {
		const metodos: Record<number, string> = {
			1: 'PIX',
			2: 'Boleto',
			3: 'Cartão',
			4: 'Transferência',
			5: 'Dinheiro',
		};
		return metodos[metodo] || 'Não informado';
	};
	const getCategoriaLabel = (categoria: number) => {
		const categorias: Record<number, string> = {
			1: 'Vendas',
			2: 'Fornecedores',
			3: 'Funcionários',
			4: 'Operacional',
			5: 'Investimentos',
		};
		return categorias[categoria] || 'Outros';
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">
						Controle Financeiro
					</h1>
					<p className="text-muted-foreground">
						Gestão completa das finanças da empresa
					</p>
				</div>
				<div className="flex gap-2">
					<Button data-tutorial="financeiro-exportar" variant="outline">
						<Download className="mr-2 h-4 w-4" />
						Exportar
					</Button>
					<Dialog
						open={isAddTransacaoOpen}
						onOpenChange={setIsAddTransacaoOpen}
					>
						<DialogTrigger asChild>
							<Button
								data-tutorial="financeiro-nova-transacao"
								disabled={!canEditFinanceiro && !isAdmin}
							>
								<Plus className="mr-2 h-4 w-4" />
								Nova Transação
							</Button>
						</DialogTrigger>
						<DialogContent className="max-w-2xl">
							<DialogHeader>
								<DialogTitle>Nova Transação</DialogTitle>
								<DialogDescription>
									Registre uma nova entrada ou saída financeira
								</DialogDescription>
							</DialogHeader>
							<div className="grid gap-4 py-4">
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Tipo</Label>
										<Select
											value={novaTransacao.tipo}
											onValueChange={(v) =>
												setNovaTransacao({ ...novaTransacao, tipo: v })
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="1">Entrada</SelectItem>
												<SelectItem value="2">Saída</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-2">
										<Label>Categoria</Label>
										<Select
											value={novaTransacao.categoria}
											onValueChange={(v) =>
												setNovaTransacao({ ...novaTransacao, categoria: v })
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="1">Vendas</SelectItem>
												<SelectItem value="2">Fornecedores</SelectItem>
												<SelectItem value="3">Funcionários</SelectItem>
												<SelectItem value="4">Operacional</SelectItem>
												<SelectItem value="5">Investimentos</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
								<div className="space-y-2">
									<Label>Descrição</Label>
									<Input
										placeholder="Descreva a transação"
										value={novaTransacao.descricao}
										onChange={(e) =>
											setNovaTransacao({
												...novaTransacao,
												descricao: e.target.value,
											})
										}
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Valor (R$)</Label>
										<Input
											type="number"
											placeholder="0,00"
											step="0.01"
											value={novaTransacao.valor}
											onChange={(e) =>
												setNovaTransacao({
													...novaTransacao,
													valor: e.target.value,
												})
											}
										/>
									</div>
									<div className="space-y-2">
										<Label>Data</Label>
										<Input
											type="date"
											value={novaTransacao.data}
											onChange={(e) =>
												setNovaTransacao({
													...novaTransacao,
													data: e.target.value,
												})
											}
										/>
									</div>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label>Método de Pagamento</Label>
										<Select
											value={novaTransacao.metodo}
											onValueChange={(v) =>
												setNovaTransacao({ ...novaTransacao, metodo: v })
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="1">PIX</SelectItem>
												<SelectItem value="2">Boleto</SelectItem>
												<SelectItem value="3">Cartão</SelectItem>
												<SelectItem value="4">Transferência</SelectItem>
												<SelectItem value="5">Dinheiro</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-2">
										<Label>Status</Label>
										<Select
											value={novaTransacao.status}
											onValueChange={(v) =>
												setNovaTransacao({ ...novaTransacao, status: v })
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="1">Pago</SelectItem>
												<SelectItem value="2">Pendente</SelectItem>
												<SelectItem value="3">Atrasado</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
								<div className="space-y-2">
									<Label>Banco (opcional)</Label>
									<Select
										value={novaTransacao.bancoId || undefined}
										onValueChange={(v) => {
											if (v === 'none') {
												setNovaTransacao({ ...novaTransacao, bancoId: '' });
											} else {
												setNovaTransacao({ ...novaTransacao, bancoId: v });
											}
										}}
									>
										<SelectTrigger>
											<SelectValue placeholder="Selecione um banco (opcional)" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="none">Nenhum</SelectItem>
											{contas
												.filter((c) => c.ativo)
												.map((conta) => (
													<SelectItem key={conta.id} value={conta.id}>
														{conta.nome} - Ag: {conta.agencia} | Cc:{' '}
														{conta.conta}
													</SelectItem>
												))}
										</SelectContent>
									</Select>
								</div>
							</div>
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => {
										setIsAddTransacaoOpen(false);
										setNovaTransacao({
											tipo: '',
											categoria: '',
											descricao: '',
											valor: '',
											data: '',
											metodo: '',
											status: '',
											bancoId: '',
										});
									}}
								>
									Cancelar
								</Button>
								<Button
									onClick={async () => {
										if (!canEditFinanceiro && !isAdmin) {
											toast.error(
												'Você não tem permissão para criar transações. Necessário: Financeiro - Editar',
											);
											return;
										}
										if (
											!novaTransacao.tipo ||
											!novaTransacao.categoria ||
											!novaTransacao.valor ||
											!novaTransacao.metodo ||
											!novaTransacao.status
										) {
											toast.error('Preencha todos os campos obrigatórios');
											return;
										}
										try {
											await adicionarTransacao({
												tipo: Number(novaTransacao.tipo),
												categoria: Number(novaTransacao.categoria),
												descricao: novaTransacao.descricao || null,
												valor: Number(novaTransacao.valor),
												metodo: Number(novaTransacao.metodo),
												status: Number(novaTransacao.status),
												bancoId:
													novaTransacao.bancoId &&
													novaTransacao.bancoId !== 'none'
														? novaTransacao.bancoId
														: null,
											});
											setIsAddTransacaoOpen(false);
											setNovaTransacao({
												tipo: '',
												categoria: '',
												descricao: '',
												valor: '',
												data: '',
												metodo: '',
												status: '',
												bancoId: '',
											});
										} catch (e) {
											console.error(e);
										}
									}}
								>
									Salvar Transação
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>

					{/* Dialog de Edição de Transação */}
					<Dialog
						open={isEditTransacaoOpen}
						onOpenChange={setIsEditTransacaoOpen}
					>
						<DialogContent className="max-w-2xl">
							<DialogHeader>
								<DialogTitle>Editar Transação</DialogTitle>
								<DialogDescription>
									Atualize os dados da transação
								</DialogDescription>
							</DialogHeader>
							{editandoTransacao && (
								<div className="grid gap-4 py-4">
									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label>Tipo</Label>
											<Select
												value={String(editandoTransacao.tipo)}
												onValueChange={(v) =>
													setEditandoTransacao({
														...editandoTransacao,
														tipo: Number(v),
													})
												}
											>
												<SelectTrigger>
													<SelectValue placeholder="Selecione" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="1">Entrada</SelectItem>
													<SelectItem value="2">Saída</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label>Categoria</Label>
											<Select
												value={String(editandoTransacao.categoria)}
												onValueChange={(v) =>
													setEditandoTransacao({
														...editandoTransacao,
														categoria: Number(v),
													})
												}
											>
												<SelectTrigger>
													<SelectValue placeholder="Selecione" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="1">Vendas</SelectItem>
													<SelectItem value="2">Fornecedores</SelectItem>
													<SelectItem value="3">Funcionários</SelectItem>
													<SelectItem value="4">Operacional</SelectItem>
													<SelectItem value="5">Investimentos</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
									<div className="space-y-2">
										<Label>Descrição</Label>
										<Input
											placeholder="Descreva a transação"
											value={editandoTransacao.descricao || ''}
											onChange={(e) =>
												setEditandoTransacao({
													...editandoTransacao,
													descricao: e.target.value,
												})
											}
										/>
									</div>
									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label>Valor (R$)</Label>
											<Input
												type="number"
												placeholder="0,00"
												step="0.01"
												value={Number(editandoTransacao.valor)}
												onChange={(e) =>
													setEditandoTransacao({
														...editandoTransacao,
														valor: e.target.value,
													})
												}
											/>
										</div>
										<div className="space-y-2">
											<Label>Status</Label>
											<Select
												value={String(editandoTransacao.status)}
												onValueChange={(v) =>
													setEditandoTransacao({
														...editandoTransacao,
														status: Number(v),
													})
												}
											>
												<SelectTrigger>
													<SelectValue placeholder="Selecione" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="1">Pago</SelectItem>
													<SelectItem value="2">Pendente</SelectItem>
													<SelectItem value="3">Atrasado</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label>Método de Pagamento</Label>
											<Select
												value={String(editandoTransacao.metodo)}
												onValueChange={(v) =>
													setEditandoTransacao({
														...editandoTransacao,
														metodo: Number(v),
													})
												}
											>
												<SelectTrigger>
													<SelectValue placeholder="Selecione" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="1">PIX</SelectItem>
													<SelectItem value="2">Boleto</SelectItem>
													<SelectItem value="3">Cartão</SelectItem>
													<SelectItem value="4">Transferência</SelectItem>
													<SelectItem value="5">Dinheiro</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label>Banco (opcional)</Label>
											<Select
												value={editandoTransacao.bancoId || undefined}
												onValueChange={(v) => {
													if (v === 'none') {
														setEditandoTransacao({
															...editandoTransacao,
															bancoId: null,
														});
													} else {
														setEditandoTransacao({
															...editandoTransacao,
															bancoId: v,
														});
													}
												}}
											>
												<SelectTrigger>
													<SelectValue placeholder="Selecione um banco (opcional)" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="none">Nenhum</SelectItem>
													{contas
														.filter((c) => c.ativo)
														.map((conta) => (
															<SelectItem key={conta.id} value={conta.id}>
																{conta.nome} - Ag: {conta.agencia} | Cc:{' '}
																{conta.conta}
															</SelectItem>
														))}
												</SelectContent>
											</Select>
										</div>
									</div>
								</div>
							)}
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => {
										setIsEditTransacaoOpen(false);
										setEditandoTransacao(null);
									}}
								>
									Cancelar
								</Button>
								<Button
									onClick={async () => {
										if (!canEditFinanceiro && !isAdmin) {
											toast.error(
												'Você não tem permissão para editar transações. Necessário: Financeiro - Editar',
											);
											return;
										}
										if (!editandoTransacao) return;

										try {
											await atualizarTransacao(editandoTransacao.id, {
												tipo: editandoTransacao.tipo,
												categoria: editandoTransacao.categoria,
												descricao: editandoTransacao.descricao || null,
												valor: Number(editandoTransacao.valor),
												metodo: editandoTransacao.metodo,
												status: editandoTransacao.status,
												bancoId:
													editandoTransacao.bancoId &&
													editandoTransacao.bancoId !== 'none'
														? editandoTransacao.bancoId
														: null,
											});
											setIsEditTransacaoOpen(false);
											setEditandoTransacao(null);
										} catch (e) {
											console.error(e);
										}
									}}
								>
									Salvar Alterações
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
						<CardTitle className="text-sm font-medium">Saldo Total</CardTitle>
						<Wallet className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{canPriceFinanceiro || isAdmin ? (
								`R$ ${saldoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground">
							{saldoTotal >= 0 ? (
								<span className="text-green-600 flex items-center gap-1">
									<TrendingUp className="h-3 w-3" /> Positivo
								</span>
							) : (
								<span className="text-red-600 flex items-center gap-1">
									<TrendingDown className="h-3 w-3" /> Negativo
								</span>
							)}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">
							Total em Contas
						</CardTitle>
						<Building2 className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{canPriceFinanceiro || isAdmin ? (
								`R$ ${totalContas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground">
							{contas.length} contas bancárias
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">Entradas</CardTitle>
						<ArrowUpCircle className="h-4 w-4 text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{canPriceFinanceiro || isAdmin ? (
								`+ R$ ${totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground">Este mês</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">Saídas</CardTitle>
						<ArrowDownCircle className="h-4 w-4 text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">
							{canPriceFinanceiro || isAdmin ? (
								`- R$ ${totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
							) : (
								<span className="text-muted-foreground">***</span>
							)}
						</div>
						<p className="text-xs text-muted-foreground">Este mês</p>
					</CardContent>
				</Card>
			</div>

			{/* Ações Rápidas - Sempre Visíveis */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<FileText className="h-5 w-5 text-primary" />
						Ações Rápidas
					</CardTitle>
					<CardDescription>
						Acesso rápido às principais funcionalidades
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid gap-4 md:grid-cols-3">
						<Button
							variant="outline"
							className="h-auto flex-col items-center justify-center p-6 hover:bg-primary hover:text-primary-foreground transition-colors"
							onClick={() => {
								if (!canEditFinanceiro && !isAdmin) {
									toast.error(
										'Você não tem permissão para pagar fornecedores. Necessário: Financeiro - Editar',
									);
									return;
								}
								setIsPagarOpen(true);
							}}
							disabled={!canEditFinanceiro && !isAdmin}
						>
							<CreditCard className="h-8 w-8 mb-2" />
							<span className="font-semibold">Pagar Fornecedor</span>
							<span className="text-xs text-muted-foreground mt-1">
								Registre pagamento
							</span>
						</Button>

						<Button
							variant="outline"
							className="h-auto flex-col items-center justify-center p-6 hover:bg-primary hover:text-primary-foreground transition-colors"
							onClick={() => {
								if (!canPriceFinanceiro && !isAdmin) {
									toast.error(
										'Você não tem permissão para visualizar relatórios. Necessário: Financeiro - Ver Preços',
									);
									return;
								}
								setIsRelatorioOpen(true);
							}}
							disabled={!canPriceFinanceiro && !isAdmin}
						>
							<FileText className="h-8 w-8 mb-2" />
							<span className="font-semibold">Relatório Financeiro</span>
							<span className="text-xs text-muted-foreground mt-1">
								Exporte relatórios
							</span>
						</Button>

						<Button
							variant="outline"
							className="h-auto flex-col items-center justify-center p-6 hover:bg-primary hover:text-primary-foreground transition-colors"
							onClick={() => {
								if (!canEditFinanceiro && !isAdmin) {
									toast.error(
										'Você não tem permissão para gerenciar agenda. Necessário: Financeiro - Editar',
									);
									return;
								}
								setIsAgendaOpen(true);
							}}
							disabled={!canEditFinanceiro && !isAdmin}
						>
							<Calendar className="h-8 w-8 mb-2" />
							<span className="font-semibold">Agenda de Pagamentos</span>
							<span className="text-xs text-muted-foreground mt-1">
								Gerencie agendamentos
							</span>
						</Button>
					</div>
				</CardContent>
			</Card>

			{/* Tabs Principal */}
			<Tabs defaultValue="transacoes" className="space-y-4">
				<TabsList data-tutorial="financeiro-tabs">
					<TabsTrigger value="transacoes">
						<Receipt className="mr-2 h-4 w-4" />
						Transações
					</TabsTrigger>
					<TabsTrigger value="contas">
						<Building2 className="mr-2 h-4 w-4" />
						Contas Bancárias
					</TabsTrigger>
					<TabsTrigger value="pagamentos-fornecedores">
						<CreditCard className="mr-2 h-4 w-4" />
						Pagamentos Fornecedores
					</TabsTrigger>
					<TabsTrigger value="agenda-pagamentos">
						<Calendar className="mr-2 h-4 w-4" />
						Agenda de Pagamentos
					</TabsTrigger>
				</TabsList>

				{/* Tab Transações */}
				<TabsContent value="transacoes" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Transações Recentes</CardTitle>
									<CardDescription>
										Histórico completo de entradas e saídas |{' '}
										{transacoesPendentes} pendentes
									</CardDescription>
								</div>
								<div className="flex gap-2">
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
										<TableHead>Data</TableHead>
										<TableHead>Tipo</TableHead>
										<TableHead>Categoria</TableHead>
										<TableHead>Descrição</TableHead>
										<TableHead>Método</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Valor</TableHead>
										<TableHead className="text-center">Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{carregandoTransacoes ? (
										<TableRow>
											<TableCell colSpan={8} className="text-center py-8">
												Carregando transações...
											</TableCell>
										</TableRow>
									) : transacoes.length === 0 ? (
										<TableRow>
											<TableCell colSpan={8} className="p-0 border-0">
												<SmartEmptyState
													moduleId="financeiro"
													icon={Wallet}
													title="Nenhuma transação registrada"
													description="Comece registrando entradas e saídas para controlar seu fluxo de caixa."
													actionLabel="Registrar Transação"
													onAction={() => {
														const btn = document.querySelector(
															'[data-tutorial="financeiro-nova-transacao"]',
														) as HTMLButtonElement;
														btn?.click();
													}}
												/>
											</TableCell>
										</TableRow>
									) : (
										transacoes.map((transacao) => (
											<TableRow key={transacao.id}>
												<TableCell className="font-medium">
													{format(new Date(transacao.criado), 'dd/MM/yyyy', {
														locale: ptBR,
													})}
												</TableCell>
												<TableCell>
													{transacao.tipo === 1 ? (
														<Badge className="bg-green-100 text-green-800">
															<ArrowUpCircle className="mr-1 h-3 w-3" />
															Entrada
														</Badge>
													) : (
														<Badge className="bg-red-100 text-red-800">
															<ArrowDownCircle className="mr-1 h-3 w-3" />
															Saída
														</Badge>
													)}
												</TableCell>
												<TableCell>
													{getCategoriaLabel(transacao.categoria)}
												</TableCell>
												<TableCell>{transacao.descricao || '-'}</TableCell>
												<TableCell>
													<Badge variant="outline">
														{getMetodoLabel(transacao.metodo)}
													</Badge>
												</TableCell>
												<TableCell>
													<Badge
														className={
															getStatusBadge(transacao.status).className
														}
													>
														{getStatusBadge(transacao.status).label}
													</Badge>
												</TableCell>
												<TableCell className="text-right font-bold">
													{canPriceFinanceiro || isAdmin ? (
														<span
															className={
																transacao.tipo === 1
																	? 'text-green-600'
																	: 'text-red-600'
															}
														>
															{transacao.tipo === 1 ? '+' : '-'} R${' '}
															{Number(transacao.valor).toLocaleString('pt-BR', {
																minimumFractionDigits: 2,
															})}
														</span>
													) : (
														<span className="text-muted-foreground">***</span>
													)}
												</TableCell>
												<TableCell className="text-center">
													<div className="flex justify-center gap-2">
														{(canEditFinanceiro || isAdmin) && (
															<Button
																variant="ghost"
																size="sm"
																onClick={() => {
																	if (!canEditFinanceiro && !isAdmin) {
																		toast.error(
																			'Você não tem permissão para editar transações. Necessário: Financeiro - Editar',
																		);
																		return;
																	}
																	setEditandoTransacao(transacao);
																	setIsEditTransacaoOpen(true);
																}}
															>
																<Edit className="h-4 w-4" />
															</Button>
														)}
														{(canAdminFinanceiro || isAdmin) && (
															<Button
																variant="ghost"
																size="sm"
																onClick={async () => {
																	if (!canAdminFinanceiro && !isAdmin) {
																		toast.error(
																			'Você não tem permissão para excluir transações. Necessário: Financeiro - Administrar',
																		);
																		return;
																	}
																	if (
																		!confirm(
																			`Tem certeza que deseja excluir esta transação?`,
																		)
																	) {
																		return;
																	}
																	try {
																		await removerTransacao(transacao.id);
																	} catch (e) {
																		console.error(e);
																	}
																}}
															>
																<Trash2 className="h-4 w-4 text-red-600" />
															</Button>
														)}
													</div>
												</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Contas Bancárias */}
				<TabsContent value="contas" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Contas Bancárias</CardTitle>
									<CardDescription>
										Gerenciamento de contas e saldos
									</CardDescription>
								</div>
								<Dialog open={isAddContaOpen} onOpenChange={setIsAddContaOpen}>
									<DialogTrigger asChild>
										<Button size="sm" disabled={!canEditFinanceiro && !isAdmin}>
											<Plus className="mr-2 h-4 w-4" />
											Nova Conta
										</Button>
									</DialogTrigger>
									<DialogContent>
										<DialogHeader>
											<DialogTitle>Nova Conta Bancária</DialogTitle>
											<DialogDescription>
												Adicione uma nova conta bancária ao sistema
											</DialogDescription>
										</DialogHeader>
										<div className="grid gap-4 py-4">
											<div className="space-y-2">
												<Label>Banco</Label>
												<Input
													placeholder="Nome do banco"
													value={novaConta.nome}
													onChange={(e) =>
														setNovaConta({ ...novaConta, nome: e.target.value })
													}
												/>
											</div>
											<div className="grid grid-cols-2 gap-4">
												<div className="space-y-2">
													<Label>Agência</Label>
													<Input
														placeholder="0000-0"
														value={novaConta.agencia}
														onChange={(e) =>
															setNovaConta({
																...novaConta,
																agencia: e.target.value,
															})
														}
													/>
												</div>
												<div className="space-y-2">
													<Label>Conta</Label>
													<Input
														placeholder="00000-0"
														value={novaConta.conta}
														onChange={(e) =>
															setNovaConta({
																...novaConta,
																conta: e.target.value,
															})
														}
													/>
												</div>
											</div>
											<div className="grid grid-cols-2 gap-4">
												<div className="space-y-2">
													<Label>Tipo</Label>
													<Select
														value={novaConta.tipo}
														onValueChange={(v: 'corrente' | 'poupanca') =>
															setNovaConta({ ...novaConta, tipo: v })
														}
													>
														<SelectTrigger>
															<SelectValue placeholder="Selecione" />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="corrente">Corrente</SelectItem>
															<SelectItem value="poupanca">Poupança</SelectItem>
														</SelectContent>
													</Select>
												</div>
												<div className="space-y-2">
													<Label>Saldo Inicial (R$)</Label>
													<Input
														type="number"
														placeholder="0,00"
														step="0.01"
														value={novaConta.saldoInicial}
														onChange={(e) =>
															setNovaConta({
																...novaConta,
																saldoInicial: e.target.value,
															})
														}
													/>
												</div>
											</div>
										</div>
										<DialogFooter>
											<Button
												variant="outline"
												onClick={() => {
													setIsAddContaOpen(false);
													setNovaConta({
														nome: '',
														agencia: '',
														conta: '',
														tipo: 'corrente',
														saldoInicial: '',
													});
												}}
											>
												Cancelar
											</Button>
											<Button
												onClick={async () => {
													if (!canEditFinanceiro && !isAdmin) {
														toast.error(
															'Você não tem permissão para criar contas. Necessário: Financeiro - Editar',
														);
														return;
													}
													if (
														!novaConta.nome ||
														!novaConta.agencia ||
														!novaConta.conta
													) {
														toast.error(
															'Preencha todos os campos obrigatórios',
														);
														return;
													}
													try {
														await adicionarContaBancaria({
															nome: novaConta.nome,
															agencia: novaConta.agencia,
															conta: novaConta.conta,
															tipo: novaConta.tipo,
															saldoInicial: novaConta.saldoInicial
																? Number(novaConta.saldoInicial)
																: 0,
															ativo: true,
														});
														setIsAddContaOpen(false);
														setNovaConta({
															nome: '',
															agencia: '',
															conta: '',
															tipo: 'corrente',
															saldoInicial: '',
														});
													} catch (e) {
														console.error(e);
													}
												}}
											>
												Adicionar Conta
											</Button>
										</DialogFooter>
									</DialogContent>
								</Dialog>

								{/* Dialog de Edição de Conta Bancária */}
								<Dialog
									open={isEditContaOpen}
									onOpenChange={setIsEditContaOpen}
								>
									<DialogContent>
										<DialogHeader>
											<DialogTitle>Editar Conta Bancária</DialogTitle>
											<DialogDescription>
												Atualize os dados da conta bancária
											</DialogDescription>
										</DialogHeader>
										{editandoConta && (
											<div className="grid gap-4 py-4">
												<div className="space-y-2">
													<Label>Banco</Label>
													<Input
														placeholder="Nome do banco"
														value={editandoConta.nome}
														onChange={(e) =>
															setEditandoConta({
																...editandoConta,
																nome: e.target.value,
															})
														}
													/>
												</div>
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<Label>Agência</Label>
														<Input
															placeholder="0000-0"
															value={editandoConta.agencia}
															onChange={(e) =>
																setEditandoConta({
																	...editandoConta,
																	agencia: e.target.value,
																})
															}
														/>
													</div>
													<div className="space-y-2">
														<Label>Conta</Label>
														<Input
															placeholder="00000-0"
															value={editandoConta.conta}
															onChange={(e) =>
																setEditandoConta({
																	...editandoConta,
																	conta: e.target.value,
																})
															}
														/>
													</div>
												</div>
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<Label>Tipo</Label>
														<Select
															value={editandoConta.tipo}
															onValueChange={(v: 'corrente' | 'poupanca') =>
																setEditandoConta({ ...editandoConta, tipo: v })
															}
														>
															<SelectTrigger>
																<SelectValue placeholder="Selecione" />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="corrente">
																	Corrente
																</SelectItem>
																<SelectItem value="poupanca">
																	Poupança
																</SelectItem>
															</SelectContent>
														</Select>
													</div>
													<div className="space-y-2">
														<Label>Saldo Inicial (R$)</Label>
														<Input
															type="number"
															placeholder="0,00"
															step="0.01"
															value={Number(editandoConta.saldoInicial)}
															onChange={(e) =>
																setEditandoConta({
																	...editandoConta,
																	saldoInicial: e.target.value,
																})
															}
														/>
													</div>
												</div>
												<div className="space-y-2">
													<Label>Ativo</Label>
													<Select
														value={editandoConta.ativo ? 'true' : 'false'}
														onValueChange={(v) =>
															setEditandoConta({
																...editandoConta,
																ativo: v === 'true',
															})
														}
													>
														<SelectTrigger>
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="true">Ativo</SelectItem>
															<SelectItem value="false">Inativo</SelectItem>
														</SelectContent>
													</Select>
												</div>
											</div>
										)}
										<DialogFooter>
											<Button
												variant="outline"
												onClick={() => {
													setIsEditContaOpen(false);
													setEditandoConta(null);
												}}
											>
												Cancelar
											</Button>
											<Button
												onClick={async () => {
													if (!canEditFinanceiro && !isAdmin) {
														toast.error(
															'Você não tem permissão para editar contas. Necessário: Financeiro - Editar',
														);
														return;
													}
													if (!editandoConta) return;
													if (
														!editandoConta.nome ||
														!editandoConta.agencia ||
														!editandoConta.conta
													) {
														toast.error(
															'Preencha todos os campos obrigatórios',
														);
														return;
													}
													try {
														await atualizarContaBancaria(editandoConta.id, {
															nome: editandoConta.nome,
															agencia: editandoConta.agencia,
															conta: editandoConta.conta,
															tipo: editandoConta.tipo,
															saldoInicial: Number(editandoConta.saldoInicial),
															ativo: editandoConta.ativo,
														});
														setIsEditContaOpen(false);
														setEditandoConta(null);
													} catch (e) {
														console.error(e);
													}
												}}
											>
												Salvar Alterações
											</Button>
										</DialogFooter>
									</DialogContent>
								</Dialog>
							</div>
						</CardHeader>
						<CardContent>
							<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
								{contas.map((conta) => (
									<Card key={conta.id} className="border-2">
										<CardHeader>
											<div className="flex items-start justify-between">
												<div>
													<CardTitle className="text-lg">
														{conta.nome}
													</CardTitle>
													<CardDescription>
														Ag: {conta.agencia} | Cc: {conta.conta}
													</CardDescription>
												</div>
												<Badge variant="outline">
													{conta.tipo === 'corrente' ? 'Corrente' : 'Poupança'}
												</Badge>
											</div>
										</CardHeader>
										<CardContent>
											<div className="space-y-3">
												<div>
													<p className="text-sm text-muted-foreground">
														Saldo Disponível
													</p>
													<p className="text-2xl font-bold">
														{canPriceFinanceiro || isAdmin ? (
															`R$ ${conta.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
														) : (
															<span className="text-muted-foreground">***</span>
														)}
													</p>
												</div>
												<div className="flex gap-2">
													{(canEditFinanceiro || isAdmin) && (
														<Button
															variant="outline"
															size="sm"
															className="flex-1"
															onClick={() => {
																if (!canEditFinanceiro && !isAdmin) {
																	toast.error(
																		'Você não tem permissão para editar contas. Necessário: Financeiro - Editar',
																	);
																	return;
																}
																setEditandoConta(conta);
																setIsEditContaOpen(true);
															}}
														>
															<Edit className="mr-1 h-3 w-3" />
															Editar
														</Button>
													)}
													{(canAdminFinanceiro || isAdmin) && (
														<Button
															variant="outline"
															size="sm"
															className="flex-1"
															onClick={async () => {
																if (!canAdminFinanceiro && !isAdmin) {
																	toast.error(
																		'Você não tem permissão para excluir contas. Necessário: Financeiro - Administrar',
																	);
																	return;
																}
																if (
																	!confirm(
																		`Tem certeza que deseja excluir a conta ${conta.nome}?`,
																	)
																) {
																	return;
																}
																try {
																	await removerContaBancaria(conta.id);
																} catch (e) {
																	console.error(e);
																}
															}}
														>
															<Trash2 className="mr-1 h-3 w-3 text-red-600" />
															Excluir
														</Button>
													)}
												</div>
											</div>
										</CardContent>
									</Card>
								))}
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Pagamentos de Fornecedores */}
				<TabsContent value="pagamentos-fornecedores" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Pagamentos a Fornecedores</CardTitle>
									<CardDescription>
										Histórico completo de pagamentos efetuados a fornecedores
									</CardDescription>
								</div>
								<Button
									onClick={() => {
										if (!canEditFinanceiro && !isAdmin) {
											toast.error(
												'Você não tem permissão para criar pagamentos. Necessário: Financeiro - Editar',
											);
											return;
										}
										setIsPagarOpen(true);
									}}
									disabled={!canEditFinanceiro && !isAdmin}
								>
									<Plus className="mr-2 h-4 w-4" />
									Novo Pagamento
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{carregandoFornecedores ? (
								<div className="text-center py-8">Carregando...</div>
							) : pagamentosFornecedores.length === 0 ? (
								<div className="text-center py-8 text-muted-foreground">
									Nenhum pagamento registrado ainda
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Data do Pagamento</TableHead>
											<TableHead>Fornecedor</TableHead>
											<TableHead>Descrição</TableHead>
											<TableHead>Método</TableHead>
											<TableHead>Conta</TableHead>
											<TableHead className="text-right">Valor</TableHead>
											<TableHead className="text-center">Ações</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{pagamentosFornecedores.map((pagamento) => (
											<TableRow key={pagamento.id}>
												<TableCell className="font-medium">
													{format(
														new Date(pagamento.dataPagamento),
														'dd/MM/yyyy',
														{ locale: ptBR },
													)}
												</TableCell>
												<TableCell>{pagamento.fornecedor}</TableCell>
												<TableCell>{pagamento.descricao || '-'}</TableCell>
												<TableCell>
													<Badge variant="outline">{pagamento.metodo}</Badge>
												</TableCell>
												<TableCell>
													{pagamento.banco
														? `${pagamento.banco.nome} - Ag: ${pagamento.banco.agencia}`
														: '-'}
												</TableCell>
												<TableCell className="text-right font-bold text-red-600">
													{canPriceFinanceiro || isAdmin ? (
														`R$ ${Number(pagamento.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
													) : (
														<span className="text-muted-foreground">***</span>
													)}
												</TableCell>
												<TableCell className="text-center">
													{pagamento.comprovante && (
														<Button
															variant="ghost"
															size="sm"
															onClick={() => {
																if (pagamento.comprovante) {
																	window.open(pagamento.comprovante, '_blank');
																}
															}}
														>
															<FileText className="h-4 w-4" />
														</Button>
													)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tab Agenda de Pagamentos */}
				<TabsContent value="agenda-pagamentos" className="space-y-4">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Agenda de Pagamentos</CardTitle>
									<CardDescription>
										Gerencie seus pagamentos agendados e futuros
									</CardDescription>
								</div>
								<Button
									onClick={() => {
										if (!canEditFinanceiro && !isAdmin) {
											toast.error(
												'Você não tem permissão para criar agendamentos. Necessário: Financeiro - Editar',
											);
											return;
										}
										setIsAgendaOpen(true);
									}}
									disabled={!canEditFinanceiro && !isAdmin}
								>
									<Plus className="mr-2 h-4 w-4" />
									Novo Agendamento
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{/* Filtros */}
								<div className="flex gap-2">
									{/* Filtros removidos - dados já vêm do context, filtrar no componente se necessário */}
								</div>

								{agenda.length === 0 ? (
									<div className="text-center py-8 text-muted-foreground">
										Nenhum pagamento agendado
									</div>
								) : (
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Vencimento</TableHead>
												<TableHead>Favorecido</TableHead>
												<TableHead>Descrição</TableHead>
												<TableHead>Método</TableHead>
												<TableHead>Status</TableHead>
												<TableHead className="text-right">Valor</TableHead>
												<TableHead className="text-center">Ações</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{agenda.map((item) => {
												const venc = new Date(item.dataVencimento);
												const hoje = new Date();
												hoje.setHours(0, 0, 0, 0);
												const estaVencido =
													venc < hoje && item.status === 'agendado';

												return (
													<TableRow
														key={item.id}
														className={estaVencido ? 'bg-red-50' : ''}
													>
														<TableCell className="font-medium">
															{format(
																new Date(item.dataVencimento),
																'dd/MM/yyyy',
																{ locale: ptBR },
															)}
														</TableCell>
														<TableCell>{item.favorecido}</TableCell>
														<TableCell>{item.descricao}</TableCell>
														<TableCell>
															<Badge variant="outline">
																{item.metodo || 'Não informado'}
															</Badge>
														</TableCell>
														<TableCell>
															<Badge
																className={
																	item.status === 'pago'
																		? 'bg-green-100 text-green-800'
																		: item.status === 'cancelado'
																			? 'bg-gray-100 text-gray-800'
																			: estaVencido
																				? 'bg-red-100 text-red-800'
																				: 'bg-yellow-100 text-yellow-800'
																}
															>
																{item.status === 'agendado' && estaVencido
																	? 'Vencido'
																	: item.status === 'agendado'
																		? 'Agendado'
																		: item.status === 'pago'
																			? 'Pago'
																			: 'Cancelado'}
															</Badge>
														</TableCell>
														<TableCell className="text-right font-bold text-red-600">
															{canPriceFinanceiro || isAdmin ? (
																`R$ ${Number(item.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
															) : (
																<span className="text-muted-foreground">
																	***
																</span>
															)}
														</TableCell>
														<TableCell className="text-center">
															<div className="flex justify-center gap-2">
																{item.status === 'agendado' &&
																	(canEditFinanceiro || isAdmin) && (
																		<Button
																			variant="ghost"
																			size="sm"
																			onClick={async () => {
																				if (!canEditFinanceiro && !isAdmin) {
																					toast.error(
																						'Você não tem permissão para marcar pagamentos. Necessário: Financeiro - Editar',
																					);
																					return;
																				}
																				try {
																					await atualizarPagamentoAgendado(
																						item.id,
																						{ status: 'pago' },
																					);
																				} catch (e) {
																					console.error(e);
																				}
																			}}
																		>
																			<Check className="h-4 w-4 text-green-600" />
																		</Button>
																	)}
																{(canEditFinanceiro || isAdmin) && (
																	<Button
																		variant="ghost"
																		size="sm"
																		onClick={() => {
																			if (!canEditFinanceiro && !isAdmin) {
																				toast.error(
																					'Você não tem permissão para editar agendamentos. Necessário: Financeiro - Editar',
																				);
																				return;
																			}
																			setEditandoAgenda(item);
																		}}
																	>
																		<Edit className="h-4 w-4" />
																	</Button>
																)}
																{(canAdminFinanceiro || isAdmin) && (
																	<Button
																		variant="ghost"
																		size="sm"
																		onClick={async () => {
																			if (!canAdminFinanceiro && !isAdmin) {
																				toast.error(
																					'Você não tem permissão para excluir agendamentos. Necessário: Financeiro - Administrar',
																				);
																				return;
																			}
																			if (
																				confirm(
																					'Tem certeza que deseja excluir este agendamento?',
																				)
																			) {
																				try {
																					await removerPagamentoAgendado(
																						item.id,
																					);
																				} catch (e) {
																					console.error(e);
																				}
																			}
																		}}
																	>
																		<Trash2 className="h-4 w-4 text-red-600" />
																	</Button>
																)}
															</div>
														</TableCell>
													</TableRow>
												);
											})}
										</TableBody>
									</Table>
								)}
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			{/* Modal: Agenda de Pagamentos */}
			<Dialog open={isAgendaOpen} onOpenChange={setIsAgendaOpen}>
				<DialogContent className="max-w-3xl">
					<DialogHeader>
						<DialogTitle>Agenda de Pagamentos</DialogTitle>
						<DialogDescription>
							Cadastre e gerencie seus pagamentos agendados
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-4">
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<Label>Descrição</Label>
								<Input
									value={novoAgendamento.descricao}
									onChange={(e) =>
										setNovoAgendamento((v) => ({
											...v,
											descricao: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Favorecido</Label>
								<Input
									value={novoAgendamento.favorecido}
									onChange={(e) =>
										setNovoAgendamento((v) => ({
											...v,
											favorecido: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Valor (R$)</Label>
								<Input
									type="number"
									step="0.01"
									value={novoAgendamento.valor}
									onChange={(e) =>
										setNovoAgendamento((v) => ({ ...v, valor: e.target.value }))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Vencimento</Label>
								<Input
									type="date"
									value={novoAgendamento.dataVencimento}
									onChange={(e) =>
										setNovoAgendamento((v) => ({
											...v,
											dataVencimento: e.target.value,
										}))
									}
								/>
							</div>
						</div>
						<div className="grid grid-cols-3 gap-3 items-end">
							<div className="space-y-1">
								<Label>Método</Label>
								<Select
									onValueChange={(value) =>
										setNovoAgendamento((v) => ({ ...v, metodo: value }))
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="PIX">PIX</SelectItem>
										<SelectItem value="Boleto">Boleto</SelectItem>
										<SelectItem value="Transferência">Transferência</SelectItem>
										<SelectItem value="Cartão">Cartão</SelectItem>
										<SelectItem value="Dinheiro">Dinheiro</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1">
								<Label>Banco (opcional)</Label>
								<Select
									value={novoAgendamento.bancoId || undefined}
									onValueChange={(value) => {
										if (value === 'none') {
											setNovoAgendamento({ ...novoAgendamento, bancoId: '' });
										} else {
											setNovoAgendamento({
												...novoAgendamento,
												bancoId: value,
											});
										}
									}}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione um banco (opcional)" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Nenhum</SelectItem>
										{contas
											.filter((c) => c.ativo)
											.map((conta) => (
												<SelectItem key={conta.id} value={conta.id}>
													{conta.nome} - Ag: {conta.agencia} | Cc: {conta.conta}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>
							<Button
								onClick={async () => {
									if (!canEditFinanceiro && !isAdmin) {
										toast.error(
											'Você não tem permissão para criar agendamentos. Necessário: Financeiro - Editar',
										);
										return;
									}
									try {
										await adicionarPagamentoAgendado({
											descricao: novoAgendamento.descricao,
											favorecido: novoAgendamento.favorecido,
											valor: Number(novoAgendamento.valor),
											dataVencimento: novoAgendamento.dataVencimento,
											metodo: novoAgendamento.metodo,
											bancoId:
												novoAgendamento.bancoId &&
												novoAgendamento.bancoId !== 'none'
													? novoAgendamento.bancoId
													: null,
											status: 'agendado',
										});
										setNovoAgendamento({
											descricao: '',
											favorecido: '',
											valor: '',
											dataVencimento: '',
											metodo: '',
											bancoId: '',
										});
									} catch (e) {
										console.error(e);
									}
								}}
							>
								Agendar
							</Button>
						</div>

						{editandoAgenda && (
							<div className="border rounded-lg p-4 bg-blue-50">
								<h4 className="font-semibold mb-3">Editar Agendamento</h4>
								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1">
										<Label>Descrição</Label>
										<Input
											value={editandoAgenda.descricao}
											onChange={(e) =>
												setEditandoAgenda({
													...editandoAgenda,
													descricao: e.target.value,
												})
											}
										/>
									</div>
									<div className="space-y-1">
										<Label>Favorecido</Label>
										<Input
											value={editandoAgenda.favorecido}
											onChange={(e) =>
												setEditandoAgenda({
													...editandoAgenda,
													favorecido: e.target.value,
												})
											}
										/>
									</div>
									<div className="space-y-1">
										<Label>Valor (R$)</Label>
										<Input
											type="number"
											step="0.01"
											value={editandoAgenda.valor}
											onChange={(e) =>
												setEditandoAgenda({
													...editandoAgenda,
													valor: e.target.value,
												})
											}
										/>
									</div>
									<div className="space-y-1">
										<Label>Vencimento</Label>
										<Input
											type="date"
											value={
												editandoAgenda.dataVencimento
													? new Date(editandoAgenda.dataVencimento)
															.toISOString()
															.split('T')[0]
													: ''
											}
											onChange={(e) =>
												setEditandoAgenda({
													...editandoAgenda,
													dataVencimento: e.target.value,
												})
											}
										/>
									</div>
									<div className="space-y-1 col-span-2">
										<Label>Método</Label>
										<Select
											value={editandoAgenda.metodo || ''}
											onValueChange={(value) =>
												setEditandoAgenda({ ...editandoAgenda, metodo: value })
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="PIX">PIX</SelectItem>
												<SelectItem value="Boleto">Boleto</SelectItem>
												<SelectItem value="Transferência">
													Transferência
												</SelectItem>
												<SelectItem value="Cartão">Cartão</SelectItem>
												<SelectItem value="Dinheiro">Dinheiro</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1 col-span-2">
										<Label>Banco (opcional)</Label>
										<Select
											value={editandoAgenda.bancoId || undefined}
											onValueChange={(value) => {
												if (value === 'none') {
													setEditandoAgenda({
														...editandoAgenda,
														bancoId: null,
													});
												} else {
													setEditandoAgenda({
														...editandoAgenda,
														bancoId: value,
													});
												}
											}}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione um banco (opcional)" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="none">Nenhum</SelectItem>
												{contas
													.filter((c) => c.ativo)
													.map((conta) => (
														<SelectItem key={conta.id} value={conta.id}>
															{conta.nome} - Ag: {conta.agencia} | Cc:{' '}
															{conta.conta}
														</SelectItem>
													))}
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1 col-span-2">
										<Label>Status</Label>
										<Select
											value={editandoAgenda.status || 'agendado'}
											onValueChange={(value) =>
												setEditandoAgenda({
													...editandoAgenda,
													status: value as PagamentoAgendado['status'],
												})
											}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="agendado">Agendado</SelectItem>
												<SelectItem value="pago">Pago</SelectItem>
												<SelectItem value="cancelado">Cancelado</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
								<div className="flex gap-2 mt-4">
									<Button
										onClick={async () => {
											if (!canEditFinanceiro && !isAdmin) {
												toast.error(
													'Você não tem permissão para editar agendamentos. Necessário: Financeiro - Editar',
												);
												return;
											}
											try {
												await atualizarPagamentoAgendado(editandoAgenda.id, {
													descricao: editandoAgenda.descricao,
													favorecido: editandoAgenda.favorecido,
													valor: Number(editandoAgenda.valor),
													dataVencimento: editandoAgenda.dataVencimento,
													metodo: editandoAgenda.metodo,
													bancoId:
														editandoAgenda.bancoId &&
														editandoAgenda.bancoId !== 'none'
															? editandoAgenda.bancoId
															: null,
													status: editandoAgenda.status,
												});
												setEditandoAgenda(null);
											} catch (e) {
												console.error(e);
											}
										}}
									>
										Salvar
									</Button>
									<Button
										variant="outline"
										onClick={() => setEditandoAgenda(null)}
									>
										Cancelar
									</Button>
								</div>
							</div>
						)}
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								setIsAgendaOpen(false);
								setEditandoAgenda(null);
							}}
						>
							Fechar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Modal: Pagar Fornecedor */}
			<Dialog open={isPagarOpen} onOpenChange={setIsPagarOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Pagar Fornecedor</DialogTitle>
						<DialogDescription>
							Registre um pagamento efetuado
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-4">
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<Label>Fornecedor</Label>
								<Input
									value={pagamentoFornecedor.fornecedor}
									onChange={(e) =>
										setPagamentoFornecedor((v) => ({
											...v,
											fornecedor: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Data do Pagamento</Label>
								<Input
									type="date"
									value={pagamentoFornecedor.dataPagamento}
									onChange={(e) =>
										setPagamentoFornecedor((v) => ({
											...v,
											dataPagamento: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Valor (R$)</Label>
								<Input
									type="number"
									step="0.01"
									value={pagamentoFornecedor.valor}
									onChange={(e) =>
										setPagamentoFornecedor((v) => ({
											...v,
											valor: e.target.value,
										}))
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Método</Label>
								<Select
									onValueChange={(value) =>
										setPagamentoFornecedor((v) => ({ ...v, metodo: value }))
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="PIX">PIX</SelectItem>
										<SelectItem value="Boleto">Boleto</SelectItem>
										<SelectItem value="Transferência">Transferência</SelectItem>
										<SelectItem value="Cartão">Cartão</SelectItem>
										<SelectItem value="Dinheiro">Dinheiro</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<Label>Banco (opcional)</Label>
								<Select
									value={pagamentoFornecedor.bancoId || undefined}
									onValueChange={(v) => {
										if (v === 'none') {
											setPagamentoFornecedor({
												...pagamentoFornecedor,
												bancoId: '',
											});
										} else {
											setPagamentoFornecedor({
												...pagamentoFornecedor,
												bancoId: v,
											});
										}
									}}
								>
									<SelectTrigger>
										<SelectValue placeholder="Selecione um banco (opcional)" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Nenhum</SelectItem>
										{contas
											.filter((c) => c.ativo)
											.map((conta) => (
												<SelectItem key={conta.id} value={conta.id}>
													{conta.nome} - Ag: {conta.agencia} | Cc: {conta.conta}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1">
								<Label>Descrição (opcional)</Label>
								<Input
									value={pagamentoFornecedor.descricao}
									onChange={(e) =>
										setPagamentoFornecedor((v) => ({
											...v,
											descricao: e.target.value,
										}))
									}
								/>
							</div>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setIsPagarOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={async () => {
								if (!canEditFinanceiro && !isAdmin) {
									toast.error(
										'Você não tem permissão para registrar pagamentos. Necessário: Financeiro - Editar',
									);
									return;
								}
								try {
									await adicionarPagamentoFornecedor({
										fornecedor: pagamentoFornecedor.fornecedor,
										descricao: pagamentoFornecedor.descricao,
										valor: Number(pagamentoFornecedor.valor),
										dataPagamento: pagamentoFornecedor.dataPagamento,
										metodo: pagamentoFornecedor.metodo,
										bancoId:
											pagamentoFornecedor.bancoId &&
											pagamentoFornecedor.bancoId !== 'none'
												? pagamentoFornecedor.bancoId
												: null,
									});
									setIsPagarOpen(false);
									setPagamentoFornecedor({
										fornecedor: '',
										descricao: '',
										valor: '',
										dataPagamento: '',
										metodo: 'PIX',
										bancoId: '',
									});
								} catch (e) {
									console.error(e);
								}
							}}
						>
							Registrar Pagamento
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Modal: Relatório Financeiro (gera PDF) */}
			<Dialog open={isRelatorioOpen} onOpenChange={setIsRelatorioOpen}>
				<DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Exportar Relatório Financeiro</DialogTitle>
						<DialogDescription>
							Configure e gere um relatório PDF completo e profissional
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-6">
						{/* Período */}
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<Label>Período (início) *</Label>
								<Input
									type="date"
									id="rel-inicio"
									defaultValue={
										new Date(new Date().getFullYear(), new Date().getMonth(), 1)
											.toISOString()
											.split('T')[0]
									}
								/>
							</div>
							<div className="space-y-1">
								<Label>Período (fim) *</Label>
								<Input
									type="date"
									id="rel-fim"
									defaultValue={new Date().toISOString().split('T')[0]}
								/>
							</div>
						</div>

						{/* Informações da Empresa */}
						<div className="space-y-3">
							<Label className="text-base font-semibold">
								Informações da Empresa
							</Label>
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1">
									<Label>Nome da Empresa</Label>
									<Input
										value={infoEmpresa.nome}
										onChange={(e) =>
											setInfoEmpresa({ ...infoEmpresa, nome: e.target.value })
										}
										placeholder="Nome da empresa"
									/>
								</div>
								<div className="space-y-1">
									<Label>CNPJ</Label>
									<Input
										value={infoEmpresa.cnpj}
										onChange={(e) =>
											setInfoEmpresa({ ...infoEmpresa, cnpj: e.target.value })
										}
										placeholder="00.000.000/0000-00"
									/>
								</div>
							</div>
							<div className="space-y-1">
								<Label>Endereço</Label>
								<Input
									value={infoEmpresa.endereco}
									onChange={(e) =>
										setInfoEmpresa({ ...infoEmpresa, endereco: e.target.value })
									}
									placeholder="Endereço completo"
								/>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-1">
									<Label>Telefone</Label>
									<Input
										value={infoEmpresa.telefone}
										onChange={(e) =>
											setInfoEmpresa({
												...infoEmpresa,
												telefone: e.target.value,
											})
										}
										placeholder="(00) 00000-0000"
									/>
								</div>
								<div className="space-y-1">
									<Label>E-mail</Label>
									<Input
										value={infoEmpresa.email}
										onChange={(e) =>
											setInfoEmpresa({ ...infoEmpresa, email: e.target.value })
										}
										placeholder="contato@empresa.com"
									/>
								</div>
							</div>
							<div className="space-y-1">
								<Label>Observações</Label>
								<Textarea
									value={infoEmpresa.observacoes}
									onChange={(e) =>
										setInfoEmpresa({
											...infoEmpresa,
											observacoes: e.target.value,
										})
									}
									placeholder="Observações adicionais para o relatório"
									rows={3}
								/>
							</div>
						</div>

						{/* Opções do Relatório */}
						<div className="space-y-3">
							<Label className="text-base font-semibold">
								Selecione o que incluir no relatório
							</Label>
							<div className="grid grid-cols-2 gap-4">
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirResumo"
										checked={opcoesRelatorio.incluirResumo}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirResumo: checked === true,
											})
										}
									/>
									<Label htmlFor="incluirResumo" className="cursor-pointer">
										Resumo Financeiro
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirEntradas"
										checked={opcoesRelatorio.incluirEntradas}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirEntradas: checked === true,
											})
										}
									/>
									<Label htmlFor="incluirEntradas" className="cursor-pointer">
										Entradas (Receitas)
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirSaidas"
										checked={opcoesRelatorio.incluirSaidas}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirSaidas: checked === true,
											})
										}
									/>
									<Label htmlFor="incluirSaidas" className="cursor-pointer">
										Saídas (Despesas)
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirAgendados"
										checked={opcoesRelatorio.incluirAgendados}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirAgendados: checked === true,
											})
										}
									/>
									<Label htmlFor="incluirAgendados" className="cursor-pointer">
										Pagamentos Agendados
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirCustosPorCategoria"
										checked={opcoesRelatorio.incluirCustosPorCategoria}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirCustosPorCategoria: checked === true,
											})
										}
									/>
									<Label
										htmlFor="incluirCustosPorCategoria"
										className="cursor-pointer"
									>
										Custos por Categoria
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirPagamentosPorMetodo"
										checked={opcoesRelatorio.incluirPagamentosPorMetodo}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirPagamentosPorMetodo: checked === true,
											})
										}
									/>
									<Label
										htmlFor="incluirPagamentosPorMetodo"
										className="cursor-pointer"
									>
										Pagamentos por Método
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirDetalhesPedidos"
										checked={opcoesRelatorio.incluirDetalhesPedidos}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirDetalhesPedidos: checked === true,
											})
										}
									/>
									<Label
										htmlFor="incluirDetalhesPedidos"
										className="cursor-pointer"
									>
										Detalhes dos Pedidos
									</Label>
								</div>
								<div className="flex items-center space-x-2">
									<Checkbox
										id="incluirDetalhesPagamentos"
										checked={opcoesRelatorio.incluirDetalhesPagamentos}
										onCheckedChange={(checked) =>
											setOpcoesRelatorio({
												...opcoesRelatorio,
												incluirDetalhesPagamentos: checked === true,
											})
										}
									/>
									<Label
										htmlFor="incluirDetalhesPagamentos"
										className="cursor-pointer"
									>
										Detalhes dos Pagamentos
									</Label>
								</div>
							</div>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setIsRelatorioOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={async () => {
								if (!canPriceFinanceiro && !isAdmin) {
									toast.error(
										'Você não tem permissão para exportar relatórios. Necessário: Financeiro - Ver Preços',
									);
									return;
								}

								const inicio = (
									document.getElementById('rel-inicio') as HTMLInputElement
								)?.value;
								const fim = (
									document.getElementById('rel-fim') as HTMLInputElement
								)?.value;

								if (!inicio || !fim) {
									toast.error('Por favor, selecione o período inicial e final');
									return;
								}

								try {
									// Buscar dados do período
									const resDados = await fetch(
										`/api/financeiro/relatorio?inicio=${inicio}&fim=${fim}`,
									);
									if (!resDados.ok)
										throw new Error('Erro ao buscar dados financeiros');

									const dados: RelatorioFinanceiro = await resDados.json();

									// Construir HTML do relatório
									const periodo = `${format(new Date(inicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(fim), 'dd/MM/yyyy', { locale: ptBR })}`;

									let htmlSection = '<div class="space-y-6">';

									// Cabeçalho com informações da empresa
									if (infoEmpresa.nome) {
										htmlSection += `
                        <div class="mb-6 pb-4 border-b-2">
                          <h2 class="text-2xl font-bold mb-2">${infoEmpresa.nome}</h2>
                          ${infoEmpresa.cnpj ? `<p class="text-sm text-gray-600"><strong>CNPJ:</strong> ${infoEmpresa.cnpj}</p>` : ''}
                          ${infoEmpresa.endereco ? `<p class="text-sm text-gray-600"><strong>Endereço:</strong> ${infoEmpresa.endereco}</p>` : ''}
                          ${infoEmpresa.telefone ? `<p class="text-sm text-gray-600"><strong>Telefone:</strong> ${infoEmpresa.telefone}</p>` : ''}
                          ${infoEmpresa.email ? `<p class="text-sm text-gray-600"><strong>E-mail:</strong> ${infoEmpresa.email}</p>` : ''}
                        </div>
                      `;
									}

									// Resumo Financeiro
									if (opcoesRelatorio.incluirResumo) {
										htmlSection += `
                        <div class="bg-gray-50 p-4 rounded-lg mb-4">
                          <h3 class="text-lg font-semibold mb-3">Resumo Financeiro</h3>
                          <div class="grid grid-cols-3 gap-4">
                            <div class="text-center">
                              <p class="text-sm text-gray-600 mb-1">Saldo Total</p>
                              <p class="text-2xl font-bold ${dados.resumo.saldoTotal >= 0 ? 'text-green-600' : 'text-red-600'}">
                                R$ ${dados.resumo.saldoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div class="text-center">
                              <p class="text-sm text-gray-600 mb-1">Entradas</p>
                              <p class="text-2xl font-bold text-green-600">
                                R$ ${dados.resumo.totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div class="text-center">
                              <p class="text-sm text-gray-600 mb-1">Saídas</p>
                              <p class="text-2xl font-bold text-red-600">
                                R$ ${dados.resumo.totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>
                        </div>
                      `;
									}

									// Entradas
									if (
										opcoesRelatorio.incluirEntradas &&
										dados.entradas.quantidade > 0
									) {
										htmlSection += `
                        <div class="mb-4">
                          <h3 class="text-lg font-semibold mb-2">Entradas (Receitas)</h3>
                          <p class="text-sm text-gray-600 mb-3">Total: R$ ${dados.entradas.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | ${dados.entradas.quantidade} pedido(s)</p>
                          ${
														opcoesRelatorio.incluirDetalhesPedidos
															? `
                            <table class="w-full border-collapse border border-gray-300 text-sm">
                              <thead>
                                <tr class="bg-gray-100">
                                  <th class="border border-gray-300 p-2 text-left">Data</th>
                                  <th class="border border-gray-300 p-2 text-left">Cliente</th>
                                  <th class="border border-gray-300 p-2 text-right">Valor</th>
                                  <th class="border border-gray-300 p-2 text-left">Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                ${dados.entradas.pedidos
																	.map((p: RelatorioPedido) => {
																		const dataPedido = p.data
																			? format(new Date(p.data), 'dd/MM/yyyy', {
																					locale: ptBR,
																				})
																			: 'N/A';
																		return `
                                  <tr>
                                    <td class="border border-gray-300 p-2">${dataPedido}</td>
                                    <td class="border border-gray-300 p-2">${p.cliente || 'Não informado'}</td>
                                    <td class="border border-gray-300 p-2 text-right">R$ ${Number(p.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                    <td class="border border-gray-300 p-2">${p.statusPagamento || 'N/A'}</td>
                                  </tr>
                                `;
																	})
																	.join('')}
                              </tbody>
                            </table>
                          `
															: ''
													}
                        </div>
                      `;
									}

									// Saídas
									if (
										opcoesRelatorio.incluirSaidas &&
										dados.saidas.quantidade > 0
									) {
										htmlSection += `
                        <div class="mb-4">
                          <h3 class="text-lg font-semibold mb-2">Saídas (Despesas)</h3>
                          <p class="text-sm text-gray-600 mb-3">Total: R$ ${dados.saidas.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                          ${
														opcoesRelatorio.incluirDetalhesPagamentos
															? `
                            <div class="mb-3">
                              <h4 class="font-semibold mb-2">Pagamentos a Fornecedores</h4>
                              <table class="w-full border-collapse border border-gray-300 text-sm mb-4">
                                <thead>
                                  <tr class="bg-gray-100">
                                    <th class="border border-gray-300 p-2 text-left">Data</th>
                                    <th class="border border-gray-300 p-2 text-left">Fornecedor</th>
                                    <th class="border border-gray-300 p-2 text-left">Descrição</th>
                                    <th class="border border-gray-300 p-2 text-right">Valor</th>
                                    <th class="border border-gray-300 p-2 text-left">Método</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  ${dados.saidas.pagamentosFornecedores
																		.map((p: RelatorioPagamentoFornecedor) => {
																			const dataPag = p.dataPagamento
																				? format(
																						new Date(p.dataPagamento),
																						'dd/MM/yyyy',
																						{ locale: ptBR },
																					)
																				: 'N/A';
																			return `
                                    <tr>
                                      <td class="border border-gray-300 p-2">${dataPag}</td>
                                      <td class="border border-gray-300 p-2">${p.fornecedor || 'Não informado'}</td>
                                      <td class="border border-gray-300 p-2">${p.descricao || '-'}</td>
                                      <td class="border border-gray-300 p-2 text-right">R$ ${Number(p.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                      <td class="border border-gray-300 p-2">${p.metodo || '-'}</td>
                                    </tr>
                                  `;
																		})
																		.join('')}
                                </tbody>
                              </table>
                            </div>
                          `
															: ''
													}
                        </div>
                      `;
									}

									// Pagamentos Agendados
									if (
										opcoesRelatorio.incluirAgendados &&
										dados.agendados.quantidade > 0
									) {
										htmlSection += `
                        <div class="mb-4">
                          <h3 class="text-lg font-semibold mb-2">Pagamentos Agendados</h3>
                          <p class="text-sm text-gray-600 mb-3">Total Agendado: R$ ${dados.agendados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | ${dados.agendados.quantidade} item(ns)</p>
                          <table class="w-full border-collapse border border-gray-300 text-sm">
                            <thead>
                              <tr class="bg-gray-100">
                                <th class="border border-gray-300 p-2 text-left">Vencimento</th>
                                <th class="border border-gray-300 p-2 text-left">Favorecido</th>
                                <th class="border border-gray-300 p-2 text-left">Descrição</th>
                                <th class="border border-gray-300 p-2 text-right">Valor</th>
                                <th class="border border-gray-300 p-2 text-left">Método</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${dados.agendados.itens
																.map((p: RelatorioPagamentoAgendado) => {
																	const dataVenc = p.dataVencimento
																		? format(
																				new Date(p.dataVencimento),
																				'dd/MM/yyyy',
																				{ locale: ptBR },
																			)
																		: 'N/A';
																	return `
                                <tr>
                                  <td class="border border-gray-300 p-2">${dataVenc}</td>
                                  <td class="border border-gray-300 p-2">${p.favorecido || 'Não informado'}</td>
                                  <td class="border border-gray-300 p-2">${p.descricao || '-'}</td>
                                  <td class="border border-gray-300 p-2 text-right">R$ ${Number(p.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                  <td class="border border-gray-300 p-2">${p.metodo || '-'}</td>
                                </tr>
                              `;
																})
																.join('')}
                            </tbody>
                          </table>
                        </div>
                      `;
									}

									// Custos por Categoria
									if (
										opcoesRelatorio.incluirCustosPorCategoria &&
										Object.keys(dados.custosPorCategoria).length > 0
									) {
										htmlSection += `
                        <div class="mb-4">
                          <h3 class="text-lg font-semibold mb-2">Custos por Categoria</h3>
                          <table class="w-full border-collapse border border-gray-300 text-sm">
                            <thead>
                              <tr class="bg-gray-100">
                                <th class="border border-gray-300 p-2 text-left">Categoria</th>
                                <th class="border border-gray-300 p-2 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${Object.entries(dados.custosPorCategoria)
																.map(
																	([cat, dadosCategoria]: [
																		string,
																		{ total: number; itens: unknown[] },
																	]) => `
                                <tr>
                                  <td class="border border-gray-300 p-2">${cat}</td>
                                  <td class="border border-gray-300 p-2 text-right">R$ ${Number(dadosCategoria.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                </tr>
                              `,
																)
																.join('')}
                            </tbody>
                          </table>
                        </div>
                      `;
									}

									// Pagamentos por Método
									if (
										opcoesRelatorio.incluirPagamentosPorMetodo &&
										Object.keys(dados.pagamentosPorMetodo).length > 0
									) {
										htmlSection += `
                        <div class="mb-4">
                          <h3 class="text-lg font-semibold mb-2">Pagamentos por Método</h3>
                          <table class="w-full border-collapse border border-gray-300 text-sm">
                            <thead>
                              <tr class="bg-gray-100">
                                <th class="border border-gray-300 p-2 text-left">Método</th>
                                <th class="border border-gray-300 p-2 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${Object.entries(dados.pagamentosPorMetodo)
																.map(
																	([metodo, total]: [string, number]) => `
                                <tr>
                                  <td class="border border-gray-300 p-2">${metodo}</td>
                                  <td class="border border-gray-300 p-2 text-right">R$ ${Number(total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                </tr>
                              `,
																)
																.join('')}
                            </tbody>
                          </table>
                        </div>
                      `;
									}

									// Observações
									if (infoEmpresa.observacoes) {
										htmlSection += `
                        <div class="mt-4 pt-4 border-t">
                          <h3 class="text-lg font-semibold mb-2">Observações</h3>
                          <p class="text-sm text-gray-700 whitespace-pre-wrap">${infoEmpresa.observacoes}</p>
                        </div>
                      `;
									}

									htmlSection += '</div>';

									const res = await fetch('/api/gerar-pdf-relatorio', {
										method: 'POST',
										headers: { 'Content-Type': 'application/json' },
										body: JSON.stringify({
											htmlContent: htmlSection,
											periodo,
											infoEmpresa,
										}),
									});

									if (res.ok) {
										const blob = await res.blob();
										const url = URL.createObjectURL(blob);
										const a = document.createElement('a');
										a.href = url;
										a.download = `Relatorio_Financeiro_${inicio}_${fim}.pdf`;
										document.body.appendChild(a);
										a.click();
										a.remove();
										URL.revokeObjectURL(url);
										setIsRelatorioOpen(false);
									} else {
										const error = await res.json();
										alert(
											`Erro ao gerar PDF: ${error.error || 'Erro desconhecido'}`,
										);
									}
								} catch (e) {
									console.error(e);
									alert(
										'Erro ao gerar relatório. Verifique o console para mais detalhes.',
									);
								}
							}}
						>
							Exportar PDF
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
