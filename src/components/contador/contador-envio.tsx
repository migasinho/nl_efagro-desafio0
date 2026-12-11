'use client';

import { Loader2, Send } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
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
import { Switch } from '@/components/ui/switch';

interface ContadorConfig {
	nome: string | null;
	email: string;
	envioMensal: boolean;
	ultimoEnvioPeriodo: string | null;
	ultimoEnvioEm: string | null;
	ultimoEnvioErro: string | null;
}

const API = '/api/gerencia-system/fiscal/contador';

const mesAnterior = () => {
	const hoje = new Date().toLocaleDateString('sv-SE', {
		timeZone: 'America/Sao_Paulo',
	});
	const [ano, mes] = hoje.split('-').map(Number);
	const d = new Date(Date.UTC(ano, mes - 2, 1));
	return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

/** Cadastro do contador e envio do resumo mensal (XML + DANFE) por e-mail. */
export function ContadorEnvio() {
	const [carregando, setCarregando] = useState(true);
	const [salvando, setSalvando] = useState(false);
	const [enviando, setEnviando] = useState(false);
	const [nome, setNome] = useState('');
	const [email, setEmail] = useState('');
	const [envioMensal, setEnvioMensal] = useState(false);
	const [status, setStatus] = useState<ContadorConfig | null>(null);
	const [mes, setMes] = useState(mesAnterior());

	const carregar = useCallback(async () => {
		try {
			const res = await fetch(API, { credentials: 'include' });
			const c: ContadorConfig | null = res.ok ? await res.json() : null;
			setStatus(c);
			setNome(c?.nome ?? '');
			setEmail(c?.email ?? '');
			setEnvioMensal(c?.envioMensal ?? false);
		} finally {
			setCarregando(false);
		}
	}, []);

	useEffect(() => {
		void carregar();
	}, [carregar]);

	const salvar = async () => {
		setSalvando(true);
		try {
			const res = await fetch(API, {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ nome, email, envioMensal }),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(data.error || 'Erro ao salvar');
				return;
			}
			setStatus(data);
			toast.success('Contador salvo');
		} finally {
			setSalvando(false);
		}
	};

	const enviarAgora = async () => {
		setEnviando(true);
		try {
			const res = await fetch(`${API}/enviar`, {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ mes }),
			});
			const data = await res.json().catch(() => ({}));
			if (res.ok) {
				toast.success(
					data.notas
						? `Resumo enviado (${data.notas} nota(s))`
						: 'E-mail enviado (sem notas no período)',
				);
			} else {
				toast.error(data.erro || data.error || 'Não foi possível enviar');
			}
			await carregar();
		} finally {
			setEnviando(false);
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
		<Card>
			<CardHeader>
				<CardTitle>Contador — envio por e-mail</CardTitle>
				<CardDescription>
					Todo dia 2, o sistema envia o ZIP do mês anterior (XML, DANFE e
					índice) para o e-mail abaixo. Notas autorizadas e canceladas.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="space-y-2">
						<Label htmlFor="contador-nome">Nome do contador</Label>
						<Input
							id="contador-nome"
							value={nome}
							onChange={(e) => setNome(e.target.value)}
							placeholder="Nome ou escritório"
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="contador-email">E-mail(s) *</Label>
						<Input
							id="contador-email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="contador@escritorio.com.br (até 5, separados por vírgula)"
						/>
					</div>
				</div>
				<div className="flex items-center justify-between rounded-lg border p-3">
					<div>
						<p className="text-sm font-medium">Envio mensal automático</p>
						<p className="text-xs text-muted-foreground">
							Desligado, só o botão "Enviar agora" dispara o e-mail.
						</p>
					</div>
					<Switch checked={envioMensal} onCheckedChange={setEnvioMensal} />
				</div>
				<Button onClick={salvar} disabled={salvando || !email.trim()}>
					{salvando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
					Salvar
				</Button>

				<div className="space-y-2 border-t pt-4">
					<p className="text-sm font-medium">Enviar agora</p>
					<div className="flex flex-wrap items-center gap-2">
						<Input
							type="month"
							value={mes}
							onChange={(e) => setMes(e.target.value)}
							className="w-[170px]"
						/>
						<Button
							variant="outline"
							onClick={enviarAgora}
							disabled={enviando || !status?.email}
						>
							{enviando ? (
								<Loader2 className="mr-1 h-4 w-4 animate-spin" />
							) : (
								<Send className="mr-1 h-4 w-4" />
							)}
							Enviar resumo do mês
						</Button>
					</div>
					{!status?.email ? (
						<p className="text-xs text-muted-foreground">
							Salve o e-mail do contador para habilitar o envio.
						</p>
					) : null}
					{status?.ultimoEnvioEm ? (
						<p className="text-xs text-muted-foreground">
							Último envio bem-sucedido: {status.ultimoEnvioPeriodo} (
							{new Date(status.ultimoEnvioEm).toLocaleString('pt-BR', {
								timeZone: 'America/Sao_Paulo',
							})}
							)
						</p>
					) : null}
					{status?.ultimoEnvioErro ? (
						<p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
							Último envio falhou: {status.ultimoEnvioErro}
						</p>
					) : null}
				</div>
			</CardContent>
		</Card>
	);
}
