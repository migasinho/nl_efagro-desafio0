import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import {
	emitirNfe,
	enotasErrorResponse,
	enotasErrorStatus,
} from '@/lib/enotas-client';
import {
	getConfiguracaoFiscal,
	getDadosFiscaisEmpresa,
	salvarTentativaNfe,
} from '@/lib/fiscal-db';
import { sincronizarLogoDaEmpresa } from '@/lib/enotas-logo';
import { completarClientePeloCnpj } from '@/lib/nfe/completar-cliente';
import { montarPayloadNfeDaFatura } from '@/lib/nfe-fatura';
import {
	aguardarResultadoNfe,
	mensagemPendencias,
	validarClienteNfe,
	validarEmpresaNfe,
} from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

const schema = z
	.object({
		// entrada manual de NF-e (quando emitida fora) — pula a emissão eNotas
		numeroNfe: z.string().optional().nullable(),
		chaveNfe: z.string().optional().nullable(),
		dataEmissao: z.string().datetime().optional(),
	})
	.optional();

/**
 * POST /api/faturas/:id/emitir
 *
 * Emite a NF-e na SEFAZ via eNotas a partir da fatura, marca a fatura como
 * EMITIDA, gera a conta a receber e marca as vendas como FATURADAS.
 * **NÃO cria nenhum movimento de estoque** (invariante nº1: a baixa já ocorreu
 * no despacho).
 *
 * Se o corpo trouxer `numeroNfe`/`chaveNfe`, entende-se que a nota foi emitida
 * por fora e apenas registra os dados (pula o eNotas).
 */
// A emissão espera a resposta da SEFAZ (até ~25s).
export const maxDuration = 60;

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const body = schema.safeParse(await request.json().catch(() => ({})));
	let manual = body.success ? body.data : undefined;
	let manualNfe = !!(manual?.numeroNfe || manual?.chaveNfe);

	const dataEmissao = manual?.dataEmissao
		? new Date(manual.dataEmissao)
		: new Date();

	// Carrega a fatura (fora da transação) para validar e montar o payload.
	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
		include: {
			cliente: true,
			itens: {
				include: { produto: { select: { nome: true, unidadeVenda: true } } },
			},
		},
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}
	if (fatura.status !== 'RASCUNHO') {
		return NextResponse.json(
			{ error: `Fatura não pode ser emitida (status ${fatura.status}).` },
			{ status: 409 },
		);
	}

	// Já existe NF-e autorizada para esta fatura (ex.: a nota saiu mas a fatura
	// ficou em rascunho): adota a nota em vez de emitir uma segunda.
	if (!manualNfe) {
		const existente = await prisma.nfeEmitida.findFirst({
			where: {
				fatura_id: id,
				company_id: ctx.companyId,
				status: 'autorizada',
			},
			orderBy: { data_emissao: 'desc' },
		});
		if (existente) {
			manual = {
				numeroNfe: String(existente.numero),
				chaveNfe: existente.chave_acesso,
				dataEmissao: manual?.dataEmissao,
			};
			manualNfe = true;
		}
	}

	// ---------------------------------------------------------------------
	// Emissão fiscal (eNotas) — só quando não é entrada manual.
	// ---------------------------------------------------------------------
	let fiscal: {
		numero: number | null;
		chave: string | null;
		xmlUrl: string | null;
		enotasId: string | null;
		serie: number;
		valorTotal: number;
		autorizada: boolean;
	} | null = null;

	// Campos do cliente que a Receita completou nesta emissão (pelo CNPJ).
	let cadastroCompletado: string[] = [];

	if (!manualNfe) {
		const dados = await getDadosFiscaisEmpresa(ctx.companyId);
		if (!dados?.id_enotas) {
			return NextResponse.json(
				{
					error:
						'Configure os dados fiscais da empresa e envie ao eNotas antes de emitir a nota.',
				},
				{ status: 400 },
			);
		}
		if (!dados.emissao_nfe_ativa) {
			return NextResponse.json(
				{ error: 'A emissão de NF-e está desativada no sistema.' },
				{ status: 400 },
			);
		}
		if (fatura.itens.length === 0) {
			return NextResponse.json(
				{ error: 'A fatura não tem itens para emitir.' },
				{ status: 400 },
			);
		}

		const config = await getConfiguracaoFiscal(ctx.companyId);
		// Endereço incompleto num cliente com CNPJ: a Receita completa (e o
		// cadastro fica salvo). Falha na consulta cai nas pendências abaixo.
		const completado = await completarClientePeloCnpj(
			ctx.companyId,
			fatura.cliente,
		).catch(() => ({ cliente: fatura.cliente, completou: [] as string[] }));
		cadastroCompletado = completado.completou;
		fatura.cliente = completado.cliente;
		const pendencias = mensagemPendencias(
			fatura.cliente.nome,
			validarClienteNfe(fatura.cliente),
			validarEmpresaNfe(dados, config),
		);
		if (pendencias) {
			return NextResponse.json(
				{ error: pendencias, code: 'DADOS_INCOMPLETOS', cadastroCompletado },
				{ status: 422 },
			);
		}
		const payload = montarPayloadNfeDaFatura({
			faturaId: fatura.id,
			valorTotal: Number(fatura.valorTotal),
			prazoPagamentoDias: fatura.cliente.prazoPagamentoDias ?? 0,
			cliente: fatura.cliente,
			itens: fatura.itens.map((it) => ({
				produtoId: it.produtoId,
				qtdKg: Number(it.qtdKg),
				precoUnitario: Number(it.precoUnitario),
				total: Number(it.total),
				unidade: it.unidade,
				quantidade: it.quantidade == null ? null : Number(it.quantidade),
				pesoBandejaG: it.pesoBandejaG == null ? null : Number(it.pesoBandejaG),
				precoUnidade: it.precoUnidade == null ? null : Number(it.precoUnidade),
				produto: it.produto,
			})),
			dados,
			config,
		});

		try {
			// DANFE com a logo + dados da empresa. Só reenvia quando mudou e uma
			// falha aqui nunca impede a emissão.
			await sincronizarLogoDaEmpresa(ctx.companyId, dados.id_enotas);
			const enviada = await emitirNfe(dados.id_enotas, payload);
			// A emissão é assíncrona (corpo vazio): o id externo enviado identifica a nota.
			const idEnotas = enviada.id ?? String(payload.id);
			const resultado = await aguardarResultadoNfe(dados.id_enotas, idEnotas);
			await salvarTentativaNfe({
				company_id: ctx.companyId,
				pedido_id: null,
				fatura_id: fatura.id,
				id_enotas: idEnotas,
				status: resultado.status,
				numero: resultado.numero,
				serie: dados.serie,
				chave_acesso: resultado.chaveAcesso,
				xml_url: resultado.xmlUrl,
				pdf_url: resultado.pdfUrl,
				protocolo: resultado.protocolo,
				motivo_status:
					resultado.status === 'rejeitada' ? resultado.motivo : null,
				valor_total: Number(fatura.valorTotal),
				nome_cliente: fatura.cliente.nome,
			});
			if (resultado.status === 'rejeitada') {
				// Fatura continua RASCUNHO: nada financeiro é criado.
				return NextResponse.json(
					{
						error: `NF-e rejeitada: ${resultado.motivo ?? 'motivo não informado'}`,
						status: 'rejeitada',
						motivo: resultado.motivo,
					},
					{ status: 422 },
				);
			}
			fiscal = {
				numero: resultado.numero,
				chave: resultado.chaveAcesso,
				xmlUrl: resultado.xmlUrl,
				enotasId: idEnotas,
				serie: dados.serie,
				valorTotal: Number(fatura.valorTotal),
				autorizada: resultado.status === 'autorizada',
			};
		} catch (error) {
			// Loga a falha; a fatura continua RASCUNHO.
			await prisma
				.$executeRawUnsafe(
					`INSERT INTO "NfeLog" ("id","company_id","fatura_id","acao","erro_mensagem")
					 VALUES ($1,$2,$3,$4,$5)`,
					crypto.randomUUID(),
					ctx.companyId,
					fatura.id,
					'emitir_nfe_fatura',
					error instanceof Error ? error.message : 'erro',
				)
				.catch(() => {});
			return NextResponse.json(enotasErrorResponse(error), {
				status: enotasErrorStatus(error),
			});
		}
	}

	// ---------------------------------------------------------------------
	// Estado financeiro (atômico). A emissão fiscal já ocorreu acima.
	// ---------------------------------------------------------------------
	const numeroNfeFinal = manualNfe
		? (manual?.numeroNfe ?? null)
		: fiscal?.numero != null
			? String(fiscal.numero)
			: null;
	const chaveNfeFinal = manualNfe ? (manual?.chaveNfe ?? null) : fiscal?.chave;

	try {
		const result = await prisma.$transaction(async (tx) => {
			await tx.$queryRawUnsafe(
				`SELECT "id" FROM "faturas" WHERE "id" = $1 AND "companyId" = $2 FOR UPDATE`,
				id,
				ctx.companyId,
			);
			const atual = await tx.fatura.findFirst({
				where: { id, companyId: ctx.companyId },
				select: { status: true },
			});
			if (!atual) throw new Error('FATURA_NAO_ENCONTRADA');
			if (atual.status !== 'RASCUNHO')
				throw new Error(`FATURA_STATUS:${atual.status}`);

			const vencimento = new Date(dataEmissao);
			vencimento.setDate(
				vencimento.getDate() + (fatura.cliente.prazoPagamentoDias ?? 0),
			);

			const emitida = await tx.fatura.update({
				where: { id },
				data: {
					status: 'EMITIDA',
					dataEmissao,
					vencimento,
					numeroNfe: numeroNfeFinal,
					chaveNfe: chaveNfeFinal ?? null,
					enotasId: fiscal?.enotasId ?? undefined,
				},
			});

			const conta = await tx.contaReceber.create({
				data: {
					companyId: ctx.companyId,
					faturaId: id,
					clienteId: fatura.clienteId,
					valor: fatura.valorTotal,
					vencimento,
					status: 'ABERTA',
				},
			});

			await tx.venda.updateMany({
				where: { faturaId: id, companyId: ctx.companyId },
				data: { status: 'FATURADA' },
			});

			// Registro fiscal + numeração (apenas emissão via eNotas)
			if (fiscal) {
				// O registro da NfeEmitida já foi gravado ao receber a resposta da SEFAZ.
				if (fiscal.autorizada) {
					await tx.$executeRawUnsafe(
						`UPDATE "DadosFiscaisEmpresa" SET "numero_nota_atual" = "numero_nota_atual" + 1, "updated_at" = $2 WHERE "company_id" = $1`,
						ctx.companyId,
						new Date(),
					);
				}
			}

			return { fatura: emitida, contaReceber: conta };
		});
		return NextResponse.json({ ...result, cadastroCompletado });
	} catch (error) {
		const message = error instanceof Error ? error.message : '';
		if (message === 'FATURA_NAO_ENCONTRADA')
			return NextResponse.json(
				{ error: 'Fatura não encontrada' },
				{ status: 404 },
			);
		if (message.startsWith('FATURA_STATUS:'))
			return NextResponse.json(
				{
					error: `Fatura não pode ser emitida (status ${message.split(':')[1]}).`,
				},
				{ status: 409 },
			);
		throw error;
	}
}
