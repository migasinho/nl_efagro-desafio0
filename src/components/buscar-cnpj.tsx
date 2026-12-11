'use client';

import { Loader2, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cnpjValido, type DadosCnpj } from '@/lib/nfe/consulta-cnpj';

const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');

/** Consulta a rota do sistema (Receita via BrasilAPI, CNPJá de reserva). */
export async function buscarDadosCnpj(
	cnpj: string,
): Promise<{ ok: true; dados: DadosCnpj } | { ok: false; error: string }> {
	try {
		const res = await fetch(
			`/api/clientes/consulta-cnpj?cnpj=${soDigitos(cnpj)}`,
			{ credentials: 'include' },
		);
		const data = await res.json().catch(() => ({}));
		if (!res.ok) {
			return {
				ok: false,
				error: data.error || 'Não foi possível consultar o CNPJ.',
			};
		}
		return { ok: true, dados: data as DadosCnpj };
	} catch {
		return { ok: false, error: 'Não foi possível consultar o CNPJ.' };
	}
}

function avisarResultado(dados: DadosCnpj) {
	const situacao = String(dados.situacao ?? '');
	if (situacao && situacao.toUpperCase() !== 'ATIVA') {
		toast.warning(`Dados preenchidos. Situação na Receita: ${situacao}.`);
	} else {
		toast.success('Dados do CNPJ preenchidos. Confira antes de salvar.');
	}
}

/**
 * Busca sozinho quando o campo passa a ter um CNPJ válido (14 números com
 * dígito certo), meio segundo depois de parar de digitar. O CNPJ que já veio
 * preenchido ao abrir não dispara (não sobrescreve o cadastro existente).
 */
export function useCnpjAutomatico(
	documento: string,
	onAchou: (dados: DadosCnpj) => void,
) {
	const digitos = soDigitos(documento);
	const inicial = useRef(digitos);
	const ultimo = useRef<string | null>(null);
	const retorno = useRef(onAchou);
	retorno.current = onAchou;
	const [buscando, setBuscando] = useState(false);
	useEffect(() => {
		if (digitos === inicial.current || ultimo.current === digitos) return;
		if (!cnpjValido(digitos)) return;
		const espera = setTimeout(async () => {
			ultimo.current = digitos;
			setBuscando(true);
			const r = await buscarDadosCnpj(digitos);
			setBuscando(false);
			if (r.ok) {
				retorno.current(r.dados);
				avisarResultado(r.dados);
			} else {
				toast.error(r.error);
			}
		}, 500);
		return () => clearTimeout(espera);
	}, [digitos]);
	/** Novo formulário: o CNPJ de partida não busca; o próximo digitado sim. */
	const reiniciar = useCallback((doc: string) => {
		inicial.current = soDigitos(doc);
		ultimo.current = null;
	}, []);
	return { buscando, reiniciar };
}

/**
 * Botão "Buscar" ao lado do campo de CNPJ: consulta os dados públicos da
 * Receita e entrega para quem chamou preencher o formulário.
 */
export function BuscarCnpjBotao({
	cnpj,
	onAchou,
	buscando: buscandoFora,
}: {
	cnpj: string;
	onAchou: (dados: DadosCnpj) => void;
	/** Busca automática em andamento (useCnpjAutomatico). */
	buscando?: boolean;
}) {
	const [buscandoAqui, setBuscando] = useState(false);
	const buscando = buscandoAqui || !!buscandoFora;
	const buscar = async () => {
		const digitos = soDigitos(cnpj);
		if (digitos.length !== 14) {
			toast.error('Digite os 14 números do CNPJ para buscar.');
			return;
		}
		setBuscando(true);
		const r = await buscarDadosCnpj(digitos);
		setBuscando(false);
		if (!r.ok) {
			toast.error(r.error);
			return;
		}
		onAchou(r.dados);
		avisarResultado(r.dados);
	};
	return (
		<Button
			type="button"
			variant="outline"
			size="icon"
			className="shrink-0"
			onClick={buscar}
			disabled={buscando}
			title="Buscar os dados do CNPJ na Receita"
			aria-label="Buscar os dados do CNPJ na Receita"
		>
			{buscando ? (
				<Loader2 className="h-4 w-4 animate-spin" />
			) : (
				<Search className="h-4 w-4" />
			)}
		</Button>
	);
}
