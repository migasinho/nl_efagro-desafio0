import { enviarEmailContadorMensal } from '@/lib/email';
import { getContadorFiscal, marcarEnvioContador } from '@/lib/fiscal-db';
import {
	ExportacaoGrandeError,
	montarZipNfes,
	NenhumaNotaError,
} from '@/lib/nfe-exportar';
import prisma from '@/lib/prisma';

/** Limite prático de anexo (Gmail/SMTP costumam aceitar até ~25 MB). */
const MAX_ANEXO_BYTES = 20 * 1024 * 1024;

const STATUS_FECHAMENTO = ['autorizada', 'cancelada'];

export function ultimoDiaDoMes(periodo: string): string {
	const [ano, m] = periodo.split('-').map(Number);
	const dia = new Date(Date.UTC(ano, m, 0)).getUTCDate();
	return `${periodo}-${String(dia).padStart(2, '0')}`;
}

/** Mês anterior ao de `agora`, no fuso de Brasília (YYYY-MM). */
export function mesAnterior(agora = new Date()): string {
	const hoje = agora.toLocaleDateString('sv-SE', {
		timeZone: 'America/Sao_Paulo',
	});
	const [ano, mes] = hoje.split('-').map(Number);
	const d = new Date(Date.UTC(ano, mes - 2, 1));
	return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export interface ResultadoEnvio {
	ok: boolean;
	periodo: string;
	notas?: number;
	erro?: string;
}

/**
 * Envia ao contador o resumo do mês (ZIP com XML, DANFE e índice). Grava o
 * resultado em ContadorFiscal: `ultimo_envio_periodo` só avança no sucesso,
 * para o cron tentar de novo se falhar.
 */
export async function enviarResumoMensal(
	companyId: string,
	periodo: string,
): Promise<ResultadoEnvio> {
	const contador = await getContadorFiscal(companyId);
	if (!contador?.email) {
		return { ok: false, periodo, erro: 'Cadastre o e-mail do contador.' };
	}
	const empresa =
		(
			await prisma.company.findUnique({
				where: { id: companyId },
				select: { name: true },
			})
		)?.name ?? 'Empresa';

	const finalizar = async (r: ResultadoEnvio): Promise<ResultadoEnvio> => {
		await marcarEnvioContador(companyId, {
			periodo,
			erro: r.ok ? null : (r.erro ?? 'erro'),
		});
		return r;
	};

	try {
		const de = `${periodo}-01`;
		const ate = ultimoDiaDoMes(periodo);
		let zip: Awaited<ReturnType<typeof montarZipNfes>> | null = null;
		let somenteXml = false;
		let semNotas = false;
		try {
			zip = await montarZipNfes(companyId, de, ate, STATUS_FECHAMENTO);
			if (zip.zip.length > MAX_ANEXO_BYTES) {
				zip = await montarZipNfes(companyId, de, ate, STATUS_FECHAMENTO, {
					somenteXml: true,
				});
				somenteXml = true;
			}
		} catch (err) {
			if (err instanceof NenhumaNotaError) semNotas = true;
			else if (err instanceof ExportacaoGrandeError) {
				return finalizar({ ok: false, periodo, erro: err.message });
			} else throw err;
		}
		if (zip && zip.zip.length > MAX_ANEXO_BYTES) {
			return finalizar({
				ok: false,
				periodo,
				erro: 'Arquivo acima de 20 MB mesmo só com XMLs; baixe pela área do contador.',
			});
		}

		const envio = await enviarEmailContadorMensal({
			para: contador.email,
			empresa,
			periodo,
			totalNotas: zip?.total ?? 0,
			faltantes: (zip?.semXml.length ?? 0) + (zip?.semPdf.length ?? 0),
			somenteXml,
			semNotas,
			arquivoZip: zip ? Buffer.from(zip.zip) : undefined,
		});
		if (!envio.success) {
			return finalizar({ ok: false, periodo, erro: envio.error });
		}
		return finalizar({ ok: true, periodo, notas: zip?.total ?? 0 });
	} catch (err) {
		console.error('Erro no resumo mensal do contador:', err);
		return finalizar({
			ok: false,
			periodo,
			erro: err instanceof Error ? err.message : 'Erro inesperado',
		});
	}
}
