'use client';

import { Link2, Loader2, Search, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
import {
	COFINS_CST,
	ICMS_CSOSN_SIMPLES,
	ICMS_CST_REGIME_NORMAL,
	ICMS_ORIGEM,
	PIS_COFINS_DEFAULT_BY_REGIME,
	PIS_CST,
	REGIME_TRIBUTARIO_OPTIONS,
} from '@/lib/nfe-constants';

export function VincularEmpresaEnotas({
	companyName,
	idEnotas,
	onVincular,
	loading,
}: {
	companyName: string;
	idEnotas: string | null | undefined;
	onVincular: (empresaId: string) => Promise<void>;
	loading: boolean;
}) {
	const [showResultados, setShowResultados] = useState(false);
	const [empresasEnotas, setEmpresasEnotas] = useState<
		Array<{
			id: string;
			cnpj: string;
			razaoSocial: string;
			nomeFantasia: string;
		}>
	>([]);
	const [loadingEmpresas, setLoadingEmpresas] = useState(false);

	if (idEnotas) {
		return (
			<div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/30 px-3 py-2 text-sm">
				<Badge className="bg-green-600 hover:bg-green-600 shrink-0">
					Cadastrado no eNotas
				</Badge>
				<span className="text-muted-foreground font-mono text-xs truncate max-w-full">
					ID: {idEnotas}
				</span>
			</div>
		);
	}

	return (
		<div className="mb-4 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-950/30 p-4 space-y-3">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">
						Vincular empresa existente no eNotas
					</p>
					<p className="text-xs text-blue-700 dark:text-blue-300">
						A busca usa a razão social e o nome fantasia salvos no sistema
						(salve antes de buscar).
					</p>
					{companyName.trim() ? (
						<p className="text-xs text-blue-600/90 dark:text-blue-400/90 mt-1 truncate">
							Referência: {companyName.trim()}
						</p>
					) : null}
				</div>
				<Button
					variant="outline"
					size="sm"
					className="border-blue-300 dark:border-blue-700 shrink-0"
					disabled={loadingEmpresas || loading}
					onClick={async () => {
						setShowResultados(true);
						setLoadingEmpresas(true);
						try {
							const res = await fetch(
								'/api/gerencia-system/fiscal/empresas-enotas',
								{ credentials: 'include' },
							);
							const data = await res.json().catch(() => ({}));
							if (res.ok && data.empresas && Array.isArray(data.empresas)) {
								setEmpresasEnotas(data.empresas);
							} else {
								setShowResultados(false);
								toast.error(
									data.error ||
										'Não foi possível buscar no eNotas. Salve razão social ou nome fantasia e tente de novo.',
								);
							}
						} catch {
							setShowResultados(false);
							toast.error('Erro ao conectar com eNotas');
						} finally {
							setLoadingEmpresas(false);
						}
					}}
				>
					{loadingEmpresas ? (
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
					) : (
						<Search className="mr-2 h-4 w-4" />
					)}
					Buscar no eNotas
				</Button>
			</div>
			{showResultados && (
				<div className="pt-2 border-t border-blue-200 dark:border-blue-900/50">
					{loadingEmpresas ? (
						<div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300 py-2">
							<Loader2 className="h-4 w-4 animate-spin" />
							Buscando…
						</div>
					) : empresasEnotas.length === 0 ? (
						<p className="text-sm text-blue-700 dark:text-blue-300 py-2">
							Nenhum resultado. Cadastre uma nova empresa com o botão Cadastrar
							abaixo ou ajuste o nome salvo e busque de novo.
						</p>
					) : (
						<div className="space-y-2 max-h-60 overflow-y-auto">
							{empresasEnotas.map((empresa) => (
								<div
									key={empresa.id}
									className="flex items-center justify-between gap-2 p-3 bg-white dark:bg-gray-900 border rounded-lg"
								>
									<div className="min-w-0 flex-1">
										<p className="text-sm font-medium truncate">
											{empresa.razaoSocial ||
												empresa.nomeFantasia ||
												'Sem nome'}
										</p>
										<p className="text-xs text-muted-foreground">
											CNPJ: {empresa.cnpj || 'N/A'}
										</p>
										<p className="text-xs font-mono text-muted-foreground truncate">
											ID: {empresa.id}
										</p>
									</div>
									<Button
										size="sm"
										variant="default"
										className="shrink-0"
										disabled={loading}
										onClick={() => onVincular(empresa.id)}
									>
										<Link2 className="mr-1.5 h-3.5 w-3.5" />
										Vincular
									</Button>
								</div>
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
}

export function ControleFiscalForm({
	dados,
	onSave,
	onEnviarEnotas,
	loading,
}: {
	dados: Record<string, unknown> | null;
	onSave: (data: Record<string, unknown>) => Promise<void>;
	onEnviarEnotas: (payload?: Record<string, unknown>) => Promise<void>;
	loading: boolean;
}) {
	const [formData, setFormData] = useState<Record<string, unknown>>({});
	useEffect(() => {
		if (dados) setFormData({ ...dados });
	}, [dados]);
	const d = formData;
	const jaCadastradoEnotas = !!(dados?.idEnotas ?? dados?.id_enotas);
	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Razão Social *</Label>
					<Input
						value={String(d.razaoSocial ?? '')}
						placeholder="Razão social"
						onChange={(e) => setFormData({ ...d, razaoSocial: e.target.value })}
					/>
				</div>
				<div className="space-y-2">
					<Label>Nome Fantasia *</Label>
					<Input
						value={String(d.nomeFantasia ?? '')}
						placeholder="Nome fantasia"
						onChange={(e) =>
							setFormData({ ...d, nomeFantasia: e.target.value })
						}
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>CNPJ *</Label>
					<Input
						value={String(d.cnpj ?? '')}
						placeholder="Apenas números"
						onChange={(e) =>
							setFormData({ ...d, cnpj: e.target.value.replace(/\D/g, '') })
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>Inscrição Estadual *</Label>
					<Input
						value={String(d.inscricaoEstadual ?? '')}
						placeholder="IE"
						onChange={(e) =>
							setFormData({ ...d, inscricaoEstadual: e.target.value })
						}
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Regime Tributário</Label>
					<Select
						value={String(d.codigoRegimeTributario ?? '1')}
						onValueChange={(v) =>
							setFormData({ ...d, codigoRegimeTributario: parseInt(v, 10) })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{REGIME_TRIBUTARIO_OPTIONS.map((o) => (
								<SelectItem key={o.value} value={String(o.value)}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label>Ambiente</Label>
					<Select
						value={String(d.ambiente ?? '1')}
						onValueChange={(v) =>
							setFormData({ ...d, ambiente: parseInt(v, 10) })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="1">Homologação</SelectItem>
							<SelectItem value="2">Produção</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="grid grid-cols-3 gap-4">
				<div className="space-y-2">
					<Label>Logradouro</Label>
					<Input
						value={String(d.logradouro ?? '')}
						placeholder="Rua, Av..."
						onChange={(e) => setFormData({ ...d, logradouro: e.target.value })}
					/>
				</div>
				<div className="space-y-2">
					<Label>Número</Label>
					<Input
						value={String(d.numero ?? '')}
						placeholder="Nº"
						onChange={(e) => setFormData({ ...d, numero: e.target.value })}
					/>
				</div>
				<div className="space-y-2">
					<Label>Complemento</Label>
					<Input
						value={String(d.complemento ?? '')}
						placeholder="Sala, etc"
						onChange={(e) => setFormData({ ...d, complemento: e.target.value })}
					/>
				</div>
			</div>
			<div className="grid grid-cols-3 gap-4">
				<div className="space-y-2">
					<Label>Bairro</Label>
					<Input
						value={String(d.bairro ?? '')}
						placeholder="Bairro"
						onChange={(e) => setFormData({ ...d, bairro: e.target.value })}
					/>
				</div>
				<div className="space-y-2">
					<Label>Município</Label>
					<Input
						value={String(d.municipio ?? '')}
						placeholder="Cidade"
						onChange={(e) => setFormData({ ...d, municipio: e.target.value })}
					/>
				</div>
				<div className="space-y-2">
					<Label>UF</Label>
					<Input
						value={String(d.uf ?? '')}
						placeholder="SP"
						maxLength={2}
						onChange={(e) =>
							setFormData({ ...d, uf: e.target.value.toUpperCase() })
						}
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>CEP</Label>
					<Input
						value={String(d.cep ?? '')}
						placeholder="Apenas números"
						onChange={(e) =>
							setFormData({ ...d, cep: e.target.value.replace(/\D/g, '') })
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>Telefone</Label>
					<Input
						value={String(d.telefone ?? '')}
						placeholder="(11) 99999-9999"
						onChange={(e) => setFormData({ ...d, telefone: e.target.value })}
					/>
				</div>
			</div>
			<div className="space-y-2">
				<Label>E-mail</Label>
				<Input
					type="email"
					value={String(d.email ?? '')}
					placeholder="contato@empresa.com"
					onChange={(e) => setFormData({ ...d, email: e.target.value })}
				/>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>Série NFe</Label>
					<Input
						type="number"
						value={String(d.serie ?? '1')}
						onChange={(e) =>
							setFormData({ ...d, serie: parseInt(e.target.value, 10) || 1 })
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>Próximo número da nota</Label>
					<Input
						type="number"
						value={String(d.numeroNotaAtual ?? '1')}
						onChange={(e) =>
							setFormData({
								...d,
								numeroNotaAtual: parseInt(e.target.value, 10) || 1,
							})
						}
					/>
				</div>
			</div>
			<div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-100">
				<p className="font-medium mb-2">
					Para emissão de NFe funcionar corretamente:
				</p>
				<ul className="list-disc list-inside space-y-1 text-amber-800 dark:text-amber-200">
					<li>
						Preencha todos os campos obrigatórios (Razão Social, CNPJ, IE,
						endereço completo)
					</li>
					<li>
						Clique em <strong>Salvar</strong> e depois em{' '}
						<strong>{jaCadastradoEnotas ? 'Atualizar' : 'Cadastrar'}</strong>{' '}
						para{' '}
						{jaCadastradoEnotas
							? 'sincronizar os dados com o eNotas'
							: 'registrar no eNotas'}
					</li>
					<li>Envie o certificado digital A1 (.pfx) no card abaixo</li>
					<li>Configure NCM e CFOP na Configuração Fiscal</li>
				</ul>
			</div>

			<div className="flex gap-2">
				<Button onClick={() => onSave(formData)} disabled={loading}>
					{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
					Salvar
				</Button>
				<Button
					variant="outline"
					onClick={async () => {
						// Validação dos campos obrigatórios para cadastro no eNotas
						const obrigatorios = [
							{ campo: 'Razão Social', valor: d.razaoSocial },
							{ campo: 'Nome Fantasia', valor: d.nomeFantasia },
							{ campo: 'CNPJ', valor: d.cnpj },
							{ campo: 'Inscrição Estadual', valor: d.inscricaoEstadual },
							{ campo: 'Logradouro', valor: d.logradouro },
							{ campo: 'Número', valor: d.numero },
							{ campo: 'Bairro', valor: d.bairro },
							{ campo: 'Município', valor: d.municipio },
							{ campo: 'UF', valor: d.uf },
							{ campo: 'CEP', valor: d.cep },
						];
						const faltando = obrigatorios.filter(
							(o) => !o.valor || String(o.valor).trim() === '',
						);
						if (faltando.length > 0) {
							toast.error(
								`Preencha os campos obrigatórios: ${faltando.map((f) => f.campo).join(', ')}`,
							);
							return;
						}
						if (String(d.cnpj ?? '').replace(/\D/g, '').length !== 14) {
							toast.error('CNPJ deve ter 14 dígitos');
							return;
						}
						if (String(d.uf ?? '').trim().length !== 2) {
							toast.error('UF deve ter 2 caracteres (ex: SP)');
							return;
						}
						await onSave(formData);
						await onEnviarEnotas(formData);
					}}
					disabled={loading}
				>
					{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
					{jaCadastradoEnotas ? 'Atualizar' : 'Cadastrar'}
				</Button>
			</div>
		</div>
	);
}

export function CertificadoFiscalForm({
	onUpload,
	loading,
}: {
	onUpload: (formData: FormData) => Promise<void>;
	loading: boolean;
}) {
	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = e.currentTarget;
		const formData = new FormData(form);
		await onUpload(formData);
	};
	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			<div className="space-y-2">
				<Label>Arquivo .pfx ou .p12 *</Label>
				<Input type="file" name="arquivo" accept=".pfx,.p12" required />
			</div>
			<div className="space-y-2">
				<Label>Senha do certificado *</Label>
				<Input type="password" name="senha" placeholder="Senha" required />
			</div>
			<div className="space-y-2">
				<Label>Data de validade (opcional)</Label>
				<Input type="date" name="validade" />
			</div>
			<Button type="submit" disabled={loading}>
				{loading ? (
					<Loader2 className="mr-2 h-4 w-4 animate-spin" />
				) : (
					<Upload className="mr-2 h-4 w-4" />
				)}
				Enviar Certificado
			</Button>
		</form>
	);
}

export function ConfiguracaoFiscalForm({
	config,
	regimeTributario,
	onSave,
	loading,
}: {
	config: Record<string, unknown> | null;
	/** codigo_regime_tributario da empresa (1-4) — usado só para sugerir defaults de PIS/COFINS/ICMS */
	regimeTributario?: number;
	onSave: (data: Record<string, unknown>) => Promise<void>;
	loading: boolean;
}) {
	const [formData, setFormData] = useState<Record<string, unknown>>({});
	useEffect(() => {
		if (config) setFormData({ ...config });
	}, [config]);
	const regimeDefaults =
		PIS_COFINS_DEFAULT_BY_REGIME[regimeTributario ?? 1] ??
		PIS_COFINS_DEFAULT_BY_REGIME[1];
	const isRegimeNormalOuLucroReal =
		regimeTributario === 3 || regimeTributario === 4;
	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>NCM Padrão</Label>
					<Input
						value={String(formData.ncmPadrao ?? '')}
						placeholder="Ex: 00000000"
						onChange={(e) =>
							setFormData({ ...formData, ncmPadrao: e.target.value })
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>CFOP Saída (mesmo estado)</Label>
					<Input
						type="number"
						value={String(formData.cfopSaidaEstado ?? '')}
						placeholder="5101"
						onChange={(e) =>
							setFormData({
								...formData,
								cfopSaidaEstado: parseInt(e.target.value, 10) || undefined,
							})
						}
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>CFOP Saída (fora do estado)</Label>
					<Input
						type="number"
						value={String(formData.cfopSaidaForaEstado ?? '')}
						placeholder="6101"
						onChange={(e) =>
							setFormData({
								...formData,
								cfopSaidaForaEstado: parseInt(e.target.value, 10) || undefined,
							})
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>CFOP Entrada (mesmo estado)</Label>
					<Input
						type="number"
						value={String(formData.cfopEntradaEstado ?? '')}
						placeholder="1102"
						onChange={(e) =>
							setFormData({
								...formData,
								cfopEntradaEstado: parseInt(e.target.value, 10) || undefined,
							})
						}
					/>
				</div>
			</div>
			<div className="space-y-2">
				<Label>CFOP Entrada (fora do estado)</Label>
				<Input
					type="number"
					value={String(formData.cfopEntradaForaEstado ?? '')}
					placeholder="2102"
					onChange={(e) =>
						setFormData({
							...formData,
							cfopEntradaForaEstado: parseInt(e.target.value, 10) || undefined,
						})
					}
				/>
			</div>

			<div className="border-t pt-4 mt-4">
				<p className="text-sm font-medium mb-3 text-muted-foreground">
					Tributação Padrão
				</p>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>ICMS - Situação Tributária</Label>
					<Select
						value={String(
							formData.icmsSituacaoTributaria ??
								(isRegimeNormalOuLucroReal ? '00' : '102'),
						)}
						onValueChange={(v) =>
							setFormData({ ...formData, icmsSituacaoTributaria: v })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="_label_simples" disabled>
								Simples Nacional (CSOSN)
							</SelectItem>
							{ICMS_CSOSN_SIMPLES.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
							<SelectItem value="_label_normal" disabled>
								Regime Normal (CST)
							</SelectItem>
							{ICMS_CST_REGIME_NORMAL.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label>ICMS - Origem da Mercadoria</Label>
					<Select
						value={String(formData.icmsOrigem ?? '0')}
						onValueChange={(v) =>
							setFormData({ ...formData, icmsOrigem: parseInt(v, 10) })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{ICMS_ORIGEM.map((o) => (
								<SelectItem key={o.value} value={String(o.value)}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>PIS - Situação Tributária</Label>
					<Select
						value={String(formData.pisSituacaoTributaria ?? regimeDefaults.cst)}
						onValueChange={(v) =>
							setFormData({ ...formData, pisSituacaoTributaria: v })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{PIS_CST.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-2">
					<Label>COFINS - Situação Tributária</Label>
					<Select
						value={String(
							formData.cofinsSituacaoTributaria ?? regimeDefaults.cst,
						)}
						onValueChange={(v) =>
							setFormData({ ...formData, cofinsSituacaoTributaria: v })
						}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{COFINS_CST.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>PIS - Alíquota (%)</Label>
					<Input
						type="number"
						step="0.01"
						value={String(
							formData.aliquotaPisPadrao ?? regimeDefaults.aliquotaPis,
						)}
						onChange={(e) =>
							setFormData({
								...formData,
								aliquotaPisPadrao: parseFloat(e.target.value) || 0,
							})
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>COFINS - Alíquota (%)</Label>
					<Input
						type="number"
						step="0.01"
						value={String(
							formData.aliquotaCofinsPadrao ?? regimeDefaults.aliquotaCofins,
						)}
						onChange={(e) =>
							setFormData({
								...formData,
								aliquotaCofinsPadrao: parseFloat(e.target.value) || 0,
							})
						}
					/>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-4">
				<div className="space-y-2">
					<Label>% Aprox. Tributos (IBPT)</Label>
					<Input
						type="number"
						step="0.01"
						value={String(formData.percentualAproximadoTributos ?? '')}
						placeholder="Ex: 19.00"
						onChange={(e) =>
							setFormData({
								...formData,
								percentualAproximadoTributos:
									parseFloat(e.target.value) || undefined,
							})
						}
					/>
				</div>
				<div className="space-y-2">
					<Label>IBS/CBS Classificação</Label>
					<Input
						value={String(formData.ibsCbsClassificacao ?? '')}
						placeholder="Ex: 011003"
						onChange={(e) =>
							setFormData({ ...formData, ibsCbsClassificacao: e.target.value })
						}
					/>
				</div>
			</div>

			<Button onClick={() => onSave(formData)} disabled={loading}>
				{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
				Salvar Configuração
			</Button>
		</div>
	);
}

export function PadroesFiscaisForm({
	padroes,
	onSave,
	loading,
}: {
	padroes: Record<string, unknown>[];
	onSave: (padroes: Record<string, unknown>[]) => Promise<void>;
	loading: boolean;
}) {
	const [formPadroes, setFormPadroes] = useState<Record<string, unknown>[]>(
		() => {
			const p = [...padroes];
			while (p.length < 4) p.push({ nome: '', ordem: p.length + 1 });
			return p.slice(0, 4);
		},
	);
	useEffect(() => {
		const p = [...padroes];
		while (p.length < 4) p.push({ nome: '', ordem: p.length + 1 });
		setFormPadroes(p.slice(0, 4));
	}, [padroes]);
	const p = formPadroes;
	return (
		<div className="space-y-4">
			{p.map((padrao, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: array de tamanho fixo (sempre 4 padrões), editado in-place por índice, nunca reordena
				<div key={i} className="p-4 border rounded-lg space-y-2">
					<Label>Padrão {i + 1}</Label>
					<div className="grid grid-cols-2 gap-2">
						<Input
							placeholder="Nome"
							value={String((padrao as Record<string, unknown>).nome ?? '')}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i ? { ...x, nome: e.target.value } : x,
								);
								setFormPadroes(next);
							}}
						/>
						<Input
							placeholder="NCM"
							value={String(
								(padrao as Record<string, unknown>).ncmPadrao ?? '',
							)}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i ? { ...x, ncmPadrao: e.target.value } : x,
								);
								setFormPadroes(next);
							}}
						/>
						<Input
							type="number"
							placeholder="CFOP Saída Estado"
							value={String(
								(padrao as Record<string, unknown>).cfopSaidaEstado ?? '',
							)}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i
										? {
												...x,
												cfopSaidaEstado:
													parseInt(e.target.value, 10) || undefined,
											}
										: x,
								);
								setFormPadroes(next);
							}}
						/>
						<Input
							type="number"
							placeholder="CFOP Saída Fora"
							value={String(
								(padrao as Record<string, unknown>).cfopSaidaForaEstado ?? '',
							)}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i
										? {
												...x,
												cfopSaidaForaEstado:
													parseInt(e.target.value, 10) || undefined,
											}
										: x,
								);
								setFormPadroes(next);
							}}
						/>
					</div>
					<div className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={Boolean((padrao as Record<string, unknown>).principal)}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i ? { ...x, principal: e.target.checked } : x,
								);
								setFormPadroes(next);
							}}
						/>
						<Label className="font-normal">Padrão principal</Label>
						<Input
							type="number"
							className="w-16"
							value={String((padrao as Record<string, unknown>).ordem ?? i + 1)}
							onChange={(e) => {
								const next = p.map((x, j) =>
									j === i
										? { ...x, ordem: parseInt(e.target.value, 10) || i + 1 }
										: x,
								);
								setFormPadroes(next);
							}}
						/>
					</div>
				</div>
			))}
			<Button onClick={() => onSave(p)} disabled={loading}>
				{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
				Salvar Padrões
			</Button>
		</div>
	);
}
