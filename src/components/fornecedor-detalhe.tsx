'use client';

import {
	ArrowLeft,
	Building2,
	DollarSign,
	FileText,
	HandCoins,
	Loader2,
	Package,
	Pencil,
	Plus,
	Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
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
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { InfoCard } from '@/components/ui/info-card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------
type LoteStatus =
	| 'RECEBIDO'
	| 'EM_BENEFICIAMENTO'
	| 'BENEFICIADO'
	| 'ENCERRADO';

interface Lote {
	id: string;
	codigo: string | null;
	status: LoteStatus;
	dataRecebimento: string;
	qtdCaixasRecebidas: string | number;
	precoCaixa?: string | number | null;
	caixasBeneficiadas: string | number;
	kgBrutoEstimado: string | number;
	kgBeneficiadoTotal: string | number;
	kgMermaTotal: string | number;
	produto?: { nome: string; unidadeVenda: string };
}

interface Pagamento {
	id: string;
	valor: string | number;
	dataPagamento: string;
	metodo: string | null;
	observacoes: string | null;
}

interface Fornecedor {
	id: string;
	nome: string;
	documento: string | null;
	ativo: boolean;
	createdAt: string;
	lotes?: Lote[];
	pagamentos?: Pagamento[];
}

const METODOS = ['PIX', 'Dinheiro', 'Transferência', 'Boleto', 'Cartão'];

// ---------------------------------------------------------------------------
// Helpers de formatação
// ---------------------------------------------------------------------------
const fmt = (v: string | number | null | undefined, dec = 0) => {
	if (v == null) return '—';
	return Number(v).toLocaleString('pt-BR', {
		minimumFractionDigits: dec,
		maximumFractionDigits: dec,
	});
};

const fmtDate = (s?: string) =>
	s ? new Date(s).toLocaleDateString('pt-BR') : '—';

const LOTE_STATUS_META: Record<LoteStatus, string> = {
	RECEBIDO: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
	EM_BENEFICIAMENTO:
		'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
	BENEFICIADO:
		'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
	ENCERRADO:
		'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const LOTE_STATUS_LABEL: Record<LoteStatus, string> = {
	RECEBIDO: 'Recebido',
	EM_BENEFICIAMENTO: 'Em beneficiamento',
	BENEFICIADO: 'Beneficiado',
	ENCERRADO: 'Encerrado',
};

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export function FornecedorDetalhe({
	fornecedorId,
	onVoltar,
	onAlterado,
}: {
	fornecedorId: string;
	onVoltar: () => void;
	onAlterado?: () => void;
}) {
	const [fornecedor, setFornecedor] = useState<Fornecedor | null>(null);
	const [loading, setLoading] = useState(true);
	const [editOpen, setEditOpen] = useState(false);
	const [pagOpen, setPagOpen] = useState(false);

	const carregar = useCallback(async () => {
		setLoading(true);
		try {
			const res = await fetch(`/api/fornecedores/${fornecedorId}?with=full`);
			if (res.ok) {
				const data = await res.json();
				setFornecedor(data);
			} else {
				toast.error('Erro ao carregar fornecedor');
			}
		} finally {
			setLoading(false);
		}
	}, [fornecedorId]);

	useEffect(() => {
		carregar();
	}, [carregar]);

	const excluir = async () => {
		if (!fornecedor) return;
		if (
			!window.confirm(
				`Inativar o fornecedor "${fornecedor.nome}"? Ele não aparecerá mais nas listagens, mas o histórico será preservado.`,
			)
		)
			return;
		const res = await fetch(`/api/fornecedores/${fornecedor.id}`, {
			method: 'DELETE',
		});
		if (res.ok) {
			toast.success('Fornecedor inativado');
			onAlterado?.();
			onVoltar();
		} else {
			toast.error('Erro ao inativar fornecedor');
		}
	};

	if (loading || !fornecedor) {
		return (
			<div className="flex flex-1 items-center justify-center p-8">
				<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const lotes = fornecedor.lotes ?? [];
	const lotesAtivos = lotes.filter((l) => l.status !== 'ENCERRADO').length;

	// totais de rendimento do fornecedor (soma dos acumuladores dos lotes dele)
	const totais = lotes.reduce(
		(acc, l) => {
			acc.bruto += Number(l.kgBrutoEstimado) || 0;
			acc.benef += Number(l.kgBeneficiadoTotal) || 0;
			acc.merma += Number(l.kgMermaTotal) || 0;
			// valor comprado = preço da caixa × caixas (só lotes com preço)
			if (l.precoCaixa != null) {
				acc.comprado += Number(l.precoCaixa) * Number(l.qtdCaixasRecebidas);
			}
			return acc;
		},
		{ bruto: 0, benef: 0, merma: 0, comprado: 0 },
	);
	// rendimento % = kg beneficiado / kg bruto (só faz sentido no que já foi processado)
	const rendPct = (bruto: number, benef: number) =>
		bruto > 0 ? (benef / bruto) * 100 : null;

	// contas a pagar: total comprado − total pago = saldo devedor
	const pagamentos = fornecedor.pagamentos ?? [];
	const totalPago = pagamentos.reduce((a, p) => a + Number(p.valor), 0);
	const saldoAPagar = Math.max(0, totais.comprado - totalPago);

	return (
		<div className="flex flex-1 flex-col gap-5">
			{/* Header */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						size="icon"
						className="h-9 w-9 shrink-0"
						onClick={onVoltar}
					>
						<ArrowLeft className="h-4 w-4" />
					</Button>
					<div>
						<div className="flex items-center gap-2">
							<h2 className="text-xl font-bold tracking-tight">
								{fornecedor.nome}
							</h2>
							<Badge
								className={`border-none ${
									fornecedor.ativo
										? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
										: 'bg-zinc-200 text-zinc-600'
								}`}
							>
								{fornecedor.ativo ? 'Ativo' : 'Inativo'}
							</Badge>
						</div>
						<p className="text-xs text-muted-foreground">
							Cadastrado em {fmtDate(fornecedor.createdAt)}
						</p>
					</div>
				</div>
				<div className="flex gap-2">
					<Button
						variant="outline"
						className="gap-2"
						onClick={() => setEditOpen(true)}
					>
						<Pencil className="h-4 w-4" /> Editar
					</Button>
					<Button
						variant="outline"
						className="gap-2 text-rose-600 hover:text-rose-700"
						onClick={excluir}
					>
						<Trash2 className="h-4 w-4" /> Excluir
					</Button>
				</div>
			</div>

			{/* InfoCards */}
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<InfoCard
					icon={FileText}
					label="Documento"
					value={fornecedor.documento ?? '—'}
				/>
				<InfoCard
					icon={Package}
					label="Lotes"
					value={`${lotes.length} total`}
				/>
				<InfoCard
					icon={Package}
					label="Lotes em aberto"
					value={lotesAtivos}
					tone={lotesAtivos > 0 ? 'success' : 'muted'}
				/>
				<InfoCard
					icon={Building2}
					label="Status"
					value={fornecedor.ativo ? 'Ativo' : 'Inativo'}
					tone={fornecedor.ativo ? 'success' : 'muted'}
				/>
				{totais.comprado > 0 && (
					<InfoCard
						icon={DollarSign}
						label="Total comprado"
						value={formatCurrency(totais.comprado)}
					/>
				)}
				{(totais.comprado > 0 || totalPago > 0) && (
					<>
						<InfoCard
							icon={HandCoins}
							label="Total pago"
							value={formatCurrency(totalPago)}
							tone="success"
						/>
						<InfoCard
							icon={DollarSign}
							label="Saldo a pagar"
							value={formatCurrency(saldoAPagar)}
							tone={saldoAPagar > 0 ? 'danger' : 'muted'}
						/>
					</>
				)}
			</div>

			{/* Lotes vinculados */}
			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="flex items-center gap-2 text-sm">
						<Package className="h-4 w-4 text-muted-foreground" />
						Lotes vinculados
					</CardTitle>
					<CardDescription className="text-xs">
						{lotes.length} lote(s) recebido(s) deste fornecedor.
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{lotes.length === 0 ? (
						<p className="px-4 py-8 text-center text-sm text-muted-foreground">
							Nenhum lote vinculado a este fornecedor.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Código</TableHead>
									<TableHead>Produto</TableHead>
									<TableHead>Data</TableHead>
									<TableHead className="text-right">Caixas</TableHead>
									<TableHead className="text-right">kg bruto</TableHead>
									<TableHead className="text-right">kg benef.</TableHead>
									<TableHead className="text-right">kg merma</TableHead>
									<TableHead className="text-right">Rendimento</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{lotes.map((l) => (
									<TableRow key={l.id}>
										<TableCell className="font-mono text-xs">
											{l.codigo || '—'}
										</TableCell>
										<TableCell className="font-medium">
											{l.produto?.nome ?? '—'}
										</TableCell>
										<TableCell className="text-muted-foreground">
											{fmtDate(l.dataRecebimento)}
										</TableCell>
										<TableCell className="text-right">
											{fmt(l.qtdCaixasRecebidas, 0)}
										</TableCell>
										<TableCell className="text-right">
											{fmt(l.kgBrutoEstimado, 1)}
										</TableCell>
										<TableCell className="text-right text-emerald-600">
											{fmt(l.kgBeneficiadoTotal, 1)}
										</TableCell>
										<TableCell className="text-right text-rose-600">
											{fmt(l.kgMermaTotal, 1)}
										</TableCell>
										<TableCell className="text-right">
											{(() => {
												const p = rendPct(
													Number(l.kgBrutoEstimado),
													Number(l.kgBeneficiadoTotal),
												);
												return p != null ? `${fmt(p, 1)}%` : '—';
											})()}
										</TableCell>
										<TableCell>
											<Badge
												className={`border-none ${LOTE_STATUS_META[l.status]}`}
											>
												{LOTE_STATUS_LABEL[l.status]}
											</Badge>
										</TableCell>
									</TableRow>
								))}
								<TableRow className="border-t-2 font-medium hover:bg-transparent">
									<TableCell colSpan={4}>Total do fornecedor</TableCell>
									<TableCell className="text-right">
										{fmt(totais.bruto, 1)}
									</TableCell>
									<TableCell className="text-right text-emerald-600">
										{fmt(totais.benef, 1)}
									</TableCell>
									<TableCell className="text-right text-rose-600">
										{fmt(totais.merma, 1)}
									</TableCell>
									<TableCell className="text-right">
										{(() => {
											const p = rendPct(totais.bruto, totais.benef);
											return p != null ? `${fmt(p, 1)}%` : '—';
										})()}
									</TableCell>
									<TableCell />
								</TableRow>
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			{/* Pagamentos ao fornecedor (contas a pagar) */}
			<Card>
				<CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
					<div>
						<CardTitle className="flex items-center gap-2 text-sm">
							<HandCoins className="h-4 w-4 text-muted-foreground" />
							Pagamentos
						</CardTitle>
						<CardDescription className="text-xs">
							{saldoAPagar > 0
								? `Falta pagar ${formatCurrency(saldoAPagar)} deste fornecedor.`
								: totais.comprado > 0
									? 'Tudo pago com este fornecedor. ✅'
									: 'Registre os pagamentos feitos a este fornecedor.'}
						</CardDescription>
					</div>
					<Button
						size="sm"
						className="gap-1 bg-emerald-600 hover:bg-emerald-700"
						onClick={() => setPagOpen(true)}
					>
						<Plus className="h-3.5 w-3.5" /> Registrar pagamento
					</Button>
				</CardHeader>
				<CardContent className="overflow-x-auto p-0">
					{pagamentos.length === 0 ? (
						<p className="px-4 py-8 text-center text-sm text-muted-foreground">
							Nenhum pagamento registrado ainda.
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead>Data</TableHead>
									<TableHead>Método</TableHead>
									<TableHead>Observação</TableHead>
									<TableHead className="text-right">Valor</TableHead>
									<TableHead className="w-10" />
								</TableRow>
							</TableHeader>
							<TableBody>
								{pagamentos.map((p) => (
									<TableRow key={p.id}>
										<TableCell className="text-muted-foreground">
											{fmtDate(p.dataPagamento)}
										</TableCell>
										<TableCell>{p.metodo ?? '—'}</TableCell>
										<TableCell className="max-w-xs truncate text-muted-foreground">
											{p.observacoes ?? '—'}
										</TableCell>
										<TableCell className="text-right font-medium text-emerald-600">
											{formatCurrency(Number(p.valor))}
										</TableCell>
										<TableCell className="text-right">
											<Button
												size="icon"
												variant="ghost"
												className="h-7 w-7 text-muted-foreground hover:text-rose-600"
												title="Excluir pagamento"
												onClick={async () => {
													if (!window.confirm('Excluir este pagamento?'))
														return;
													const res = await fetch(
														`/api/fornecedores/${fornecedor.id}/pagamentos/${p.id}`,
														{ method: 'DELETE' },
													);
													if (res.ok) {
														toast.success('Pagamento excluído');
														carregar();
													} else {
														toast.error('Erro ao excluir pagamento');
													}
												}}
											>
												<Trash2 className="h-3.5 w-3.5" />
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<FornecedorEditDialog
				open={editOpen}
				onOpenChange={setEditOpen}
				fornecedor={fornecedor}
				onSaved={(updated) => {
					setFornecedor(updated);
					onAlterado?.();
				}}
			/>
			<PagamentoDialog
				open={pagOpen}
				onOpenChange={setPagOpen}
				fornecedorId={fornecedor.id}
				saldoAPagar={saldoAPagar}
				onSaved={carregar}
			/>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Dialog de registrar pagamento
// ---------------------------------------------------------------------------
export function PagamentoDialog({
	open,
	onOpenChange,
	fornecedorId,
	saldoAPagar,
	onSaved,
	loteId,
	titulo,
}: {
	loteId?: string;
	titulo?: string;
	open: boolean;
	onOpenChange: (o: boolean) => void;
	fornecedorId: string;
	saldoAPagar: number;
	onSaved: () => void;
}) {
	const [valor, setValor] = useState('');
	const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
	const [metodo, setMetodo] = useState('');
	const [observacoes, setObservacoes] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (open) {
			setValor('');
			setData(new Date().toISOString().slice(0, 10));
			setMetodo('');
			setObservacoes('');
		}
	}, [open]);

	const salvar = async () => {
		const v = Number(valor);
		if (!v || v <= 0) {
			toast.error('Informe o valor pago');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch(`/api/fornecedores/${fornecedorId}/pagamentos`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					loteId: loteId ?? null,
					valor: v,
					dataPagamento: new Date(`${data}T12:00:00`).toISOString(),
					metodo: metodo || null,
					observacoes: observacoes || null,
				}),
			});
			if (res.ok) {
				toast.success('Pagamento registrado');
				onOpenChange(false);
				onSaved();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao registrar pagamento');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<HandCoins className="h-5 w-5 text-emerald-600" />
						{titulo ?? 'Registrar pagamento'}
					</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Valor pago (R$)</Label>
							<Input
								type="number"
								min={0}
								step="0.01"
								placeholder="ex.: 4000,00"
								value={valor}
								onChange={(e) => setValor(e.target.value)}
							/>
							{saldoAPagar > 0 && (
								<button
									type="button"
									className="text-left text-[11px] text-emerald-600 hover:underline"
									onClick={() => setValor(String(saldoAPagar))}
								>
									Pagar o saldo total ({formatCurrency(saldoAPagar)})
								</button>
							)}
						</div>
						<div className="grid gap-1.5">
							<Label>Data do pagamento</Label>
							<Input
								type="date"
								value={data}
								onChange={(e) => setData(e.target.value)}
							/>
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label>Método (opcional)</Label>
						<Input
							list="metodos-pagamento"
							placeholder="PIX, Dinheiro…"
							value={metodo}
							onChange={(e) => setMetodo(e.target.value)}
						/>
						<datalist id="metodos-pagamento">
							{METODOS.map((m) => (
								<option key={m} value={m} />
							))}
						</datalist>
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Input
							value={observacoes}
							onChange={(e) => setObservacoes(e.target.value)}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ---------------------------------------------------------------------------
// Dialog de edição
// ---------------------------------------------------------------------------
function FornecedorEditDialog({
	open,
	onOpenChange,
	fornecedor,
	onSaved,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	fornecedor: Fornecedor;
	onSaved: (f: Fornecedor) => void;
}) {
	const [nome, setNome] = useState(fornecedor.nome);
	const [documento, setDocumento] = useState(fornecedor.documento ?? '');
	const [ativo, setAtivo] = useState(fornecedor.ativo);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (open) {
			setNome(fornecedor.nome);
			setDocumento(fornecedor.documento ?? '');
			setAtivo(fornecedor.ativo);
		}
	}, [open, fornecedor]);

	const salvar = async () => {
		if (!nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch(`/api/fornecedores/${fornecedor.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome,
					documento: documento || null,
					ativo,
				}),
			});
			if (res.ok) {
				const updated = await res.json();
				toast.success('Fornecedor atualizado');
				onOpenChange(false);
				onSaved(updated);
			} else {
				toast.error('Erro ao atualizar fornecedor');
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Editar fornecedor</DialogTitle>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Nome</Label>
						<Input value={nome} onChange={(e) => setNome(e.target.value)} />
					</div>
					<div className="grid gap-1.5">
						<Label>Documento (opcional)</Label>
						<Input
							value={documento}
							onChange={(e) => setDocumento(e.target.value)}
						/>
					</div>
					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={ativo}
							onChange={(e) => setAtivo(e.target.checked)}
							className="h-4 w-4"
						/>
						Ativo
					</label>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving}>
						{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
