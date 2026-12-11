'use client';

import {
	AlertTriangle,
	ArrowRight,
	ExternalLink,
	Eye,
	FileText,
	Loader2,
	RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CancelarNfeButton } from '@/components/cancelar-nfe-button';
import { BaixarZipButton } from '@/components/contador/baixar-zip-button';
import { DevolverNfeButton } from '@/components/devolver-nfe-button';
import { useNavigation } from '@/components/navigation-context';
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
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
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

interface NfeEmitidaItem {
	id: string;
	faturaId: string | null;
	tipoOperacao: string;
	chaveAcesso: string | null;
	numero: number;
	serie: number;
	xmlUrl: string | null;
	pdfUrl?: string | null;
	status?: string;
	chaveReferenciada?: string | null;
	motivoStatus?: string | null;
	dataEmissao: string;
	createdAt: string;
}

export function NfesEmitidas() {
	const { setActiveComponent, setGerenciamentoInitialTab } = useNavigation();
	const [fiscalDados, setFiscalDados] = useState<{ idEnotas?: string } | null>(
		null,
	);
	const [nfes, setNfes] = useState<NfeEmitidaItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [pdfAberto, setPdfAberto] = useState<{
		id: string;
		numero: number;
	} | null>(null);
	const [filtroTipo, setFiltroTipo] = useState<string>('todos');
	const [mesZip, setMesZip] = useState(
		new Date()
			.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
			.slice(0, 7),
	);

	const carregar = useCallback(async () => {
		setLoading(true);
		try {
			const [dadosRes, nfesRes] = await Promise.all([
				fetch('/api/gerencia-system/fiscal/dados-empresa', {
					credentials: 'include',
				}),
				fetch('/api/gerencia-system/fiscal/nfes-emitidas', {
					credentials: 'include',
				}),
			]);
			if (dadosRes.ok) {
				const d = await dadosRes.json();
				setFiscalDados(d);
			} else {
				setFiscalDados(null);
			}
			if (nfesRes.ok) {
				const list = await nfesRes.json();
				setNfes(list);
			} else {
				setNfes([]);
			}
		} catch {
			setFiscalDados(null);
			setNfes([]);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		carregar();
	}, [carregar]);

	const empresaCadastrada = Boolean(fiscalDados?.idEnotas);

	const nfesFiltradas =
		filtroTipo === 'todos'
			? nfes
			: nfes.filter(
					(n) => n.tipoOperacao.toLowerCase() === filtroTipo.toLowerCase(),
				);

	const irParaCadastroFiscal = () => {
		setGerenciamentoInitialTab('fiscal');
		setActiveComponent('gerenciamento');
	};

	if (loading) {
		return (
			<Card>
				<CardContent className="flex items-center justify-center py-16">
					<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
				</CardContent>
			</Card>
		);
	}

	if (!empresaCadastrada) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
						NFes Emitidas
					</CardTitle>
					<CardDescription>
						Histórico de notas fiscais eletrônicas emitidas
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-6 text-center">
						<AlertTriangle className="mx-auto mb-4 h-12 w-12 text-amber-600 dark:text-amber-500" />
						<h3 className="mb-2 text-lg font-semibold text-amber-900 dark:text-amber-100">
							Empresa não cadastrada no eNotas
						</h3>
						<p className="mb-6 max-w-md mx-auto text-sm text-amber-800 dark:text-amber-200">
							Cadastre a empresa no eNotas para visualizar e emitir notas
							fiscais. Configure os dados fiscais no Controle Fiscal.
						</p>
						<Button onClick={irParaCadastroFiscal} className="gap-2">
							<ArrowRight className="h-4 w-4" />
							Ir para cadastro fiscal
						</Button>
					</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<CardTitle className="flex items-center gap-2">
								<FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
								NFes Emitidas
							</CardTitle>
							<CardDescription>
								Histórico de notas fiscais eletrônicas emitidas
							</CardDescription>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<Input
								type="month"
								value={mesZip}
								onChange={(e) => setMesZip(e.target.value)}
								className="w-[160px]"
							/>
							<BaixarZipButton mes={mesZip} />
							<Select value={filtroTipo} onValueChange={setFiltroTipo}>
								<SelectTrigger className="w-[160px]">
									<SelectValue placeholder="Tipo" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="todos">Todos</SelectItem>
									<SelectItem value="Saida">Saída</SelectItem>
									<SelectItem value="Entrada">Entrada</SelectItem>
								</SelectContent>
							</Select>
							<Button variant="outline" size="icon" onClick={carregar}>
								<RefreshCw className="h-4 w-4" />
							</Button>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{nfesFiltradas.length === 0 ? (
						<div className="py-12 text-center text-muted-foreground">
							Nenhuma NFe emitida ainda.
						</div>
					) : (
						<div
							className="overflow-x-auto rounded-md border"
							data-tutorial="nfes-lista"
						>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Número</TableHead>
										<TableHead>Série</TableHead>
										<TableHead>Tipo</TableHead>
										<TableHead>Data Emissão</TableHead>
										<TableHead>Chave</TableHead>
										<TableHead>Fatura</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>XML</TableHead>
										<TableHead>PDF</TableHead>
										<TableHead>Ações</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{nfesFiltradas.map((nfe) => (
										<TableRow key={nfe.id}>
											<TableCell className="font-medium">
												{nfe.numero}
											</TableCell>
											<TableCell>{nfe.serie}</TableCell>
											<TableCell>
												<span
													className={
														nfe.tipoOperacao === 'Saida'
															? 'text-green-600 dark:text-green-400'
															: 'text-blue-600 dark:text-blue-400'
													}
												>
													{nfe.chaveReferenciada
														? 'Devolução'
														: nfe.tipoOperacao}
												</span>
											</TableCell>
											<TableCell>
												{new Date(nfe.dataEmissao).toLocaleDateString('pt-BR', {
													day: '2-digit',
													month: '2-digit',
													year: 'numeric',
													hour: '2-digit',
													minute: '2-digit',
												})}
											</TableCell>
											<TableCell className="max-w-[180px] truncate font-mono text-xs">
												{nfe.chaveAcesso || '-'}
											</TableCell>
											<TableCell>
												{nfe.faturaId ? (
													<span className="text-muted-foreground">
														{nfe.faturaId.slice(0, 8)}...
													</span>
												) : (
													'-'
												)}
											</TableCell>
											<TableCell className="max-w-[260px]">
												<span
													className={
														nfe.status === 'rejeitada'
															? 'font-medium capitalize text-rose-600'
															: 'capitalize'
													}
												>
													{nfe.status || '-'}
												</span>
												{nfe.status === 'rejeitada' && nfe.motivoStatus ? (
													<p className="mt-0.5 whitespace-normal text-xs text-rose-600">
														{nfe.motivoStatus}
													</p>
												) : null}
											</TableCell>
											<TableCell>
												{nfe.xmlUrl ? (
													<a
														href={nfe.xmlUrl}
														target="_blank"
														rel="noopener noreferrer"
														className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
													>
														<ExternalLink className="h-3.5 w-3.5" />
														Abrir
													</a>
												) : (
													'-'
												)}
											</TableCell>
											<TableCell>
												{nfe.pdfUrl || nfe.status === 'autorizada' ? (
													<button
														type="button"
														onClick={() =>
															setPdfAberto({ id: nfe.id, numero: nfe.numero })
														}
														className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
													>
														<Eye className="h-3.5 w-3.5" />
														Visualizar
													</button>
												) : (
													'-'
												)}
											</TableCell>
											<TableCell>
												{nfe.status === 'autorizada' ? (
													<div className="flex flex-wrap gap-2">
														{nfe.tipoOperacao === 'Saida' ? (
															<DevolverNfeButton
																nfeId={nfe.id}
																numero={nfe.numero}
																serie={nfe.serie}
																onDevolvida={carregar}
															/>
														) : null}
														<CancelarNfeButton
															nfeId={nfe.id}
															numero={nfe.numero}
															serie={nfe.serie}
															onCancelada={carregar}
														/>
													</div>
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
			<Dialog
				open={pdfAberto !== null}
				onOpenChange={(o) => !o && setPdfAberto(null)}
			>
				<DialogContent className="flex h-[90vh] max-w-4xl flex-col">
					<DialogHeader>
						<DialogTitle>NF-e nº {pdfAberto?.numero}</DialogTitle>
					</DialogHeader>
					{pdfAberto ? (
						<iframe
							title={`NF-e ${pdfAberto.numero}`}
							src={`/api/gerencia-system/fiscal/nfes-emitidas/${pdfAberto.id}/pdf`}
							className="w-full flex-1 rounded-md border"
						/>
					) : null}
				</DialogContent>
			</Dialog>
		</div>
	);
}
