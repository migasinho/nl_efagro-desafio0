'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
	AlertTriangle,
	Boxes,
	CheckCircle2,
	FileText,
	HandCoins,
	PackageCheck,
	ShoppingBag,
	ShoppingCart,
	Wallet,
} from 'lucide-react';
import { useMemo } from 'react';
import { CardGridSkeleton } from '@/components/agro/agro-skeletons';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import {
	COR_PRIORIDADE,
	COR_STATUS,
	LABEL_PRIORIDADE,
	LABEL_STATUS,
	type TarefaAgenda,
} from '@/lib/agenda-types';
import { formatCurrency } from '@/lib/utils';

interface DashboardData {
	kpis: {
		kgDisponivelTotal: number;
		caixasABeneficiarTotal: number;
		investidoCompras: number;
		aPagarFornecedores: number;
		vendidoNaoFaturado: number;
		faturadoMes: number;
		aReceber: number;
		vencidas: number;
	};
	funil: {
		recebido: number;
		beneficiado: number;
		merma: number;
		disponivel: number;
	};
	estoquePorProduto: Array<{
		produtoId: string;
		nome: string;
		caixasABeneficiar: number;
		kgDisponivel: number;
		estoqueMinimo: number;
		abaixoMinimo: boolean;
	}>;
}

const kg = (v: number) =>
	`${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;

export function AgroDashboard() {
	const { data, isLoading, isError } = useQuery<DashboardData>({
		queryKey: ['agro', 'dashboard'],
		queryFn: async () => {
			const res = await fetch('/api/dashboard');
			if (!res.ok) throw new Error('Falha ao carregar dashboard');
			return (await res.json()) as DashboardData;
		},
	});

	const { setActiveComponent } = useNavigation();
	const queryClient = useQueryClient();

	const hojeIso = useMemo(() => {
		const d = new Date();
		const p = (n: number) => String(n).padStart(2, '0');
		return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
	}, []);

	const { data: tarefasHoje } = useQuery<{ tarefas: TarefaAgenda[] }>({
		queryKey: ['agenda', 'hoje', hojeIso],
		queryFn: async () => {
			const res = await fetch(`/api/agenda?data=${hojeIso}`);
			if (!res.ok) throw new Error('Falha ao carregar tarefas do dia');
			return res.json();
		},
	});

	const toggleMutation = useMutation({
		mutationFn: async ({
			id,
			completed,
		}: {
			id: string;
			completed: boolean;
		}) => {
			const res = await fetch(`/api/agenda/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ completed }),
			});
			if (!res.ok) throw new Error('Erro ao atualizar tarefa');
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['agenda'] });
		},
	});

	const tarefasDia = (tarefasHoje?.tarefas ?? []).slice().sort((a, b) => {
		if (a.completed !== b.completed) return a.completed ? 1 : -1;
		return a.startTime.localeCompare(b.startTime);
	});

	if (isLoading) {
		return <CardGridSkeleton cards={5} />;
	}
	if (isError || !data) {
		return (
			<p className="py-10 text-center text-sm text-muted-foreground">
				Não foi possível carregar o dashboard.
			</p>
		);
	}

	const { kpis, funil, estoquePorProduto } = data;
	const funilMax = Math.max(funil.recebido, 1);
	const barras = [
		{ label: 'Recebido (bruto est.)', val: funil.recebido, cls: 'bg-teal-500' },
		{ label: 'Beneficiado', val: funil.beneficiado, cls: 'bg-lime-500' },
		{ label: 'Disponível', val: funil.disponivel, cls: 'bg-emerald-500' },
		{ label: 'Merma', val: funil.merma, cls: 'bg-rose-400' },
	];

	const cards = [
		{
			label: 'Kg disponível',
			value: kg(kpis.kgDisponivelTotal),
			icon: PackageCheck,
			cls: 'text-emerald-600',
		},
		{
			label: 'Caixas a beneficiar',
			value: kpis.caixasABeneficiarTotal.toLocaleString('pt-BR'),
			icon: Boxes,
			cls: 'text-lime-600',
		},
		{
			label: 'Investido em compras',
			value: formatCurrency(kpis.investidoCompras),
			icon: ShoppingBag,
			cls: 'text-indigo-600',
		},
		{
			label: 'A pagar (fornecedores)',
			value: formatCurrency(kpis.aPagarFornecedores),
			icon: HandCoins,
			cls: 'text-amber-600',
		},
		{
			label: 'Vendido s/ nota',
			value: formatCurrency(kpis.vendidoNaoFaturado),
			icon: ShoppingCart,
			cls: 'text-teal-600',
		},
		{
			label: 'Faturado no mês',
			value: formatCurrency(kpis.faturadoMes),
			icon: FileText,
			cls: 'text-orange-600',
		},
		{
			label: 'A receber',
			value: formatCurrency(kpis.aReceber),
			icon: Wallet,
			cls: 'text-green-600',
		},
		{
			label: 'Vencidas',
			value: formatCurrency(kpis.vencidas),
			icon: AlertTriangle,
			cls: 'text-rose-600',
		},
	];

	return (
		<div className="flex flex-1 flex-col gap-4">
			{/* Tarefas do dia */}
			<Card data-tutorial="dashboard-tarefas">
				<CardHeader className="pb-2">
					<div className="flex items-center justify-between">
						<div>
							<CardTitle className="text-sm">Tarefas do dia</CardTitle>
							<p className="text-xs text-muted-foreground capitalize">
								{format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
							</p>
						</div>
						<Button
							variant="outline"
							size="sm"
							onClick={() => setActiveComponent('agenda')}
						>
							Ver rotina
						</Button>
					</div>
				</CardHeader>
				<CardContent className="pt-2">
					{tarefasDia.length === 0 ? (
						<p className="py-4 text-center text-sm text-muted-foreground">
							Nenhuma tarefa para hoje. Aproveite o dia! 🌱
						</p>
					) : (
						<ul className="space-y-1.5">
							{tarefasDia.map((t) => (
								<li
									key={t.id}
									className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2"
								>
									<Checkbox
										checked={t.completed}
										onCheckedChange={() =>
											toggleMutation.mutate({
												id: t.id,
												completed: !t.completed,
											})
										}
									/>
									<span
										className="h-3 w-3 flex-shrink-0 rounded-full"
										style={{ backgroundColor: t.cor }}
									/>
									<span
										className={`flex-1 truncate text-sm font-medium ${
											t.completed ? 'text-muted-foreground line-through' : ''
										}`}
									>
										{t.title}
									</span>
									<span className="hidden text-xs text-muted-foreground sm:inline">
										{t.startTime}
										{t.endTime ? ` - ${t.endTime}` : ''}
									</span>
									<Badge
										variant="outline"
										className="gap-1"
										style={{ borderColor: COR_PRIORIDADE[t.prioridade] }}
									>
										<span
											className="inline-block h-2 w-2 rounded-full"
											style={{ backgroundColor: COR_PRIORIDADE[t.prioridade] }}
										/>
										{LABEL_PRIORIDADE[t.prioridade]}
									</Badge>
									{t.status !== 'A_FAZER' && (
										<Badge
											variant="outline"
											className="gap-1"
											style={{ borderColor: COR_STATUS[t.status] }}
										>
											{t.status === 'CONCLUIDO' && (
												<CheckCircle2
													className="h-3 w-3"
													style={{ color: COR_STATUS[t.status] }}
												/>
											)}
											{LABEL_STATUS[t.status]}
										</Badge>
									)}
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			<div
				className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
				data-tutorial="dashboard-kpis"
			>
				{cards.map((c) => {
					const Icon = c.icon;
					return (
						<Card key={c.label}>
							<CardHeader className="pb-2">
								<div className="flex items-center justify-between">
									<CardTitle className="text-xs font-medium text-muted-foreground">
										{c.label}
									</CardTitle>
									<Icon className={`h-4 w-4 ${c.cls}`} />
								</div>
								<p className={`text-xl font-bold ${c.cls}`}>{c.value}</p>
							</CardHeader>
						</Card>
					);
				})}
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Card data-tutorial="dashboard-funil">
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Funil do estoque</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3 pt-2">
						{barras.map((b) => (
							<div key={b.label} className="space-y-1">
								<div className="flex justify-between text-xs">
									<span className="text-muted-foreground">{b.label}</span>
									<span className="font-medium">{kg(b.val)}</span>
								</div>
								<div className="h-2 w-full rounded-full bg-muted">
									<div
										className={`h-2 rounded-full ${b.cls}`}
										style={{
											width: `${Math.min(100, (b.val / funilMax) * 100)}%`,
										}}
									/>
								</div>
							</div>
						))}
					</CardContent>
				</Card>

				<Card data-tutorial="dashboard-estoque-produto">
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Estoque por produto</CardTitle>
					</CardHeader>
					<CardContent className="overflow-x-auto">
						{estoquePorProduto.length === 0 ? (
							<p className="py-6 text-center text-sm text-muted-foreground">
								Sem produtos com movimento ainda.
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Produto</TableHead>
										<TableHead className="text-right">A beneficiar</TableHead>
										<TableHead className="text-right">Disponível</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{estoquePorProduto.map((p) => (
										<TableRow key={p.produtoId}>
											<TableCell className="font-medium">
												{p.nome}
												{p.abaixoMinimo && (
													<span className="ml-2 text-[11px] text-rose-600">
														abaixo do mínimo
													</span>
												)}
											</TableCell>
											<TableCell className="text-right">
												{p.caixasABeneficiar.toLocaleString('pt-BR')} cx
											</TableCell>
											<TableCell className="text-right font-semibold">
												{kg(p.kgDisponivel)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
