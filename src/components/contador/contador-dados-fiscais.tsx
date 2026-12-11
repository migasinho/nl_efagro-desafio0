'use client';

import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
	ConfiguracaoFiscalForm,
	ControleFiscalForm,
	PadroesFiscaisForm,
} from '@/components/controle-fiscal-forms';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';

type Registro = Record<string, unknown>;

const FISCAL = '/api/gerencia-system/fiscal';

async function pedir(url: string, corpo?: unknown) {
	const res = await fetch(url, {
		method: corpo === undefined ? 'GET' : 'POST',
		headers:
			corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: corpo === undefined ? undefined : JSON.stringify(corpo),
		credentials: 'include',
	});
	const json = await res.json().catch(() => null);
	return { ok: res.ok, json };
}

/**
 * Dados fiscais para o contador: empresa, configuração fiscal e padrões.
 * Reaproveita os formulários do controle fiscal do administrador; não expõe
 * emissão, cancelamento, certificado nem o liga/desliga da emissão.
 */
export function ContadorDadosFiscais() {
	const [dados, setDados] = useState<Registro | null>(null);
	const [config, setConfig] = useState<Registro | null>(null);
	const [padroes, setPadroes] = useState<Registro[]>([]);
	const [carregando, setCarregando] = useState(true);
	const [salvando, setSalvando] = useState(false);

	const carregar = useCallback(async () => {
		setCarregando(true);
		try {
			const [d, c, p] = await Promise.all([
				pedir(`${FISCAL}/dados-empresa`),
				pedir(`${FISCAL}/configuracao`),
				pedir(`${FISCAL}/padroes`),
			]);
			setDados(d.ok ? d.json : null);
			setConfig(c.ok ? c.json : null);
			setPadroes(p.ok && Array.isArray(p.json) ? p.json : []);
		} catch {
			toast.error('Erro ao carregar dados fiscais');
		} finally {
			setCarregando(false);
		}
	}, []);

	useEffect(() => {
		void carregar();
	}, [carregar]);

	const executar = async (acao: () => Promise<void>, erro: string) => {
		setSalvando(true);
		try {
			await acao();
		} catch {
			toast.error(erro);
		} finally {
			setSalvando(false);
		}
	};

	if (carregando) {
		return (
			<Card>
				<CardContent className="flex items-center justify-center py-12">
					<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
				</CardContent>
			</Card>
		);
	}

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader>
					<CardTitle>Dados da empresa</CardTitle>
					<CardDescription>
						Razão social, endereço, regime, série e numeração. Depois de salvar,
						use "Atualizar" para enviar as mudanças ao eNotas.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ControleFiscalForm
						dados={dados}
						loading={salvando}
						onSave={(data) =>
							executar(async () => {
								const r = await pedir(`${FISCAL}/dados-empresa`, data);
								if (r.ok) {
									setDados(r.json);
									toast.success('Dados salvos');
								} else {
									toast.error(r.json?.error || 'Erro ao salvar');
								}
							}, 'Erro ao salvar dados')
						}
						onEnviarEnotas={(override) =>
							executar(async () => {
								const r = await pedir(
									`${FISCAL}/empresas-enotas`,
									override ?? { ...dados, ...config },
								);
								if (r.ok) {
									toast.success('Empresa atualizada no eNotas');
									await carregar();
								} else {
									toast.error(
										r.json?.error || 'Falha ao enviar a empresa ao eNotas',
									);
								}
							}, 'Erro ao enviar ao eNotas')
						}
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Configuração fiscal</CardTitle>
					<CardDescription>
						NCM padrão, CFOP, CST e alíquotas usados na emissão das notas.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ConfiguracaoFiscalForm
						config={config}
						regimeTributario={Number(dados?.codigoRegimeTributario ?? 1)}
						loading={salvando}
						onSave={(data) =>
							executar(async () => {
								const r = await pedir(`${FISCAL}/configuracao`, data);
								if (r.ok) {
									setConfig(r.json);
									toast.success('Configuração salva');
								} else {
									toast.error(r.json?.error || 'Erro ao salvar');
								}
							}, 'Erro ao salvar configuração')
						}
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Padrões fiscais</CardTitle>
					<CardDescription>
						Até 4 padrões de NCM/CFOP para diferentes tipos de venda.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<PadroesFiscaisForm
						padroes={padroes}
						loading={salvando}
						onSave={(lista) =>
							executar(async () => {
								const r = await pedir(`${FISCAL}/padroes`, { padroes: lista });
								if (r.ok) {
									setPadroes(r.json);
									toast.success('Padrões salvos');
								} else {
									toast.error(r.json?.error || 'Erro ao salvar');
								}
							}, 'Erro ao salvar padrões')
						}
					/>
				</CardContent>
			</Card>
		</div>
	);
}
