'use client';

import { Loader2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/utils';

interface ItemOriginal {
	indice: number;
	descricao: string;
	unidadeMedida: string;
	quantidade: number;
	valorUnitario: number;
	cfop: string;
	cfopDevolucao: string | null;
}

interface Anterior {
	numero: number;
	serie: number;
	status: string;
	valorTotal: number | null;
}

const MOTIVO_MIN = 15;

/** Emite a NF-e de devolução (entrada) de uma NF-e de saída autorizada. */
export function DevolverNfeButton({
	nfeId,
	numero,
	serie,
	onDevolvida,
}: {
	nfeId: string;
	numero: number;
	serie: number;
	onDevolvida: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [carregando, setCarregando] = useState(false);
	const [enviando, setEnviando] = useState(false);
	const [itens, setItens] = useState<ItemOriginal[]>([]);
	const [anteriores, setAnteriores] = useState<Anterior[]>([]);
	const [quantidades, setQuantidades] = useState<Record<number, string>>({});
	const [motivo, setMotivo] = useState('');
	const url = `/api/gerencia-system/fiscal/nfes-emitidas/${nfeId}/devolucao`;

	const abrir = async () => {
		setOpen(true);
		setCarregando(true);
		try {
			const res = await fetch(url, { credentials: 'include' });
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(data.error || 'Não foi possível carregar a nota');
				setOpen(false);
				return;
			}
			setItens(data.itens ?? []);
			setAnteriores(data.devolucoesAnteriores ?? []);
			setQuantidades({});
		} finally {
			setCarregando(false);
		}
	};

	const selecionados = itens
		.map((i) => ({
			indice: i.indice,
			quantidade: Number(quantidades[i.indice] || 0),
			item: i,
		}))
		.filter((s) => s.quantidade > 0);
	const total = selecionados.reduce(
		(soma, s) => soma + s.quantidade * s.item.valorUnitario,
		0,
	);
	const excede = selecionados.some(
		(s) => s.quantidade > s.item.quantidade + 1e-9,
	);
	const semCfop = selecionados.some((s) => !s.item.cfopDevolucao);
	const podeEnviar =
		selecionados.length > 0 &&
		!excede &&
		!semCfop &&
		motivo.trim().length >= MOTIVO_MIN;

	const devolver = async () => {
		setEnviando(true);
		try {
			const res = await fetch(url, {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					motivo: motivo.trim(),
					itens: selecionados.map((s) => ({
						indice: s.indice,
						quantidade: s.quantidade,
					})),
				}),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(data.error || 'Não foi possível emitir a devolução', {
					duration: 15000,
				});
				onDevolvida();
				return;
			}
			toast.success(
				data.status === 'autorizada'
					? `Devolução ${data.numero ?? ''} autorizada pela SEFAZ`
					: 'Devolução enviada; ainda em processamento na SEFAZ',
			);
			setOpen(false);
			setMotivo('');
			onDevolvida();
		} finally {
			setEnviando(false);
		}
	};

	return (
		<>
			<Button type="button" variant="outline" size="sm" onClick={abrir}>
				<Undo2 className="mr-1 h-3.5 w-3.5" />
				Devolução
			</Button>
			<Dialog open={open} onOpenChange={(o) => !enviando && setOpen(o)}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>
							Devolução da NFe {numero} / série {serie}
						</DialogTitle>
						<DialogDescription>
							Emite uma NF-e de entrada de devolução referenciando esta nota.
							Informe a quantidade de cada item devolvido.
						</DialogDescription>
					</DialogHeader>
					{carregando ? (
						<div className="flex justify-center py-10">
							<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
						</div>
					) : (
						<div className="space-y-3">
							{anteriores.length > 0 ? (
								<p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
									Já existem devoluções desta nota:{' '}
									{anteriores
										.map(
											(a) =>
												`nº ${a.numero} (${a.status}${a.valorTotal != null ? `, ${formatCurrency(a.valorTotal)}` : ''})`,
										)
										.join('; ')}
									. O sistema não soma as quantidades já devolvidas: confira
									antes.
								</p>
							) : null}
							<div className="space-y-2">
								{itens.map((i) => (
									<div
										key={i.indice}
										className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
									>
										<div className="min-w-0">
											<p className="truncate font-medium">{i.descricao}</p>
											<p className="text-xs text-muted-foreground">
												Vendido: {i.quantidade} {i.unidadeMedida} ·{' '}
												{formatCurrency(i.valorUnitario)}/un · CFOP {i.cfop}
												{i.cfopDevolucao
													? ` → ${i.cfopDevolucao}`
													: ' (sem CFOP de devolução conhecido)'}
											</p>
										</div>
										<Input
											type="number"
											min={0}
											max={i.quantidade}
											step="any"
											placeholder="0"
											disabled={!i.cfopDevolucao}
											value={quantidades[i.indice] ?? ''}
											onChange={(e) =>
												setQuantidades((q) => ({
													...q,
													[i.indice]: e.target.value,
												}))
											}
											className="w-28"
										/>
									</div>
								))}
							</div>
							<Textarea
								value={motivo}
								onChange={(e) => setMotivo(e.target.value)}
								maxLength={255}
								placeholder="Motivo da devolução (mínimo 15 caracteres)"
							/>
							<p className="text-xs text-muted-foreground">
								{motivo.trim().length}/{MOTIVO_MIN} caracteres mínimos · Total
								da devolução: {formatCurrency(total)}
							</p>
							{excede ? (
								<p className="text-xs text-rose-600">
									Há quantidade maior que a vendida.
								</p>
							) : null}
						</div>
					)}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={enviando}
							onClick={() => setOpen(false)}
						>
							Voltar
						</Button>
						<Button
							type="button"
							disabled={!podeEnviar || enviando}
							onClick={devolver}
						>
							{enviando ? (
								<Loader2 className="mr-1 h-4 w-4 animate-spin" />
							) : null}
							Emitir devolução
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
