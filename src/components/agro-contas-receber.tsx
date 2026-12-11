'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/agro/agro-skeletons';
import { BaixaDialog } from '@/components/agro/baixa-dialog';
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/utils';

type ContaStatus = 'ABERTA' | 'PARCIAL' | 'PAGA' | 'VENCIDA';
type ReferenciaData = 'emissao' | 'vencimento' | 'recebimento';
type TipoLiquidacao = 'PAGAMENTO' | 'ABATIMENTO';
type FormaPagamento = 'DINHEIRO' | 'CHEQUE' | 'DEPOSITO' | 'CARTAO' | 'PIX';
interface Liquidacao {
	id: string;
	valor: string | number;
	tipo: TipoLiquidacao;
	formaPagamento?: FormaPagamento | null;
	data: string;
	observacao?: string | null;
}
interface Conta {
	id: string;
	valor: string | number;
	valorPago: string | number;
	valorAbatido?: string | number;
	vencimento: string;
	status: ContaStatus;
	vencida: boolean;
	dataPagamento?: string | null;
	liquidacoes?: Liquidacao[];
	fatura?: {
		numeroNfe: string | null;
		dataEmissao?: string | null;
		cliente?: { id: string; nome: string };
	};
}
interface Cliente {
	id: string;
	nome: string;
}
const STATUS_LABEL: Record<ContaStatus, string> = {
	ABERTA: 'Aberta',
	PARCIAL: 'Parcial',
	PAGA: 'Quitada',
	VENCIDA: 'Vencida',
};
const FORMA_LABEL: Record<FormaPagamento, string> = {
	DINHEIRO: 'Dinheiro',
	CHEQUE: 'Cheque',
	DEPOSITO: 'Depósito',
	CARTAO: 'Cartão',
	PIX: 'PIX',
};
/** Datas financeiras são armazenadas em UTC. A data civil precisa permanecer
 * igual no navegador do usuário (inclusive em fusos UTC-). */
const fmtDate = (value?: string | null) =>
	value
		? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(
				new Date(value),
			)
		: '—';
const saldo = (conta: Conta) =>
	Math.max(
		0,
		Number(conta.valor) -
			Number(conta.valorPago) -
			Number(conta.valorAbatido ?? 0),
	);
function valoresLegados(conta: Conta) {
	const liquidacoes = conta.liquidacoes ?? [];
	const pagoRegistrado = liquidacoes
		.filter((liquidacao) => liquidacao.tipo === 'PAGAMENTO')
		.reduce((total, liquidacao) => total + Number(liquidacao.valor), 0);
	const abatidoRegistrado = liquidacoes
		.filter((liquidacao) => liquidacao.tipo === 'ABATIMENTO')
		.reduce((total, liquidacao) => total + Number(liquidacao.valor), 0);
	return {
		pago: Math.max(0, Number(conta.valorPago) - pagoRegistrado),
		abatido: Math.max(0, Number(conta.valorAbatido ?? 0) - abatidoRegistrado),
	};
}
const temHistoricoLegado = (conta: Conta) => {
	const legado = valoresLegados(conta);
	return legado.pago > 0.00001 || legado.abatido > 0.00001;
};
function descricaoHistoricoLegado(conta: Conta) {
	const legado = valoresLegados(conta);
	const valores = [
		legado.pago > 0.00001 ? `recebido ${formatCurrency(legado.pago)}` : null,
		legado.abatido > 0.00001
			? `abatido ${formatCurrency(legado.abatido)}`
			: null,
	]
		.filter(Boolean)
		.join(' · ');
	// Quando há eventos novos, dataPagamento pode ter sido atualizada por eles;
	// portanto não a atribuímos ao saldo histórico remanescente.
	const dataLegada =
		(conta.liquidacoes?.length ?? 0) === 0 && conta.dataPagamento
			? ` (${fmtDate(conta.dataPagamento)})`
			: '';
	return `Registro legado (${valores}) — forma não registrada${dataLegada}`;
}

export function AgroContasReceber() {
	const queryClient = useQueryClient();
	const [clienteId, setClienteId] = useState('TODOS');
	const [status, setStatus] = useState<'TODOS' | ContaStatus>('TODOS');
	const [referenciaData, setReferenciaData] =
		useState<ReferenciaData>('vencimento');
	const [dataInicio, setDataInicio] = useState('');
	const [dataFim, setDataFim] = useState('');
	const [baixar, setBaixar] = useState<Conta | null>(null);
	const [printMode, setPrintMode] = useState<'geral' | 'cliente' | null>(null);

	useEffect(() => {
		const preselecionado = window.sessionStorage.getItem(
			'agro-contas-receber-cliente',
		);
		if (preselecionado) {
			setClienteId(preselecionado);
			window.sessionStorage.removeItem('agro-contas-receber-cliente');
		}
	}, []);
	const filtros = useMemo(
		() => ({
			clienteId: clienteId === 'TODOS' ? undefined : clienteId,
			status: status === 'TODOS' ? undefined : status,
			referenciaData,
			dataInicio: dataInicio || undefined,
			dataFim: dataFim || undefined,
		}),
		[clienteId, status, referenciaData, dataInicio, dataFim],
	);
	const { data, isLoading: loading } = useQuery<Conta[]>({
		queryKey: ['agro', 'contas-receber', filtros],
		queryFn: async () => {
			const params = new URLSearchParams();
			Object.entries(filtros).forEach(([key, value]) => {
				if (value) params.set(key, value);
			});
			const res = await fetch(`/api/contas-receber?${params}`);
			if (!res.ok) return [];
			const result = await res.json();
			return (result.itens ?? result) as Conta[];
		},
	});
	const clientesQuery = useQuery<Cliente[]>({
		queryKey: ['agro', 'clientes'],
		queryFn: async () => {
			const res = await fetch('/api/clientes');
			if (!res.ok) return [];
			const result = await res.json();
			return (result.itens ?? result) as Cliente[];
		},
	});
	const contas = data ?? [];
	const clientes = clientesQuery.data ?? [];
	const clienteSelecionado = clientes.find(
		(cliente) => cliente.id === clienteId,
	);
	const carregar = useCallback(() => {
		queryClient.invalidateQueries({ queryKey: ['agro', 'contas-receber'] });
	}, [queryClient]);
	const totais = useMemo(() => {
		let aberto = 0;
		let vencido = 0;
		for (const conta of contas) {
			const restante = saldo(conta);
			if (conta.status !== 'PAGA') {
				aberto += restante;
				if (conta.vencida || conta.status === 'VENCIDA') vencido += restante;
			}
		}
		return { aberto, vencido };
	}, [contas]);
	const imprimir = (mode: 'geral' | 'cliente') => {
		setPrintMode(mode);
		window.setTimeout(() => window.print(), 50);
	};

	if (loading) return <TableSkeleton rows={6} cols={6} />;
	return (
		<div className="flex flex-1 flex-col gap-4">
			<style
				jsx
				global
			>{`\n.print-only { display: none; }\n@media print {\n body * { visibility: hidden; }\n .print-only, .print-only * { visibility: visible; }\n .print-only { display: block; position: absolute; inset: 0; width: 100%; padding: 20px; color: #111; }\n .print-only table { width: 100%; border-collapse: collapse; font-size: 11px; }\n .print-only th, .print-only td { border-bottom: 1px solid #d4d4d4; padding: 6px; text-align: left; }\n}\n`}</style>
			<div className="grid grid-cols-2 gap-3 sm:max-w-md">
				<ResumoCard label="A receber" value={totais.aberto} />
				<ResumoCard label="Vencido" value={totais.vencido} danger />
			</div>
			<Card>
				<CardHeader className="pb-2">
					<div className="flex flex-wrap items-start justify-between gap-3">
						<div>
							<CardTitle className="text-sm">Filtros de recebíveis</CardTitle>
							<CardDescription className="text-xs">
								Aplique os filtros antes de imprimir ou registrar uma
								liquidação.
							</CardDescription>
						</div>
						<div className="flex flex-wrap gap-2">
							<Button
								variant="outline"
								size="sm"
								className="gap-1.5"
								onClick={() => imprimir('geral')}
							>
								<Printer className="h-3.5 w-3.5" /> Imprimir lista
							</Button>
							{clienteSelecionado && (
								<Button
									variant="outline"
									size="sm"
									className="gap-1.5"
									onClick={() => imprimir('cliente')}
								>
									<Printer className="h-3.5 w-3.5" /> Imprimir extrato
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
					<div className="grid gap-1.5">
						<Label>Cliente</Label>
						<Select value={clienteId} onValueChange={setClienteId}>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="TODOS">Todos os clientes</SelectItem>
								{clientes.map((cliente) => (
									<SelectItem key={cliente.id} value={cliente.id}>
										{cliente.nome}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="grid gap-1.5">
						<Label>Status</Label>
						<Select
							value={status}
							onValueChange={(value) =>
								setStatus(value as 'TODOS' | ContaStatus)
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="TODOS">Todos os status</SelectItem>
								<SelectItem value="ABERTA">Aberta</SelectItem>
								<SelectItem value="PARCIAL">Parcial</SelectItem>
								<SelectItem value="PAGA">Quitada</SelectItem>
								<SelectItem value="VENCIDA">Vencida</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<div className="grid gap-1.5">
						<Label>Filtrar por data</Label>
						<Select
							value={referenciaData}
							onValueChange={(value) =>
								setReferenciaData(value as ReferenciaData)
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="emissao">Emissão da fatura</SelectItem>
								<SelectItem value="vencimento">Vencimento</SelectItem>
								<SelectItem value="recebimento">Recebimento</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<div className="grid gap-1.5">
						<Label>De</Label>
						<Input
							type="date"
							value={dataInicio}
							onChange={(event) => setDataInicio(event.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label>Até</Label>
						<Input
							type="date"
							value={dataFim}
							onChange={(event) => setDataFim(event.target.value)}
						/>
					</div>
				</CardContent>
			</Card>
			<Card data-tutorial="contas-receber-tabela">
				<CardHeader className="pb-2">
					<CardTitle className="text-sm">Contas a receber</CardTitle>
					<CardDescription className="text-xs">
						{contas.length} conta(s) encontrada(s)
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto">
					{contas.length === 0 ? (
						<p className="py-10 text-center text-sm text-muted-foreground">
							Nenhuma conta encontrada com esses filtros.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Cliente / NF-e</TableHead>
									<TableHead>Vencimento</TableHead>
									<TableHead className="text-right">Fatura</TableHead>
									<TableHead className="text-right">Recebido</TableHead>
									<TableHead className="text-right">Abatido</TableHead>
									<TableHead className="text-right">Saldo</TableHead>
									<TableHead>Histórico</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Ações</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{contas.map((conta) => (
									<ContaLinha
										key={conta.id}
										conta={conta}
										onBaixar={() => setBaixar(conta)}
									/>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
			<BaixaDialog
				conta={baixar}
				onClose={() => setBaixar(null)}
				onSaved={carregar}
			/>
			{printMode && (
				<RelatorioImpressao
					contas={contas}
					totais={totais}
					titulo={
						printMode === 'cliente'
							? `Extrato de recebíveis — ${clienteSelecionado?.nome ?? ''}`
							: 'Lista geral de recebíveis'
					}
					filtros={{ referenciaData, dataInicio, dataFim }}
				/>
			)}
		</div>
	);
}

function ResumoCard({
	label,
	value,
	danger = false,
}: {
	label: string;
	value: number;
	danger?: boolean;
}) {
	return (
		<Card>
			<CardHeader className="pb-1">
				<CardDescription className="text-xs">{label}</CardDescription>
				<CardTitle className={`text-xl ${danger ? 'text-rose-600' : ''}`}>
					{formatCurrency(value)}
				</CardTitle>
			</CardHeader>
		</Card>
	);
}
function ContaLinha({
	conta,
	onBaixar,
}: {
	conta: Conta;
	onBaixar: () => void;
}) {
	const restante = saldo(conta);
	const vencida = conta.vencida || conta.status === 'VENCIDA';
	const status = vencida ? 'VENCIDA' : conta.status;
	const cls =
		status === 'PAGA'
			? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
			: status === 'VENCIDA'
				? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
				: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
	const historico = conta.liquidacoes?.length ? (
		<details className="min-w-44 text-xs">
			<summary className="cursor-pointer text-primary">
				{conta.liquidacoes.length} lançamento(s)
				{temHistoricoLegado(conta) ? ' + legado' : ''}
			</summary>
			<ul className="mt-1.5 space-y-1 text-muted-foreground">
				{conta.liquidacoes.map((liquidacao) => (
					<li key={liquidacao.id}>
						<span className="font-medium text-foreground">
							{fmtDate(liquidacao.data)} ·{' '}
							{liquidacao.tipo === 'ABATIMENTO'
								? 'Abatimento'
								: FORMA_LABEL[liquidacao.formaPagamento ?? 'PIX']}
						</span>
						<br />
						{formatCurrency(Number(liquidacao.valor))}
						{liquidacao.observacao ? ` — ${liquidacao.observacao}` : ''}
					</li>
				))}
				{temHistoricoLegado(conta) && (
					<li className="border-t pt-1.5">{descricaoHistoricoLegado(conta)}</li>
				)}
			</ul>
		</details>
	) : temHistoricoLegado(conta) ? (
		<span className="text-xs text-muted-foreground">
			{descricaoHistoricoLegado(conta)}
		</span>
	) : (
		<span className="text-xs text-muted-foreground">Sem lançamentos</span>
	);
	return (
		<TableRow>
			<TableCell>
				<p className="font-medium">{conta.fatura?.cliente?.nome ?? '—'}</p>
				<p className="text-xs text-muted-foreground">
					NF-e {conta.fatura?.numeroNfe ?? '—'}
				</p>
			</TableCell>
			<TableCell>{fmtDate(conta.vencimento)}</TableCell>
			<TableCell className="text-right">
				{formatCurrency(Number(conta.valor))}
			</TableCell>
			<TableCell className="text-right">
				{formatCurrency(Number(conta.valorPago))}
			</TableCell>
			<TableCell className="text-right">
				{formatCurrency(Number(conta.valorAbatido ?? 0))}
			</TableCell>
			<TableCell className="text-right font-medium">
				{formatCurrency(restante)}
			</TableCell>
			<TableCell>{historico}</TableCell>
			<TableCell>
				<Badge className={`border-none ${cls}`}>{STATUS_LABEL[status]}</Badge>
			</TableCell>
			<TableCell className="text-right">
				{status !== 'PAGA' && (
					<Button
						size="sm"
						variant="outline"
						onClick={onBaixar}
						data-tutorial="contas-receber-baixar"
					>
						Registrar
					</Button>
				)}
			</TableCell>
		</TableRow>
	);
}
function descricaoHistoricoImpressao(conta: Conta) {
	const eventos = (conta.liquidacoes ?? []).map(
		(liquidacao) =>
			`${fmtDate(liquidacao.data)}: ${liquidacao.tipo === 'ABATIMENTO' ? 'Abatimento' : FORMA_LABEL[liquidacao.formaPagamento ?? 'PIX']} ${formatCurrency(Number(liquidacao.valor))}`,
	);
	if (temHistoricoLegado(conta)) eventos.push(descricaoHistoricoLegado(conta));
	return eventos.join('; ') || '—';
}
function RelatorioImpressao({
	contas,
	totais,
	titulo,
	filtros,
}: {
	contas: Conta[];
	totais: { aberto: number; vencido: number };
	titulo: string;
	filtros: {
		referenciaData: ReferenciaData;
		dataInicio: string;
		dataFim: string;
	};
}) {
	const periodo =
		filtros.dataInicio || filtros.dataFim
			? `${fmtDate(filtros.dataInicio)} a ${fmtDate(filtros.dataFim)}`
			: 'Todo o período';
	return (
		<section className="print-only">
			<h1>{titulo}</h1>
			<p>
				Gerado em {new Date().toLocaleDateString('pt-BR')} · referência:{' '}
				{filtros.referenciaData} · período: {periodo}
			</p>
			<p>
				A receber: {formatCurrency(totais.aberto)} · Vencido:{' '}
				{formatCurrency(totais.vencido)}
			</p>
			<table>
				<thead>
					<tr>
						<th>Cliente</th>
						<th>NF-e</th>
						<th>Emissão</th>
						<th>Vencimento</th>
						<th>Fatura</th>
						<th>Recebido</th>
						<th>Abatido</th>
						<th>Saldo</th>
						<th>Liquidações</th>
					</tr>
				</thead>
				<tbody>
					{contas.map((conta) => (
						<tr key={conta.id}>
							<td>{conta.fatura?.cliente?.nome ?? '—'}</td>
							<td>{conta.fatura?.numeroNfe ?? '—'}</td>
							<td>{fmtDate(conta.fatura?.dataEmissao)}</td>
							<td>{fmtDate(conta.vencimento)}</td>
							<td>{formatCurrency(Number(conta.valor))}</td>
							<td>{formatCurrency(Number(conta.valorPago))}</td>
							<td>{formatCurrency(Number(conta.valorAbatido ?? 0))}</td>
							<td>{formatCurrency(saldo(conta))}</td>
							<td>{descricaoHistoricoImpressao(conta)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}
