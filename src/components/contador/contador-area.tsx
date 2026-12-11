'use client';

import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BaixarZipButton } from '@/components/contador/baixar-zip-button';
import { ContadorDadosFiscais } from '@/components/contador/contador-dados-fiscais';
import { ContadorEnvio } from '@/components/contador/contador-envio';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { formatCurrency } from '@/lib/utils';

interface NotaItem {
	id: string;
	numero: number;
	serie: number;
	status: string;
	motivoStatus?: string | null;
	chaveAcesso: string | null;
	xmlUrl: string | null;
	pdfUrl?: string | null;
	valorTotal: number | string | null;
	nomeCliente: string | null;
	dataEmissao: string;
}

const STATUS = ['todos', 'autorizada', 'cancelada', 'rejeitada', 'processando'];

const diaBrasil = (iso: string) =>
	new Date(iso).toLocaleDateString('sv-SE', {
		timeZone: 'America/Sao_Paulo',
	});

const mesAtual = () => diaBrasil(new Date().toISOString()).slice(0, 7);

function NotasFiscais() {
	const [notas, setNotas] = useState<NotaItem[]>([]);
	const [carregando, setCarregando] = useState(true);
	const [mes, setMes] = useState(mesAtual());
	const [status, setStatus] = useState('autorizada');

	const carregar = useCallback(async () => {
		setCarregando(true);
		try {
			const res = await fetch('/api/gerencia-system/fiscal/nfes-emitidas', {
				credentials: 'include',
			});
			setNotas(res.ok ? await res.json() : []);
		} finally {
			setCarregando(false);
		}
	}, []);

	useEffect(() => {
		void carregar();
	}, [carregar]);

	const filtradas = useMemo(
		() =>
			notas.filter(
				(n) =>
					(!mes || diaBrasil(n.dataEmissao).startsWith(mes)) &&
					(status === 'todos' || n.status === status),
			),
		[notas, mes, status],
	);
	const total = filtradas
		.filter((n) => n.status === 'autorizada')
		.reduce((soma, n) => soma + Number(n.valorTotal ?? 0), 0);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Notas fiscais emitidas</CardTitle>
				<CardDescription>
					Filtre por mês e status e abra o XML ou o DANFE de cada nota.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="flex flex-wrap items-end gap-3">
					<div className="space-y-1">
						<label className="text-xs text-muted-foreground" htmlFor="mes">
							Mês
						</label>
						<Input
							id="mes"
							type="month"
							value={mes}
							onChange={(e) => setMes(e.target.value)}
							className="w-[170px]"
						/>
					</div>
					<div className="space-y-1">
						<span className="text-xs text-muted-foreground">Status</span>
						<Select value={status} onValueChange={setStatus}>
							<SelectTrigger className="w-[170px]">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{STATUS.map((s) => (
									<SelectItem key={s} value={s} className="capitalize">
										{s}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<Button variant="outline" size="icon" onClick={carregar}>
						<RefreshCw className="h-4 w-4" />
					</Button>
					<BaixarZipButton
						mes={mes}
						status={status === 'todos' ? 'autorizada,cancelada' : status}
					/>
					<p className="ml-auto text-sm text-muted-foreground">
						{filtradas.length} nota(s) · autorizadas: {formatCurrency(total)}
					</p>
				</div>

				{carregando ? (
					<div className="flex justify-center py-12">
						<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
					</div>
				) : filtradas.length === 0 ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						Nenhuma nota neste filtro.
					</p>
				) : (
					<div className="overflow-x-auto rounded-md border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Nº</TableHead>
									<TableHead>Série</TableHead>
									<TableHead>Data</TableHead>
									<TableHead>Cliente</TableHead>
									<TableHead className="text-right">Valor</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>XML</TableHead>
									<TableHead>DANFE</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filtradas.map((n) => (
									<TableRow key={n.id}>
										<TableCell className="font-medium">{n.numero}</TableCell>
										<TableCell>{n.serie}</TableCell>
										<TableCell>
											{new Date(n.dataEmissao).toLocaleDateString('pt-BR', {
												timeZone: 'America/Sao_Paulo',
											})}
										</TableCell>
										<TableCell className="max-w-[220px] truncate">
											{n.nomeCliente ?? '-'}
										</TableCell>
										<TableCell className="text-right">
											{formatCurrency(Number(n.valorTotal ?? 0))}
										</TableCell>
										<TableCell className="max-w-[260px]">
											<span
												className={
													n.status === 'rejeitada'
														? 'font-medium capitalize text-rose-600'
														: 'capitalize'
												}
											>
												{n.status}
											</span>
											{n.status === 'rejeitada' && n.motivoStatus ? (
												<p className="mt-0.5 whitespace-normal text-xs text-rose-600">
													{n.motivoStatus}
												</p>
											) : null}
										</TableCell>
										<TableCell>
											{n.xmlUrl ? (
												<a
													href={n.xmlUrl}
													target="_blank"
													rel="noopener noreferrer"
													className="inline-flex items-center gap-1 text-blue-600 hover:underline"
												>
													<ExternalLink className="h-3.5 w-3.5" />
													XML
												</a>
											) : (
												'-'
											)}
										</TableCell>
										<TableCell>
											{n.pdfUrl ? (
												<a
													href={n.pdfUrl}
													target="_blank"
													rel="noopener noreferrer"
													className="inline-flex items-center gap-1 text-blue-600 hover:underline"
												>
													<ExternalLink className="h-3.5 w-3.5" />
													PDF
												</a>
											) : (
												'-'
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				)}
			</CardContent>
		</Card>
	);
}

export function ContadorArea() {
	return (
		<Tabs defaultValue="notas" className="space-y-4">
			<TabsList>
				<TabsTrigger value="notas">Notas fiscais</TabsTrigger>
				<TabsTrigger value="dados">Dados fiscais</TabsTrigger>
				<TabsTrigger value="envio">Envio por e-mail</TabsTrigger>
			</TabsList>
			<TabsContent value="notas">
				<NotasFiscais />
			</TabsContent>
			<TabsContent value="dados">
				<ContadorDadosFiscais />
			</TabsContent>
			<TabsContent value="envio">
				<ContadorEnvio />
			</TabsContent>
		</Tabs>
	);
}
