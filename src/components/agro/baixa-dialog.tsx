'use client';

import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency } from '@/lib/utils';

export type TipoLiquidacao = 'PAGAMENTO' | 'ABATIMENTO';
export type FormaPagamento =
	| 'DINHEIRO'
	| 'CHEQUE'
	| 'DEPOSITO'
	| 'CARTAO'
	| 'PIX';

/** Campos mínimos que o dialog de baixa precisa de uma conta a receber. */
export interface ContaBaixa {
	id: string;
	valor: string | number;
	valorPago: string | number;
	valorAbatido?: string | number;
	fatura?: { cliente?: { nome: string } | null } | null;
}

export const FORMA_LABEL: Record<FormaPagamento, string> = {
	DINHEIRO: 'Dinheiro',
	CHEQUE: 'Cheque',
	DEPOSITO: 'Depósito',
	CARTAO: 'Cartão',
	PIX: 'PIX',
};

const today = () => new Date().toISOString().slice(0, 10);
export const saldoConta = (conta: ContaBaixa) =>
	Math.max(
		0,
		Number(conta.valor) -
			Number(conta.valorPago) -
			Number(conta.valorAbatido ?? 0),
	);

/**
 * Dialog de baixa (recebimento/abatimento) de uma conta a receber. Append-only
 * e idempotente no backend (`POST /api/contas-receber/:id/baixar`).
 * Compartilhado por Contas a Receber e pelo detalhe do cliente.
 */
export function BaixaDialog({
	conta,
	onClose,
	onSaved,
}: {
	conta: ContaBaixa | null;
	onClose: () => void;
	onSaved: () => void;
}) {
	const restante = conta ? saldoConta(conta) : 0;
	const [valor, setValor] = useState('');
	const [tipo, setTipo] = useState<TipoLiquidacao>('PAGAMENTO');
	const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX');
	const [data, setData] = useState(today);
	const [observacao, setObservacao] = useState('');
	const [chaveIdempotencia, setChaveIdempotencia] = useState('');
	const [saving, setSaving] = useState(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: reinicia ao trocar de conta
	useEffect(() => {
		setValor(conta ? String(restante) : '');
		setTipo('PAGAMENTO');
		setFormaPagamento('PIX');
		setData(today());
		setObservacao('');
		setChaveIdempotencia(conta ? crypto.randomUUID() : '');
	}, [conta?.id, restante]);

	const salvar = async () => {
		if (!conta) return;
		const valorNumerico = Number(valor);
		if (!valorNumerico || valorNumerico <= 0)
			return toast.error('Informe um valor válido');
		if (valorNumerico > restante)
			return toast.error('O valor não pode ser maior que o saldo restante');
		setSaving(true);
		try {
			const res = await fetch(`/api/contas-receber/${conta.id}/baixar`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					valor: valorNumerico,
					tipo,
					formaPagamento: tipo === 'PAGAMENTO' ? formaPagamento : undefined,
					data,
					observacao: observacao || undefined,
					chaveIdempotencia,
				}),
			});
			if (!res.ok) {
				const error = await res.json().catch(() => ({}));
				toast.error(error.error || 'Erro ao registrar liquidação');
				return;
			}
			toast.success(
				tipo === 'ABATIMENTO'
					? 'Abatimento registrado'
					: 'Pagamento registrado',
			);
			onClose();
			onSaved();
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={!!conta} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-[430px]">
				<DialogHeader>
					<DialogTitle>Registrar liquidação</DialogTitle>
					<DialogDescription>
						{conta?.fatura?.cliente?.nome} — saldo restante{' '}
						{formatCurrency(restante)}
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3">
					<div className="grid gap-1.5">
						<Label>Tipo</Label>
						<Select
							value={tipo}
							onValueChange={(value) => setTipo(value as TipoLiquidacao)}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="PAGAMENTO">Recebimento</SelectItem>
								<SelectItem value="ABATIMENTO">Bônus / abatimento</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<div className="grid gap-1.5">
						<Label>
							{tipo === 'ABATIMENTO' ? 'Valor do abatimento' : 'Valor recebido'}
						</Label>
						<Input
							type="number"
							min={0.01}
							max={restante}
							step="0.01"
							value={valor}
							onChange={(event) => setValor(event.target.value)}
						/>
					</div>
					{tipo === 'PAGAMENTO' && (
						<div className="grid gap-1.5">
							<Label>Forma de pagamento</Label>
							<Select
								value={formaPagamento}
								onValueChange={(value) =>
									setFormaPagamento(value as FormaPagamento)
								}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(FORMA_LABEL).map(([value, label]) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}
					<div className="grid gap-1.5">
						<Label>Data da liquidação</Label>
						<Input
							type="date"
							value={data}
							onChange={(event) => setData(event.target.value)}
						/>
					</div>
					<div className="grid gap-1.5">
						<Label>Observação (opcional)</Label>
						<Textarea
							value={observacao}
							onChange={(event) => setObservacao(event.target.value)}
							placeholder={
								tipo === 'ABATIMENTO'
									? 'Motivo do bônus ou desconto'
									: 'Referência, banco ou outra observação'
							}
						/>
					</div>
				</div>
				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						Cancelar
					</Button>
					<Button onClick={salvar} disabled={saving}>
						{saving ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Registrar'
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
