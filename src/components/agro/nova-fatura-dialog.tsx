'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2, Receipt } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { formatCurrency } from '@/lib/utils';

export interface ClienteOpt {
	id: string;
	nome: string;
}

interface VendaElegivel {
	id: string;
	dataSaida: string;
	valorEstimado: string | number;
	localVenda?: string | null;
	itemCount?: number | null;
}

const fmtDate = (s?: string | null) =>
	s ? new Date(s).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

/**
 * Dialog "Nova fatura" compartilhado por Faturamento e pelo detalhe do cliente.
 * Passe `clienteFixo` para travar o cliente (fluxo dentro do cliente); sem ele,
 * mostra o seletor de cliente (fluxo da aba Faturamento).
 */
export function NovaFaturaDialog({
	open,
	onOpenChange,
	clientes,
	clienteFixo,
	onSaved,
}: {
	open: boolean;
	onOpenChange: (o: boolean) => void;
	clientes?: ClienteOpt[];
	clienteFixo?: ClienteOpt;
	onSaved: (faturaId?: string) => void;
}) {
	const [clienteId, setClienteId] = useState(clienteFixo?.id ?? '');
	const [inicio, setInicio] = useState('');
	const [fim, setFim] = useState('');
	const [vendaIds, setVendaIds] = useState<string[]>([]);
	const [saving, setSaving] = useState(false);

	const vendasElegiveisQuery = useQuery<VendaElegivel[]>({
		queryKey: ['agro', 'faturas', 'vendas-elegiveis', clienteId, inicio, fim],
		enabled: Boolean(clienteId) && open,
		queryFn: async () => {
			const params = new URLSearchParams({ clienteId });
			if (inicio) params.set('periodoInicio', inicio);
			if (fim) params.set('periodoFim', fim);
			const res = await fetch(`/api/faturas/vendas-elegiveis?${params}`);
			if (!res.ok) {
				const error = await res.json().catch(() => ({}));
				throw new Error(error.error || 'Não foi possível carregar as vendas');
			}
			const result = await res.json();
			return (result.itens ?? result) as VendaElegivel[];
		},
	});
	const vendasElegiveis = vendasElegiveisQuery.data ?? [];

	// biome-ignore lint/correctness/useExhaustiveDependencies: reset ao trocar filtros
	useEffect(() => {
		setVendaIds([]);
	}, [clienteId, inicio, fim]);

	useEffect(() => {
		if (!open) return;
		if (clienteFixo) {
			setClienteId(clienteFixo.id);
			return;
		}
		const clienteInicial = window.sessionStorage.getItem(
			'agro-faturas-cliente',
		);
		if (clienteInicial) {
			setClienteId(clienteInicial);
			window.sessionStorage.removeItem('agro-faturas-cliente');
		}
	}, [open, clienteFixo]);

	const toggleVenda = (id: string, checked: boolean | 'indeterminate') => {
		setVendaIds((previous) =>
			checked
				? [...previous, id]
				: previous.filter((vendaId) => vendaId !== id),
		);
	};

	const valorSelecionado = useMemo(
		() =>
			vendasElegiveis
				.filter((venda) => vendaIds.includes(venda.id))
				.reduce((total, venda) => total + Number(venda.valorEstimado), 0),
		[vendasElegiveis, vendaIds],
	);

	const salvar = async () => {
		if (!clienteId) {
			toast.error('Selecione o cliente');
			return;
		}
		if (vendaIds.length === 0) {
			toast.error('Selecione ao menos uma venda despachada');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch('/api/faturas', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					clienteId,
					periodoInicio: inicio || undefined,
					periodoFim: fim || undefined,
					vendaIds,
				}),
			});
			if (res.ok) {
				const nova = await res.json().catch(() => ({}));
				toast.success('Fatura aberta com as vendas selecionadas');
				if (!clienteFixo) setClienteId('');
				setInicio('');
				setFim('');
				setVendaIds([]);
				onOpenChange(false);
				onSaved(nova?.id);
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao abrir fatura');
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
						<Receipt className="h-5 w-5 text-emerald-600" />
						{clienteFixo ? `Faturar — ${clienteFixo.nome}` : 'Nova fatura'}
					</DialogTitle>
					<DialogDescription>
						Selecione explicitamente as vendas DESPACHADAS ainda não faturadas.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					{!clienteFixo && (
						<div className="grid gap-1.5">
							<Label>Cliente</Label>
							<Select value={clienteId} onValueChange={setClienteId}>
								<SelectTrigger>
									<SelectValue placeholder="Selecione o cliente" />
								</SelectTrigger>
								<SelectContent>
									{(clientes ?? []).map((c) => (
										<SelectItem key={c.id} value={c.id}>
											{c.nome}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}
					<div className="grid grid-cols-2 gap-3">
						<div className="grid gap-1.5">
							<Label>Início (opcional)</Label>
							<Input
								type="date"
								value={inicio}
								onChange={(e) => setInicio(e.target.value)}
							/>
						</div>
						<div className="grid gap-1.5">
							<Label>Fim (opcional)</Label>
							<Input
								type="date"
								value={fim}
								onChange={(e) => setFim(e.target.value)}
							/>
						</div>
					</div>
					{clienteId && (
						<div className="grid gap-2 rounded-lg border p-3">
							<div className="flex items-center justify-between gap-2">
								<div>
									<Label>Vendas elegíveis</Label>
									<p className="text-xs text-muted-foreground">
										{vendaIds.length} selecionada(s) ·{' '}
										{formatCurrency(valorSelecionado)}
									</p>
								</div>
								{vendasElegiveis.length > 0 &&
									!vendasElegiveisQuery.isLoading && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() =>
												setVendaIds(
													vendaIds.length === vendasElegiveis.length
														? []
														: vendasElegiveis.map((venda) => venda.id),
												)
											}
										>
											{vendaIds.length === vendasElegiveis.length
												? 'Limpar'
												: 'Selecionar todas'}
										</Button>
									)}
							</div>
							{vendasElegiveisQuery.isLoading ? (
								<div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
									<Loader2 className="h-4 w-4 animate-spin" /> Carregando vendas
									elegíveis...
								</div>
							) : vendasElegiveisQuery.isError ? (
								<p className="py-3 text-sm text-destructive">
									Não foi possível carregar as vendas. Ajuste o período ou tente
									novamente.
								</p>
							) : vendasElegiveis.length === 0 ? (
								<p className="py-3 text-sm text-muted-foreground">
									Não há vendas despachadas pendentes neste período.
								</p>
							) : (
								<div className="max-h-52 divide-y overflow-y-auto rounded-md border">
									{vendasElegiveis.map((venda) => (
										<button
											type="button"
											key={venda.id}
											className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50"
											onClick={() =>
												toggleVenda(venda.id, !vendaIds.includes(venda.id))
											}
										>
											<Checkbox
												checked={vendaIds.includes(venda.id)}
												onCheckedChange={(checked) =>
													toggleVenda(venda.id, checked)
												}
												onClick={(event) => event.stopPropagation()}
												aria-label={`Selecionar venda de ${fmtDate(venda.dataSaida)}`}
											/>
											<div className="min-w-0 flex-1">
												<p className="text-sm font-medium">
													Saída em {fmtDate(venda.dataSaida)}
												</p>
												<p className="text-xs text-muted-foreground">
													{venda.localVenda || 'Sem local informado'}
													{venda.itemCount != null
														? ` · ${venda.itemCount} item(ns)`
														: ''}
												</p>
											</div>
											<span className="text-sm font-medium">
												{formatCurrency(Number(venda.valorEstimado))}
											</span>
										</button>
									))}
								</div>
							)}
						</div>
					)}
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancelar
					</Button>
					<Button
						onClick={salvar}
						disabled={saving || !clienteId || vendaIds.length === 0}
						className="bg-emerald-600 hover:bg-emerald-700"
					>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Abrir fatura'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
