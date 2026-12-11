'use client';

import { Hash, Loader2, RefreshCw } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';

interface InutilizacaoItem {
	id: string;
	idEnotas: string | null;
	serie: number;
	numeroInicial: number;
	numeroFinal: number;
	justificativa: string;
	status: string;
	protocolo: string | null;
	xmlUrl: string | null;
	ano: number;
	dataEvento: string | null;
	createdAt: string;
}

export function NfeInutilizacao({ serieAtual }: { serieAtual?: number }) {
	const [lista, setLista] = useState<InutilizacaoItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [serie, setSerie] = useState(serieAtual ?? 1);
	const [numeroInicial, setNumeroInicial] = useState('');
	const [numeroFinal, setNumeroFinal] = useState('');
	const [justificativa, setJustificativa] = useState('');

	const carregar = useCallback(async () => {
		setLoading(true);
		try {
			const res = await fetch('/api/gerencia-system/fiscal/inutilizacao', {
				credentials: 'include',
			});
			if (res.ok) setLista(await res.json());
		} catch {
			// silently fail
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		carregar();
	}, [carregar]);

	useEffect(() => {
		if (serieAtual) setSerie(serieAtual);
	}, [serieAtual]);

	const handleSubmit = async () => {
		if (!numeroInicial || !numeroFinal) {
			toast.error('Informe os números inicial e final');
			return;
		}
		if (justificativa.length < 15) {
			toast.error('Justificativa deve ter no mínimo 15 caracteres');
			return;
		}
		if (Number(numeroFinal) < Number(numeroInicial)) {
			toast.error('Número final deve ser maior ou igual ao inicial');
			return;
		}

		setSubmitting(true);
		try {
			const res = await fetch('/api/gerencia-system/fiscal/inutilizacao', {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					serie,
					numeroInicial: Number(numeroInicial),
					numeroFinal: Number(numeroFinal),
					justificativa,
				}),
			});
			const data = await res.json();
			if (res.ok) {
				toast.success('Inutilização solicitada com sucesso');
				setNumeroInicial('');
				setNumeroFinal('');
				setJustificativa('');
				carregar();
			} else {
				toast.error(data.error, { description: data.action, duration: 8000 });
			}
		} catch {
			toast.error('Erro ao inutilizar numeração');
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Hash className="h-5 w-5 text-orange-600 dark:text-orange-400" />
					Inutilização de Numeração
				</CardTitle>
				<CardDescription>
					Inutilize números de NF-e não utilizados para manter a sequência
					correta
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-6">
				{/* Formulário */}
				<div className="space-y-4 border rounded-lg p-4">
					<div className="grid grid-cols-3 gap-4">
						<div className="space-y-2">
							<Label>Série</Label>
							<Input
								type="number"
								value={serie}
								onChange={(e) => setSerie(Number(e.target.value) || 1)}
							/>
						</div>
						<div className="space-y-2">
							<Label>Número Inicial *</Label>
							<Input
								type="number"
								value={numeroInicial}
								onChange={(e) => setNumeroInicial(e.target.value)}
								placeholder="Ex: 1"
							/>
						</div>
						<div className="space-y-2">
							<Label>Número Final *</Label>
							<Input
								type="number"
								value={numeroFinal}
								onChange={(e) => setNumeroFinal(e.target.value)}
								placeholder="Ex: 10"
							/>
						</div>
					</div>
					<div className="space-y-2">
						<Label>Justificativa * (mín. 15 caracteres)</Label>
						<Textarea
							value={justificativa}
							onChange={(e) => setJustificativa(e.target.value)}
							placeholder="Informe o motivo da inutilização"
							rows={2}
						/>
						<p className="text-xs text-muted-foreground">
							{justificativa.length}/15 caracteres mínimos
						</p>
					</div>
					<Button
						onClick={handleSubmit}
						disabled={submitting || justificativa.length < 15}
					>
						{submitting ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : null}
						Inutilizar Numeração
					</Button>
				</div>

				{/* Histórico */}
				<div>
					<div className="flex items-center justify-between mb-3">
						<p className="text-sm font-medium text-muted-foreground">
							Histórico
						</p>
						<Button
							variant="ghost"
							size="icon"
							onClick={carregar}
							className="h-8 w-8"
						>
							<RefreshCw className="h-4 w-4" />
						</Button>
					</div>
					{loading ? (
						<div className="flex justify-center py-8">
							<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
						</div>
					) : lista.length === 0 ? (
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhuma inutilização registrada.
						</p>
					) : (
						<div className="overflow-x-auto rounded-md border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Série</TableHead>
										<TableHead>Intervalo</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Ano</TableHead>
										<TableHead>Data</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{lista.map((item) => (
										<TableRow key={item.id}>
											<TableCell>{item.serie}</TableCell>
											<TableCell className="font-mono">
												{item.numeroInicial} - {item.numeroFinal}
											</TableCell>
											<TableCell>
												<Badge
													variant="outline"
													className={
														item.status === 'processando'
															? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
															: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
													}
												>
													{item.status}
												</Badge>
											</TableCell>
											<TableCell>{item.ano}</TableCell>
											<TableCell>
												{item.createdAt
													? new Date(item.createdAt).toLocaleDateString('pt-BR')
													: '-'}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
