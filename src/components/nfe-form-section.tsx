'use client';

import { Loader2 } from 'lucide-react';
import type { Pedido } from '@/components/estoque-context';
import { Button } from '@/components/ui/button';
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
import {
	FORMA_PAGAMENTO_TIPO,
	NATUREZA_OPERACAO,
	PAGAMENTO_TIPO,
	PRESENCA_CONSUMIDOR,
	TIPO_OPERACAO,
	TIPO_PESSOA_OPTIONS,
} from '@/lib/nfe-constants';

export interface NfeEndereco {
	uf?: string;
	cidade?: string;
	logradouro?: string;
	numero?: string;
	complemento?: string;
	bairro?: string;
	cep?: string;
}

export interface NfeItem {
	cfop: string;
	codigo: string;
	descricao: string;
	ncm: string;
	quantidade: string;
	valorUnitario: string;
	valorTotal: string;
	unidadeMedida: string;
	produtoId?: string;
}

export interface NfeFormaPagamento {
	tipo: string;
	valor: number;
}

export interface NfeForm {
	naturezaOperacao: string;
	tipoOperacao: string;
	finalidade: string;
	pedido: {
		presencaConsumidor: string;
		pagamento: {
			tipo: string;
			formas: NfeFormaPagamento[];
		};
	};
	cliente: {
		tipoPessoa: string;
		nome: string;
		email: string;
		cpfCnpj: string;
		telefone: string;
		endereco: NfeEndereco;
	};
	itens: NfeItem[];
	informacoesAdicionais: string;
}

export function getInitialNfeForm(): NfeForm {
	return {
		naturezaOperacao: 'Venda',
		tipoOperacao: 'Saida',
		finalidade: 'Normal',
		pedido: {
			presencaConsumidor: 'OperacaoPresencial',
			pagamento: {
				tipo: 'PagamentoAVista',
				formas: [{ tipo: 'Dinheiro', valor: 0 }],
			},
		},
		cliente: {
			tipoPessoa: 'F',
			nome: '',
			email: '',
			cpfCnpj: '',
			telefone: '',
			endereco: {},
		},
		itens: [],
		informacoesAdicionais: '',
	};
}

export function getInitialNfeFormFromPedido(pedido: Pedido): NfeForm {
	const total = pedido.total ?? 0;
	const itens: NfeItem[] = (pedido.produtos ?? []).map((p, i) => ({
		cfop: '5101',
		codigo: p.produtoId ?? String(i + 1),
		descricao: p.nome ?? 'Produto',
		ncm: '00000000',
		quantidade: String(p.quantidade ?? 1),
		valorUnitario: String(p.preco ?? 0),
		valorTotal: String((p.quantidade ?? 1) * (p.preco ?? 0)),
		unidadeMedida: 'UN',
		produtoId: p.produtoId,
	}));
	const endereco: NfeEndereco = {};
	if (pedido.cep) endereco.cep = pedido.cep.replace(/\D/g, '');
	if (pedido.endereco) endereco.logradouro = pedido.endereco;
	// Campos fiscais estendidos (cliente_infos)
	const p = pedido;
	if (p.enderecoUf) endereco.uf = p.enderecoUf;
	if (p.enderecoCidade) endereco.cidade = p.enderecoCidade;
	if (p.enderecoLogradouro)
		endereco.logradouro = p.enderecoLogradouro || endereco.logradouro;
	if (p.enderecoNumero) endereco.numero = p.enderecoNumero;
	if (p.enderecoComplemento) endereco.complemento = p.enderecoComplemento;
	if (p.enderecoBairro) endereco.bairro = p.enderecoBairro;
	return {
		...getInitialNfeForm(),
		cliente: {
			tipoPessoa:
				p?.tipoPessoa && ['F', 'J'].includes(p.tipoPessoa)
					? p.tipoPessoa
					: (pedido.cnpjCpf?.length ?? 0) > 11
						? 'J'
						: 'F',
			nome: pedido.cliente ?? '',
			email: pedido.cliente_email ?? '',
			cpfCnpj: (pedido.cnpjCpf ?? '').replace(/\D/g, ''),
			telefone: (pedido.cliente_telefone ?? '').replace(/\D/g, ''),
			endereco,
		},
		itens,
		pedido: {
			presencaConsumidor: 'OperacaoPresencial',
			pagamento: {
				tipo: 'PagamentoAVista',
				formas: [{ tipo: 'Dinheiro', valor: total }],
			},
		},
	};
}

interface NfeFormSectionProps {
	form: NfeForm;
	onChange: (form: NfeForm) => void;
	onEmitir: () => Promise<void>;
	loading?: boolean;
	tipoOperacao?: 'Saida' | 'Entrada';
}

export function NfeFormSection({
	form,
	onChange,
	onEmitir,
	loading = false,
	tipoOperacao: _tipoOperacao = 'Saida',
}: NfeFormSectionProps) {
	const set = (path: string, value: unknown) => {
		const parts = path.split('.');
		const next = { ...form };
		let cur: Record<string, unknown> = next;
		for (let i = 0; i < parts.length - 1; i++) {
			const key = parts[i];
			const child = { ...(cur[key] as Record<string, unknown>) };
			cur[key] = child;
			cur = child;
		}
		cur[parts[parts.length - 1]] = value;
		onChange(next);
	};
	const e = form.cliente.endereco;
	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Natureza da operação</Label>
					<Select
						value={form.naturezaOperacao}
						onValueChange={(v) => set('naturezaOperacao', v)}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{NATUREZA_OPERACAO.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label>Tipo de operação</Label>
					<Select
						value={form.tipoOperacao}
						onValueChange={(v) => set('tipoOperacao', v)}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TIPO_OPERACAO.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="space-y-2">
				<Label>Cliente - Nome/Razão Social *</Label>
				<Input
					value={form.cliente.nome}
					onChange={(e) => set('cliente.nome', e.target.value)}
					placeholder="Nome ou razão social"
				/>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Tipo pessoa</Label>
					<Select
						value={form.cliente.tipoPessoa}
						onValueChange={(v) => set('cliente.tipoPessoa', v)}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TIPO_PESSOA_OPTIONS.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label>CPF/CNPJ *</Label>
					<Input
						value={form.cliente.cpfCnpj}
						onChange={(e) =>
							set('cliente.cpfCnpj', e.target.value.replace(/\D/g, ''))
						}
						placeholder="Apenas números"
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>E-mail</Label>
					<Input
						type="email"
						value={form.cliente.email}
						onChange={(e) => set('cliente.email', e.target.value)}
						placeholder="email@exemplo.com"
					/>
				</div>
				<div className="space-y-2">
					<Label>Telefone</Label>
					<Input
						value={form.cliente.telefone}
						onChange={(e) => set('cliente.telefone', e.target.value)}
						placeholder="(11) 99999-9999"
					/>
				</div>
			</div>
			<div className="grid grid-cols-3 gap-4">
				<div className="col-span-2 space-y-2">
					<Label>Logradouro</Label>
					<Input
						value={e?.logradouro ?? ''}
						onChange={(e) =>
							set('cliente.endereco', {
								...form.cliente.endereco,
								logradouro: e.target.value,
							})
						}
						placeholder="Rua, Av..."
					/>
				</div>
				<div className="space-y-2">
					<Label>Número</Label>
					<Input
						value={e?.numero ?? ''}
						onChange={(e) =>
							set('cliente.endereco', {
								...form.cliente.endereco,
								numero: e.target.value,
							})
						}
						placeholder="Nº"
					/>
				</div>
			</div>
			<div className="grid grid-cols-3 gap-4">
				<div className="space-y-2">
					<Label>Bairro</Label>
					<Input
						value={e?.bairro ?? ''}
						onChange={(e) =>
							set('cliente.endereco', {
								...form.cliente.endereco,
								bairro: e.target.value,
							})
						}
						placeholder="Bairro"
					/>
				</div>
				<div className="space-y-2">
					<Label>Cidade</Label>
					<Input
						value={e?.cidade ?? ''}
						onChange={(e) =>
							set('cliente.endereco', {
								...form.cliente.endereco,
								cidade: e.target.value,
							})
						}
						placeholder="Cidade"
					/>
				</div>
				<div className="space-y-2">
					<Label>UF</Label>
					<Input
						value={e?.uf ?? ''}
						onChange={(e) =>
							set('cliente.endereco', {
								...form.cliente.endereco,
								uf: e.target.value.toUpperCase(),
							})
						}
						placeholder="SP"
						maxLength={2}
					/>
				</div>
			</div>
			<div className="space-y-2">
				<Label>CEP</Label>
				<Input
					value={e?.cep ?? ''}
					onChange={(e) =>
						set('cliente.endereco', {
							...form.cliente.endereco,
							cep: e.target.value.replace(/\D/g, ''),
						})
					}
					placeholder="Apenas números"
				/>
			</div>
			<div className="space-y-2">
				<Label>Presença do consumidor</Label>
				<Select
					value={form.pedido.presencaConsumidor}
					onValueChange={(v) => set('pedido.presencaConsumidor', v)}
				>
					<SelectTrigger>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{PRESENCA_CONSUMIDOR.map((o) => (
							<SelectItem key={o.value} value={o.value}>
								{o.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="space-y-2">
				<Label>Tipo de pagamento</Label>
				<Select
					value={form.pedido.pagamento.tipo}
					onValueChange={(v) =>
						set('pedido.pagamento', { ...form.pedido.pagamento, tipo: v })
					}
				>
					<SelectTrigger>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{PAGAMENTO_TIPO.map((o) => (
							<SelectItem key={o.value} value={o.value}>
								{o.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			{form.pedido.pagamento.formas.map((f, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: NfeFormaPagamento has no unique id field; list is edited in place by index (no reorder), so index is stable here
				<div key={i} className="flex gap-2 items-end">
					<div className="flex-1">
						<Label>Forma de pagamento</Label>
						<Select
							value={f.tipo}
							onValueChange={(v) => {
								const formas = [...form.pedido.pagamento.formas];
								formas[i] = { ...formas[i], tipo: v };
								set('pedido.pagamento', { ...form.pedido.pagamento, formas });
							}}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{FORMA_PAGAMENTO_TIPO.map((o) => (
									<SelectItem key={o.value} value={o.value}>
										{o.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="w-32">
						<Label>Valor</Label>
						<Input
							type="number"
							step="0.01"
							value={f.valor}
							onChange={(e) => {
								const formas = [...form.pedido.pagamento.formas];
								formas[i] = {
									...formas[i],
									valor: parseFloat(e.target.value) || 0,
								};
								set('pedido.pagamento', { ...form.pedido.pagamento, formas });
							}}
						/>
					</div>
				</div>
			))}
			<div className="space-y-2">
				<Label>Informações adicionais</Label>
				<Textarea
					value={form.informacoesAdicionais}
					onChange={(e) => set('informacoesAdicionais', e.target.value)}
					placeholder="Observações da nota"
					rows={2}
				/>
			</div>
			<div className="border rounded-lg p-4">
				<Label className="mb-2 block">Itens da nota</Label>
				{form.itens.length === 0 ? (
					<p className="text-sm text-muted-foreground">Nenhum item</p>
				) : (
					<div className="space-y-2 max-h-48 overflow-y-auto">
						{form.itens.map((item, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: NfeItem has no guaranteed-unique field (produtoId is optional); this is a read-only summary list rendered in fixed order
							<div key={i} className="flex gap-2 items-center text-sm">
								<span className="flex-1 truncate">{item.descricao}</span>
								<span>Qtd: {item.quantidade}</span>
								<span>R$ {parseFloat(item.valorTotal || '0').toFixed(2)}</span>
							</div>
						))}
					</div>
				)}
			</div>
			<Button onClick={onEmitir} disabled={loading}>
				{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
				Emitir Nota
			</Button>
		</div>
	);
}
