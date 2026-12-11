'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Search } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/agro/agro-skeletons';
import { BuscarCnpjBotao, useCnpjAutomatico } from '@/components/buscar-cnpj';
import { ClienteDetalhe } from '@/components/cliente-detalhe';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { maskCep, maskCnpj, maskCpf, maskPhone } from '@/lib/agro-masks';
import {
	camposDoClienteComCnpj,
	type DadosCnpj,
} from '@/lib/nfe/consulta-cnpj';

// ===========================================================================
// Tipos
// ===========================================================================
interface Cliente {
	id: string;
	codigo?: number;
	nome: string;
	cnpj: string | null;
	cpf: string | null;
	tipoPessoa: 'F' | 'J' | null;
	inscricaoEstadual: string | null;
	inscricaoMunicipal: string | null;
	telefone: string | null;
	email: string | null;
	cep: string | null;
	logradouro: string | null;
	numero: string | null;
	complemento: string | null;
	bairro: string | null;
	municipio: string | null;
	uf: string | null;
	codigoMunicipio: string | null;
	indicadorContribuinteICMS:
		| 'NaoContribuinte'
		| 'ContribuinteICMS'
		| 'ContribuinteIsento'
		| null;
	suframa: string | null;
	prazoPagamentoDias: number;
	cicloFaturamento: 'avulso' | 'semanal' | 'quinzenal' | 'mensal';
	faturaPorRomaneio: boolean;
	ativo: boolean;
}

// ===========================================================================
// Componente principal — aba "Clientes"
// ===========================================================================
export function AgroClientes() {
	const queryClient = useQueryClient();
	const { data, isLoading: loading } = useQuery<Cliente[]>({
		queryKey: ['agro', 'clientes'],
		queryFn: async () => {
			const res = await fetch('/api/clientes');
			return res.ok ? ((await res.json()) as Cliente[]) : [];
		},
	});
	const itens = data ?? [];

	const [open, setOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const [busca, setBusca] = useState('');
	const [selecionadoId, setSelecionadoId] = useState<string | null>(null);

	// form state — espelha os campos do POST /api/clientes
	const [form, setForm] = useState<ClienteForm>(CLIENTE_FORM_VAZIO);
	const setF = <K extends keyof ClienteForm>(k: K, v: ClienteForm[K]) =>
		setForm((p) => ({ ...p, [k]: v }));

	// Refresh após criar/editar cliente (passado como onAlterado ao detalhe).
	const load = useCallback(() => {
		queryClient.refetchQueries({ queryKey: ['agro', 'clientes'] });
	}, [queryClient]);

	// CNPJ digitado → nome, contato e endereço da Receita.
	const aplicarCnpj = useCallback((dados: DadosCnpj) => {
		setForm((p) => ({
			...p,
			...(camposDoClienteComCnpj(p, dados, {
				sobrescrever: true,
			}) as Partial<ClienteForm>),
		}));
	}, []);
	const cnpjAuto = useCnpjAutomatico(form.cnpj ?? '', aplicarCnpj);

	const resetForm = () => {
		setForm(CLIENTE_FORM_VAZIO);
		cnpjAuto.reiniciar('');
	};

	const filtrados = useMemo(() => {
		const q = busca.trim().toLowerCase();
		if (!q) return itens;
		return itens.filter(
			(c) =>
				c.nome.toLowerCase().includes(q) ||
				(c.cnpj ?? '').toLowerCase().includes(q) ||
				(c.cpf ?? '').toLowerCase().includes(q) ||
				String(c.codigo ?? '').includes(q),
		);
	}, [itens, busca]);

	const salvar = async () => {
		if (!form.nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch('/api/clientes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(formToBody(form)),
			});
			if (res.ok) {
				toast.success('Cliente criado');
				resetForm();
				setOpen(false);
				load();
			} else {
				const e = await res.json().catch(() => ({}));
				toast.error(e.error || 'Erro ao criar cliente');
			}
		} finally {
			setSaving(false);
		}
	};

	// Detalhe do cliente (faturar / receber / emitir NF-e inline)
	if (selecionadoId) {
		return (
			<ClienteDetalhe
				clienteId={selecionadoId}
				onVoltar={() => setSelecionadoId(null)}
				onAlterado={load}
			/>
		);
	}

	return (
		<div className="flex flex-1 flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-lg font-bold tracking-tight">Clientes</h2>
					<p className="text-xs text-muted-foreground">
						Cadastro, faturamento e recebimentos por cliente.
					</p>
				</div>
				<Button
					size="sm"
					className="gap-1"
					onClick={() => {
						resetForm();
						setOpen(true);
					}}
					data-tutorial="clientes-novo"
				>
					<Plus className="h-3.5 w-3.5" />
					Novo cliente
				</Button>
			</div>

			<Card>
				<CardContent className="pt-4">
					<div className="relative mb-3 max-w-sm">
						<Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
						<Input
							value={busca}
							onChange={(e) => setBusca(e.target.value)}
							placeholder="Buscar por nome, documento ou código..."
							className="pl-8"
						/>
					</div>
					{loading ? (
						<TableSkeleton rows={6} cols={5} />
					) : filtrados.length === 0 ? (
						<p className="py-8 text-center text-sm text-muted-foreground">
							{itens.length === 0
								? 'Nenhum cliente cadastrado.'
								: 'Nenhum cliente encontrado para a busca.'}
						</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Código</TableHead>
									<TableHead>Nome</TableHead>
									<TableHead>Documento</TableHead>
									<TableHead className="text-right">Prazo (dias)</TableHead>
									<TableHead>Ciclo</TableHead>
									<TableHead>Romaneio</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filtrados.map((c) => (
									<TableRow
										key={c.id}
										className="cursor-pointer hover:bg-muted/50"
										onClick={() => setSelecionadoId(c.id)}
										data-tutorial="clientes-row"
									>
										<TableCell className="font-mono text-muted-foreground">
											{c.codigo ?? '—'}
										</TableCell>
										<TableCell className="font-medium">{c.nome}</TableCell>
										<TableCell className="text-muted-foreground">
											{c.cnpj ?? c.cpf ?? '—'}
										</TableCell>
										<TableCell className="text-right">
											{c.prazoPagamentoDias}
										</TableCell>
										<TableCell className="capitalize">
											{c.cicloFaturamento}
										</TableCell>
										<TableCell>{c.faturaPorRomaneio ? 'Sim' : 'Não'}</TableCell>
										<TableCell>
											<Badge
												className={`border-none ${c.ativo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-zinc-200 text-zinc-600'}`}
											>
												{c.ativo ? 'Ativo' : 'Inativo'}
											</Badge>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Novo cliente</DialogTitle>
					</DialogHeader>

					<div className="space-y-5">
						{/* Identificação */}
						<div>
							<h4 className="mb-2 text-sm font-semibold">Identificação</h4>
							<div className="grid gap-3">
								<div className="grid gap-1.5">
									<Label>Nome</Label>
									<Input
										value={form.nome}
										onChange={(e) => setF('nome', e.target.value)}
									/>
								</div>
								<div className="grid grid-cols-3 gap-3">
									<div className="grid gap-1.5">
										<Label>Tipo de pessoa</Label>
										<Select
											value={form.tipoPessoa ?? ''}
											onValueChange={(v) => setF('tipoPessoa', v as 'F' | 'J')}
										>
											<SelectTrigger>
												<SelectValue placeholder="Selecione" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="F">Pessoa física (CPF)</SelectItem>
												<SelectItem value="J">
													Pessoa jurídica (CNPJ)
												</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="grid gap-1.5">
										<Label>CNPJ</Label>
										<div className="flex gap-1.5">
											<Input
												value={form.cnpj ?? ''}
												onChange={(e) => setF('cnpj', maskCnpj(e.target.value))}
												placeholder="00.000.000/0000-00"
											/>
											<BuscarCnpjBotao
												cnpj={form.cnpj ?? ''}
												onAchou={aplicarCnpj}
												buscando={cnpjAuto.buscando}
											/>
										</div>
										<p className="text-[11px] text-muted-foreground">
											Digitou o CNPJ, os dados da Receita entram sozinhos.
										</p>
									</div>
									<div className="grid gap-1.5">
										<Label>CPF</Label>
										<Input
											value={form.cpf ?? ''}
											onChange={(e) => setF('cpf', maskCpf(e.target.value))}
											placeholder="000.000.000-00"
										/>
									</div>
								</div>
								<div className="grid grid-cols-2 gap-3">
									<div className="grid gap-1.5">
										<Label>Inscrição Estadual</Label>
										<Input
											value={form.inscricaoEstadual ?? ''}
											onChange={(e) =>
												setF('inscricaoEstadual', e.target.value)
											}
										/>
									</div>
									<div className="grid gap-1.5">
										<Label>Inscrição Municipal</Label>
										<Input
											value={form.inscricaoMunicipal ?? ''}
											onChange={(e) =>
												setF('inscricaoMunicipal', e.target.value)
											}
										/>
									</div>
								</div>
								<div className="grid grid-cols-2 gap-3">
									<div className="grid gap-1.5">
										<Label>Telefone</Label>
										<Input
											value={form.telefone ?? ''}
											onChange={(e) =>
												setF('telefone', maskPhone(e.target.value))
											}
											placeholder="(00) 00000-0000"
										/>
									</div>
									<div className="grid gap-1.5">
										<Label>E-mail</Label>
										<Input
											type="email"
											value={form.email ?? ''}
											onChange={(e) => setF('email', e.target.value)}
											placeholder="contato@empresa.com.br"
										/>
									</div>
								</div>
							</div>
						</div>

						{/* Endereço */}
						<div>
							<h4 className="mb-2 text-sm font-semibold">Endereço</h4>
							<div className="grid gap-3">
								<div className="grid grid-cols-3 gap-3">
									<div className="grid gap-1.5">
										<Label>CEP</Label>
										<Input
											value={form.cep ?? ''}
											onChange={(e) => setF('cep', maskCep(e.target.value))}
											placeholder="00000-000"
										/>
									</div>
									<div className="col-span-2 grid gap-1.5">
										<Label>Logradouro</Label>
										<Input
											value={form.logradouro ?? ''}
											onChange={(e) => setF('logradouro', e.target.value)}
										/>
									</div>
								</div>
								<div className="grid grid-cols-3 gap-3">
									<div className="grid gap-1.5">
										<Label>Número</Label>
										<Input
											value={form.numero ?? ''}
											onChange={(e) => setF('numero', e.target.value)}
										/>
									</div>
									<div className="col-span-2 grid gap-1.5">
										<Label>Complemento</Label>
										<Input
											value={form.complemento ?? ''}
											onChange={(e) => setF('complemento', e.target.value)}
										/>
									</div>
								</div>
								<div className="grid grid-cols-4 gap-3">
									<div className="col-span-2 grid gap-1.5">
										<Label>Bairro</Label>
										<Input
											value={form.bairro ?? ''}
											onChange={(e) => setF('bairro', e.target.value)}
										/>
									</div>
									<div className="col-span-1 grid gap-1.5">
										<Label>Município</Label>
										<Input
											value={form.municipio ?? ''}
											onChange={(e) => setF('municipio', e.target.value)}
										/>
									</div>
									<div className="grid gap-1.5">
										<Label>UF</Label>
										<Input
											value={form.uf ?? ''}
											onChange={(e) =>
												setF('uf', e.target.value.toUpperCase().slice(0, 2))
											}
											placeholder="MG"
											maxLength={2}
										/>
									</div>
								</div>
								<div className="grid grid-cols-2 gap-3">
									<div className="grid gap-1.5">
										<Label>Cód. IBGE (7 dígitos)</Label>
										<Input
											value={form.codigoMunicipio ?? ''}
											onChange={(e) =>
												setF(
													'codigoMunicipio',
													e.target.value.replace(/\D/g, '').slice(0, 7),
												)
											}
											placeholder="3106200"
										/>
									</div>
									<div className="grid gap-1.5">
										<Label>SUFRAMA</Label>
										<Input
											value={form.suframa ?? ''}
											onChange={(e) => setF('suframa', e.target.value)}
										/>
									</div>
								</div>
							</div>
						</div>

						{/* Documentos fiscais */}
						<div>
							<h4 className="text-sm font-semibold">
								Dados fiscais (opcionais)
							</h4>
							<p className="mb-2 text-xs text-muted-foreground">
								Quando preenchidos, estes dados entram automaticamente na NFe do
								pedido.
							</p>
							<div className="grid gap-1.5">
								<Label>Indicador de contribuinte ICMS</Label>
								<Select
									value={form.indicadorContribuinteICMS ?? 'NaoContribuinte'}
									onValueChange={(v) =>
										setF(
											'indicadorContribuinteICMS',
											v as Cliente['indicadorContribuinteICMS'],
										)
									}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="NaoContribuinte">
											Não contribuinte
										</SelectItem>
										<SelectItem value="ContribuinteICMS">
											Contribuinte ICMS
										</SelectItem>
										<SelectItem value="ContribuinteIsento">
											Contribuinte isento
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						{/* Condições comerciais */}
						<div>
							<h4 className="mb-2 text-sm font-semibold">
								Condições comerciais
							</h4>
							<div className="grid grid-cols-3 gap-3">
								<div className="grid gap-1.5">
									<Label>Prazo (dias)</Label>
									<Input
										type="number"
										min={0}
										value={form.prazoPagamentoDias}
										onChange={(e) =>
											setF('prazoPagamentoDias', Number(e.target.value) || 0)
										}
									/>
								</div>
								<div className="grid gap-1.5">
									<Label>Ciclo</Label>
									<Select
										value={form.cicloFaturamento}
										onValueChange={(v) =>
											setF('cicloFaturamento', v as Cliente['cicloFaturamento'])
										}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="avulso">Avulso</SelectItem>
											<SelectItem value="semanal">Semanal</SelectItem>
											<SelectItem value="quinzenal">Quinzenal</SelectItem>
											<SelectItem value="mensal">Mensal</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="grid gap-1.5">
									<Label>Fatura por romaneio?</Label>
									<Select
										value={form.faturaPorRomaneio ? 'sim' : 'nao'}
										onValueChange={(v) =>
											setF('faturaPorRomaneio', v === 'sim')
										}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="nao">Não</SelectItem>
											<SelectItem value="sim">Sim</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>
						</div>
					</div>

					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								setOpen(false);
								resetForm();
							}}
						>
							Cancelar
						</Button>
						<Button onClick={salvar} disabled={saving}>
							{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar'}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

// ===========================================================================
// Helpers do form de cliente
// ===========================================================================
type ClienteForm = {
	nome: string;
	cnpj: string | null;
	cpf: string | null;
	tipoPessoa: 'F' | 'J' | null;
	inscricaoEstadual: string | null;
	inscricaoMunicipal: string | null;
	telefone: string | null;
	email: string | null;
	cep: string | null;
	logradouro: string | null;
	numero: string | null;
	complemento: string | null;
	bairro: string | null;
	municipio: string | null;
	uf: string | null;
	codigoMunicipio: string | null;
	indicadorContribuinteICMS: Cliente['indicadorContribuinteICMS'];
	suframa: string | null;
	prazoPagamentoDias: number;
	cicloFaturamento: Cliente['cicloFaturamento'];
	faturaPorRomaneio: boolean;
	ativo: boolean;
};

const CLIENTE_FORM_VAZIO: ClienteForm = {
	nome: '',
	cnpj: null,
	cpf: null,
	tipoPessoa: null,
	inscricaoEstadual: null,
	inscricaoMunicipal: null,
	telefone: null,
	email: null,
	cep: null,
	logradouro: null,
	numero: null,
	complemento: null,
	bairro: null,
	municipio: null,
	uf: null,
	codigoMunicipio: null,
	indicadorContribuinteICMS: 'NaoContribuinte',
	suframa: null,
	prazoPagamentoDias: 0,
	cicloFaturamento: 'avulso',
	faturaPorRomaneio: false,
	ativo: true,
};

function formToBody(f: ClienteForm) {
	return {
		nome: f.nome,
		cnpj: f.cnpj || null,
		cpf: f.cpf || null,
		tipoPessoa: f.tipoPessoa || null,
		inscricaoEstadual: f.inscricaoEstadual || null,
		inscricaoMunicipal: f.inscricaoMunicipal || null,
		telefone: f.telefone || null,
		email: f.email || null,
		cep: f.cep || null,
		logradouro: f.logradouro || null,
		numero: f.numero || null,
		complemento: f.complemento || null,
		bairro: f.bairro || null,
		municipio: f.municipio || null,
		uf: f.uf || null,
		codigoMunicipio: f.codigoMunicipio || null,
		indicadorContribuinteICMS: f.indicadorContribuinteICMS || null,
		suframa: f.suframa || null,
		prazoPagamentoDias: f.prazoPagamentoDias,
		cicloFaturamento: f.cicloFaturamento,
		faturaPorRomaneio: f.faturaPorRomaneio,
		ativo: f.ativo,
	};
}
