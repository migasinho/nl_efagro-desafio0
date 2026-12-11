'use client';

import { Ban, Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';

const MOTIVO_MIN = 15;

/** Botão + confirmação para cancelar uma NF-e autorizada (pede o motivo). */
export function CancelarNfeButton({
	nfeId,
	numero,
	serie,
	onCancelada,
}: {
	nfeId: string;
	numero: number;
	serie: number;
	onCancelada: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [motivo, setMotivo] = useState('');
	const [enviando, setEnviando] = useState(false);
	const motivoOk = motivo.trim().length >= MOTIVO_MIN;

	const cancelar = async () => {
		setEnviando(true);
		try {
			const res = await fetch(
				`/api/gerencia-system/fiscal/nfes-emitidas/${nfeId}/cancelar`,
				{
					method: 'POST',
					credentials: 'include',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ motivo: motivo.trim() }),
				},
			);
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(data.error || 'Não foi possível cancelar a NFe');
				return;
			}
			toast.success('Cancelamento solicitado. Atualizando o status…');
			setOpen(false);
			setMotivo('');
			onCancelada();
		} finally {
			setEnviando(false);
		}
	};

	return (
		<>
			<Button
				type="button"
				variant="outline"
				size="sm"
				className="text-rose-700"
				onClick={() => setOpen(true)}
			>
				<Ban className="mr-1 h-3.5 w-3.5" />
				Cancelar
			</Button>
			<Dialog open={open} onOpenChange={(o) => !enviando && setOpen(o)}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>
							Cancelar NFe {numero} / série {serie}
						</DialogTitle>
						<DialogDescription>
							O cancelamento é enviado à SEFAZ e não pode ser desfeito. Só é
							permitido dentro do prazo legal após a autorização.
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-1">
						<Textarea
							value={motivo}
							onChange={(e) => setMotivo(e.target.value)}
							maxLength={255}
							placeholder="Motivo do cancelamento (mínimo 15 caracteres)"
						/>
						<p className="text-xs text-muted-foreground">
							{motivo.trim().length}/{MOTIVO_MIN} caracteres mínimos
						</p>
					</div>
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
							variant="destructive"
							disabled={!motivoOk || enviando}
							onClick={cancelar}
						>
							{enviando ? (
								<Loader2 className="mr-1 h-4 w-4 animate-spin" />
							) : null}
							Cancelar NFe
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
