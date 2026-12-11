'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/agro/agro-skeletons';
import { FornecedorDetalhe } from '@/components/fornecedor-detalhe';
import { ProdutoDetalhe } from '@/components/produto-detalhe';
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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// ===========================================================================
// Tipos
// ===========================================================================
interface Produto {
	id: string;
	nome: string;
	categoria: string | null;
	unidadeCompra: string;
	unidadeVenda: string;
	fatorConversao: string | number;
	estoqueMinimo: string | number;
	ativo: boolean;
}
interface Fornecedor {
	id: string;
	nome: string;
	documento: string | null;
	ativo: boolean;
}

// ===========================================================================
// Componente raiz
// ===========================================================================
export function AgroCadastros() {
	return (
		<div className="flex flex-1 flex-col gap-4">
			<div>
				<h2 className="text-lg font-bold tracking-tight">Cadastros</h2>
				<p className="text-xs text-muted-foreground">
					Produtos e fornecedores do agronegócio. (Clientes têm aba própria.)
				</p>
			</div>
			<Tabs defaultValue="produtos">
				<TabsList data-tutorial="cadastros-tabs">
					<TabsTrigger value="produtos">Produtos</TabsTrigger>
					<TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
				</TabsList>
				<TabsContent value="produtos">
					<ProdutosTab />
				</TabsContent>
				<TabsContent value="fornecedores">
					<FornecedoresTab />
				</TabsContent>
			</Tabs>
		</div>
	);
}

// ===========================================================================
// Produtos
// ===========================================================================
function ProdutosTab() {
	const queryClient = useQueryClient();
	const { data, isLoading: loading } = useQuery<Produto[]>({
		queryKey: ['agro', 'produtos'],
		queryFn: async () => {
			const res = await fetch('/api/produtos');
			return res.ok ? ((await res.json()) as Produto[]) : [];
		},
	});
	const itens = data ?? [];

	const [open, setOpen] = useState(false);
	const [nome, setNome] = useState('');
	const [categoria, setCategoria] = useState('');
	const [fator, setFator] = useState('');
	const [minimo, setMinimo] = useState('');
	const [saving, setSaving] = useState(false);
	const [selecionado, setSelecionado] = useState<Produto | null>(null);

	// Refresh após criar/editar produto (passado como onAlterado ao detalhe).
	const load = useCallback(() => {
		queryClient.refetchQueries({ queryKey: ['agro', 'produtos'] });
	}, [queryClient]);

	const salvar = async () => {
		if (!nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch('/api/produtos', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					nome,
					categoria: categoria || null,
					fatorConversao: Number(fator) || 0,
					estoqueMinimo: Number(minimo) || 0,
				}),
			});
			if (res.ok) {
				toast.success('Produto criado');
				setNome('');
				setCategoria('');
				setFator('');
				setMinimo('');
				setOpen(false);
				load();
			} else {
				toast.error('Erro ao criar produto');
			}
		} finally {
			setSaving(false);
		}
	};

	if (selecionado) {
		return (
			<ProdutoDetalhe
				produtoId={selecionado.id}
				onVoltar={() => setSelecionado(null)}
				onAlterado={load}
			/>
		);
	}

	return (
		<Card className="mt-3">
			<CardContent className="pt-4">
				<div className="mb-3 flex justify-end">
					<Button
						size="sm"
						className="gap-1"
						onClick={() => setOpen(true)}
						data-tutorial="cadastros-novo-produto"
					>
						<Plus className="h-3.5 w-3.5" />
						Novo produto
					</Button>
				</div>
				{loading ? (
					<TableSkeleton rows={6} cols={4} />
				) : itens.length === 0 ? (
					<p className="py-8 text-center text-sm text-muted-foreground">
						Nenhum produto cadastrado.
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Código</TableHead>
								<TableHead>Nome</TableHead>
								<TableHead>Categoria</TableHead>
								<TableHead className="text-right">Fator (kg/cx)</TableHead>
								<TableHead className="text-right">Estoque mín. (kg)</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{itens.map((p) => (
								<TableRow
									key={p.id}
									className="cursor-pointer hover:bg-muted/50"
									onClick={() => setSelecionado(p)}
									data-tutorial="cadastros-row-produto"
								>
									<TableCell className="font-medium">{p.nome}</TableCell>
									<TableCell className="text-muted-foreground">
										{p.categoria ?? '—'}
									</TableCell>
									<TableCell className="text-right">
										{Number(p.fatorConversao).toLocaleString('pt-BR')}
									</TableCell>
									<TableCell className="text-right">
										{Number(p.estoqueMinimo).toLocaleString('pt-BR')}
									</TableCell>
									<TableCell>
										<Badge
											className={`border-none ${p.ativo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-zinc-200 text-zinc-600'}`}
										>
											{p.ativo ? 'Ativo' : 'Inativo'}
										</Badge>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Novo produto</DialogTitle>
					</DialogHeader>
					<div className="grid gap-3">
						<div className="grid gap-1.5">
							<Label>Nome</Label>
							<Input value={nome} onChange={(e) => setNome(e.target.value)} />
						</div>
						<div className="grid gap-1.5">
							<Label>Categoria (opcional)</Label>
							<Input
								value={categoria}
								onChange={(e) => setCategoria(e.target.value)}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="grid gap-1.5">
								<Label>Fator (kg/caixa)</Label>
								<Input
									type="number"
									value={fator}
									onChange={(e) => setFator(e.target.value)}
								/>
							</div>
							<div className="grid gap-1.5">
								<Label>Estoque mínimo (kg)</Label>
								<Input
									type="number"
									value={minimo}
									onChange={(e) => setMinimo(e.target.value)}
								/>
							</div>
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setOpen(false)}>
							Cancelar
						</Button>
						<Button onClick={salvar} disabled={saving}>
							{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar'}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</Card>
	);
}

// ===========================================================================
// Fornecedores
// ===========================================================================
function FornecedoresTab() {
	const queryClient = useQueryClient();
	const { data, isLoading: loading } = useQuery<Fornecedor[]>({
		queryKey: ['agro', 'fornecedores'],
		queryFn: async () => {
			const res = await fetch('/api/fornecedores');
			return res.ok ? ((await res.json()) as Fornecedor[]) : [];
		},
	});
	const itens = data ?? [];

	const [open, setOpen] = useState(false);
	const [nome, setNome] = useState('');
	const [doc, setDoc] = useState('');
	const [saving, setSaving] = useState(false);
	const [selecionado, setSelecionado] = useState<Fornecedor | null>(null);

	// Refresh após criar/editar fornecedor (passado como onAlterado ao detalhe).
	const load = useCallback(() => {
		queryClient.refetchQueries({ queryKey: ['agro', 'fornecedores'] });
	}, [queryClient]);

	const salvar = async () => {
		if (!nome) {
			toast.error('Informe o nome');
			return;
		}
		setSaving(true);
		try {
			const res = await fetch('/api/fornecedores', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nome, documento: doc || null }),
			});
			if (res.ok) {
				toast.success('Fornecedor criado');
				setNome('');
				setDoc('');
				setOpen(false);
				load();
			} else {
				toast.error('Erro ao criar fornecedor');
			}
		} finally {
			setSaving(false);
		}
	};

	if (selecionado) {
		return (
			<FornecedorDetalhe
				fornecedorId={selecionado.id}
				onVoltar={() => setSelecionado(null)}
				onAlterado={load}
			/>
		);
	}

	return (
		<Card className="mt-3">
			<CardContent className="pt-4">
				<div className="mb-3 flex justify-end">
					<Button
						size="sm"
						className="gap-1"
						onClick={() => setOpen(true)}
						data-tutorial="cadastros-novo-fornecedor"
					>
						<Plus className="h-3.5 w-3.5" />
						Novo fornecedor
					</Button>
				</div>
				{loading ? (
					<TableSkeleton rows={6} cols={3} />
				) : itens.length === 0 ? (
					<p className="py-8 text-center text-sm text-muted-foreground">
						Nenhum fornecedor cadastrado.
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Nome</TableHead>
								<TableHead>Documento</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{itens.map((f) => (
								<TableRow
									key={f.id}
									className="cursor-pointer hover:bg-muted/50"
									onClick={() => setSelecionado(f)}
									data-tutorial="cadastros-row-fornecedor"
								>
									<TableCell className="font-medium">{f.nome}</TableCell>
									<TableCell className="text-muted-foreground">
										{f.documento ?? '—'}
									</TableCell>
									<TableCell>
										<Badge
											className={`border-none ${f.ativo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-zinc-200 text-zinc-600'}`}
										>
											{f.ativo ? 'Ativo' : 'Inativo'}
										</Badge>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Novo fornecedor</DialogTitle>
					</DialogHeader>
					<div className="grid gap-3">
						<div className="grid gap-1.5">
							<Label>Nome</Label>
							<Input value={nome} onChange={(e) => setNome(e.target.value)} />
						</div>
						<div className="grid gap-1.5">
							<Label>Documento (opcional)</Label>
							<Input value={doc} onChange={(e) => setDoc(e.target.value)} />
						</div>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setOpen(false)}>
							Cancelar
						</Button>
						<Button onClick={salvar} disabled={saving}>
							{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar'}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</Card>
	);
}
