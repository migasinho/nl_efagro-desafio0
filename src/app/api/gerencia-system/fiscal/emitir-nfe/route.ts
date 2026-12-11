import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAdmin } from '@/lib/fiscal-auth';
import {
	getConfiguracaoFiscal,
	getDadosFiscaisEmpresa,
	incrementNumeroNotaFiscal,
	salvarTentativaNfe,
} from '@/lib/fiscal-db';
import { sincronizarLogoDaEmpresa } from '@/lib/enotas-logo';
import { descricaoItemNfe, unidadeComercialNfe } from '@/lib/nfe-fatura';
import {
	aguardarResultadoNfe,
	mensagemPendencias,
	validarClienteNfe,
	validarEmpresaNfe,
} from '@/lib/nfe-validacao';
import prisma from '@/lib/prisma';

// A emissão espera a resposta da SEFAZ (até ~25s).
export const maxDuration = 60;

const ENOTAS_BASE = 'https://api.enotasgw.com.br';

type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown): JsonRecord =>
	value && typeof value === 'object' && !Array.isArray(value)
		? (value as JsonRecord)
		: {};
const asText = (value: unknown) => (typeof value === 'string' ? value : '');
const onlyDigits = (value: unknown) => asText(value).replace(/\D/g, '');

// NCM "00000000" é o placeholder dos formulários: nunca deve ir para a SEFAZ.
const ncmValido = (value: unknown) => {
	const ncm = onlyDigits(value);
	return ncm.length === 8 && ncm !== '00000000' ? ncm : '';
};

// "Outros" exige descrição na SEFAZ (rejeição 441); o sistema legado usava
// Dinheiro, então valores genéricos/antigos caem nele.
const tipoPagamento = (value: unknown) => {
	const tipo = asText(value);
	return !tipo || tipo === 'Outro' || tipo === 'Outros' ? 'Dinheiro' : tipo;
};

/** Erro de validação do eNotas (4xx) com as mensagens já em texto legível. */
class EnotasValidacaoError extends Error {
	status: number;
	constructor(status: number, corpo: string) {
		let mensagem = corpo;
		try {
			const lista = JSON.parse(corpo);
			if (Array.isArray(lista)) {
				mensagem = lista
					.map((e: { codigo?: string; mensagem?: string }) =>
						[e.codigo, e.mensagem].filter(Boolean).join(': '),
					)
					.join('; ');
			}
		} catch {
			// corpo não-JSON: usa o texto bruto
		}
		super(`eNotas recusou o envio (${status}): ${mensagem}`);
		this.status = status;
	}
}

type EnotasEmitirResponse = {
	id?: string;
	numero?: number;
	chaveAcesso?: string;
	xmlUrl?: string;
};

async function enotasEmitirNfe(empresaId: string, payload: unknown) {
	const apiKey = process.env.ENOTASGW_API_KEY;
	if (!apiKey) throw new Error('ENOTASGW_API_KEY não configurada');

	const res = await fetch(`${ENOTAS_BASE}/v2/empresas/${empresaId}/nf-e`, {
		method: 'POST',
		headers: {
			Authorization: `Basic ${apiKey}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: JSON.stringify(payload),
	});
	if (!res.ok) {
		const errText = await res.text();
		throw new EnotasValidacaoError(res.status, errText);
	}
	// A emissão é assíncrona: o eNotas pode aceitar (2xx) com corpo vazio.
	const text = await res.text();
	if (!text.trim()) return {} as EnotasEmitirResponse;
	try {
		return JSON.parse(text) as EnotasEmitirResponse;
	} catch {
		return {} as EnotasEmitirResponse;
	}
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}

	let body: JsonRecord;
	try {
		body = asRecord(await request.json());
	} catch {
		return NextResponse.json(
			{ error: 'Corpo da requisição inválido' },
			{ status: 400 },
		);
	}

	const pedidoId = asText(body.pedidoId);
	if (!pedidoId) {
		return NextResponse.json(
			{ error: 'pedidoId (id da venda) é obrigatório para emitir NFe' },
			{ status: 400 },
		);
	}

	const venda = await prisma.venda.findFirst({
		where: { id: pedidoId, companyId: auth.companyId },
		select: {
			id: true,
			status: true,
			valorEstimado: true,
			emissaoNfeDesativada: true,
			cliente: {
				select: {
					nome: true,
					cnpj: true,
					cpf: true,
					tipoPessoa: true,
					inscricaoEstadual: true,
					inscricaoMunicipal: true,
					telefone: true,
					email: true,
					cep: true,
					logradouro: true,
					numero: true,
					complemento: true,
					bairro: true,
					municipio: true,
					uf: true,
					codigoMunicipio: true,
					indicadorContribuinteICMS: true,
					suframa: true,
				},
			},
			itens: {
				select: {
					produtoId: true,
					qtdKg: true,
					quantidade: true,
					unidade: true,
					pesoBandejaG: true,
					precoUnitarioEstimado: true,
					totalEstimado: true,
					produto: { select: { nome: true, unidadeVenda: true } },
				},
			},
		},
	});
	if (!venda) {
		return NextResponse.json(
			{ error: 'Venda não encontrada' },
			{ status: 404 },
		);
	}
	if (venda.status === 'CANCELADA') {
		return NextResponse.json(
			{ error: 'Não é possível emitir NFe para uma venda cancelada' },
			{ status: 409 },
		);
	}

	const form = asRecord(body.nfeForm);
	if (body.desativarEmissao === true) {
		await prisma.venda.update({
			where: { id: venda.id },
			data: {
				emissaoNfeDesativada: true,
				descricaoEmissaoNfe:
					asText(body.descricaoEmissao) ||
					'Emissão de NFe desativada para esta venda',
			},
		});
		return NextResponse.json({
			success: true,
			pedidoId,
			emissaoDesativada: true,
			message: 'Emissão desativada para esta venda',
		});
	}
	if (body.reativarEmissao === true) {
		await prisma.venda.update({
			where: { id: venda.id },
			data: { emissaoNfeDesativada: false, descricaoEmissaoNfe: null },
		});
		return NextResponse.json({
			success: true,
			pedidoId,
			emissaoReativada: true,
		});
	}
	if (venda.emissaoNfeDesativada) {
		return NextResponse.json(
			{
				error:
					'A emissão está desativada para esta venda. Reative-a antes de emitir.',
			},
			{ status: 409 },
		);
	}
	if (!process.env.ENOTASGW_API_KEY) {
		return NextResponse.json(
			{
				error:
					'ENOTASGW_API_KEY não configurada. Configure a chave do eNotas para emitir NFe.',
			},
			{ status: 400 },
		);
	}
	if (venda.itens.length === 0) {
		return NextResponse.json(
			{ error: 'A venda precisa ter ao menos um item para emitir NFe' },
			{ status: 400 },
		);
	}

	const dados = await getDadosFiscaisEmpresa(auth.companyId);
	if (!dados?.id_enotas) {
		return NextResponse.json(
			{
				error:
					'Configure os dados fiscais e envie a empresa para o eNotas antes de emitir NFe',
			},
			{ status: 400 },
		);
	}
	if (!dados.emissao_nfe_ativa) {
		return NextResponse.json(
			{
				error:
					'Emissão de NFe está desativada na configuração fiscal da empresa',
			},
			{ status: 400 },
		);
	}
	const config = await getConfiguracaoFiscal(auth.companyId);
	if (!config) {
		return NextResponse.json(
			{
				error:
					'Configuração fiscal não encontrada. Complete a configuração antes de emitir NFe.',
			},
			{ status: 400 },
		);
	}

	const pendencias = mensagemPendencias(
		venda.cliente.nome,
		validarClienteNfe(venda.cliente),
		validarEmpresaNfe(dados, config),
	);
	if (pendencias) {
		return NextResponse.json(
			{ error: pendencias, code: 'DADOS_INCOMPLETOS' },
			{ status: 422 },
		);
	}

	const tipoOperacao = asText(body.tipoOperacao) || 'Saida';
	if (tipoOperacao !== 'Saida') {
		return NextResponse.json(
			{ error: 'Uma venda só pode emitir NFe de saída' },
			{ status: 400 },
		);
	}

	const clienteForm = asRecord(form.cliente);
	const enderecoForm = asRecord(clienteForm.endereco);
	const pedidoForm = asRecord(form.pedido);
	const pagamentoForm = asRecord(pedidoForm.pagamento);
	const formas = Array.isArray(pagamentoForm.formas)
		? pagamentoForm.formas.map(asRecord)
		: [];
	const itensForm = Array.isArray(form.itens) ? form.itens.map(asRecord) : [];
	const itensPorProduto = new Map<string, JsonRecord>(
		itensForm
			.filter((item) => asText(item.produtoId))
			.map((item) => [asText(item.produtoId), item]),
	);

	const documento = onlyDigits(
		venda.cliente.cnpj || venda.cliente.cpf || clienteForm.cpfCnpj,
	);
	const tipoPessoa =
		venda.cliente.tipoPessoa === 'J' ||
		(!venda.cliente.tipoPessoa && documento.length > 11)
			? 'J'
			: 'F';
	const valorTotal = venda.itens.reduce(
		(total, item) => total + Number(item.totalEstimado),
		0,
	);
	const ufCliente = (venda.cliente.uf || asText(enderecoForm.uf)).toUpperCase();
	const foraDoEstado =
		Boolean(ufCliente) && ufCliente !== dados.uf.toUpperCase();
	const cfopSaida = foraDoEstado
		? (config.cfop_saida_fora_estado ?? 6102)
		: (config.cfop_saida_estado ?? 5102);
	const cstIcms = config.icms_situacao_tributaria || '102';
	const cstPis = config.pis_situacao_tributaria || '07';
	const cstCofins = config.cofins_situacao_tributaria || '07';
	const origemIcms = config.icms_origem ?? 0;
	const ncmPadrao = config.ncm_padrao ?? '00000000';
	const ambienteEmissao = dados.ambiente === 2 ? 'Producao' : 'Homologacao';

	const payload = {
		id: pedidoId,
		ambienteEmissao,
		naturezaOperacao: asText(form.naturezaOperacao) || 'Venda',
		tipoOperacao: 'Saida',
		finalidade: asText(form.finalidade) || 'Normal',
		consumidorFinal: true,
		enviarPorEmail: Boolean(venda.cliente.email || clienteForm.email),
		cliente: {
			tipoPessoa,
			nome: venda.cliente.nome,
			email: venda.cliente.email || asText(clienteForm.email) || null,
			telefone:
				onlyDigits(venda.cliente.telefone || clienteForm.telefone) || null,
			cpfCnpj: documento || null,
			indicadorContribuinteICMS:
				venda.cliente.indicadorContribuinteICMS || 'NaoContribuinte',
			inscricaoEstadual: venda.cliente.inscricaoEstadual || null,
			inscricaoMunicipal: venda.cliente.inscricaoMunicipal || null,
			codigoMunicipio: venda.cliente.codigoMunicipio || null,
			suframa: venda.cliente.suframa || null,
			endereco: {
				uf: venda.cliente.uf || asText(enderecoForm.uf) || 'SP',
				cidade: venda.cliente.municipio || asText(enderecoForm.cidade),
				logradouro: venda.cliente.logradouro || asText(enderecoForm.logradouro),
				numero: venda.cliente.numero || asText(enderecoForm.numero) || 'S/N',
				complemento:
					venda.cliente.complemento || asText(enderecoForm.complemento) || null,
				bairro: venda.cliente.bairro || asText(enderecoForm.bairro),
				cep: onlyDigits(venda.cliente.cep || enderecoForm.cep) || '00000000',
				codigoIbgeCidade: onlyDigits(venda.cliente.codigoMunicipio) || null,
			},
		},
		itens: venda.itens.map((item, index) => {
			const itemForm =
				itensPorProduto.get(item.produtoId) ?? itensForm[index] ?? {};
			const quantidade = Number(item.quantidade ?? item.qtdKg) || 1;
			// Bandeja sai como BDJ (quantidade e preço por bandeja), com o peso
			// na descrição — é como o cliente dá entrada na nota.
			const unidadeMedida = unidadeComercialNfe(item.unidade);
			return {
				cfop: asText(itemForm.cfop) || String(cfopSaida),
				codigo: item.produtoId,
				descricao: descricaoItemNfe(
					item.produto.nome,
					unidadeMedida,
					item.pesoBandejaG == null ? null : Number(item.pesoBandejaG),
				),
				ncm:
					ncmValido(itemForm.ncm) || ncmValido(ncmPadrao) || String(ncmPadrao),
				quantidade,
				unidadeMedida,
				valorUnitario: Number(item.precoUnitarioEstimado) || 0,
				frete: 0,
				impostos: {
					icms: { situacaoTributaria: cstIcms, origem: origemIcms },
					pis: { situacaoTributaria: cstPis },
					cofins: { situacaoTributaria: cstCofins },
					...(config.ibs_cbs_classificacao
						? {
								ibsCbs: {
									classificacaoTributaria: config.ibs_cbs_classificacao,
								},
							}
						: {}),
				},
			};
		}),
		pedido: {
			presencaConsumidor:
				asText(pedidoForm.presencaConsumidor) || 'OperacaoPresencial',
			pagamento: {
				tipo: asText(pagamentoForm.tipo) || 'PagamentoAVista',
				formas:
					formas.length > 0
						? formas.map((forma) => {
								const tipo = tipoPagamento(forma.tipo);
								return {
									tipo,
									valor: Number(forma.valor) || 0,
									...(tipo === 'CartaoDeCredito' || tipo === 'CartaoDeDebito'
										? {
												credenciadoraCartao: {
													tipoIntegracaoPagamento:
														'NaoIntegradoAoSistemaDeGestao',
												},
											}
										: {}),
								};
							})
						: [{ tipo: 'Dinheiro', valor: valorTotal }],
			},
		},
		informacoesAdicionais: asText(form.informacoesAdicionais),
	};

	try {
		// DANFE com a logo + dados da empresa. Só reenvia quando mudou e uma
		// falha aqui nunca impede a emissão.
		await sincronizarLogoDaEmpresa(auth.companyId, dados.id_enotas);
		const enviada = await enotasEmitirNfe(dados.id_enotas, payload);
		// Sem corpo na resposta, o id externo enviado (pedidoId) identifica a nota.
		const idEnotas = enviada.id ?? pedidoId;
		const resultado = await aguardarResultadoNfe(dados.id_enotas, idEnotas);
		await salvarTentativaNfe({
			company_id: auth.companyId,
			// Rota legada emite a partir de uma Venda; não há Fatura vinculada.
			pedido_id: pedidoId,
			fatura_id: null,
			id_enotas: idEnotas,
			status: resultado.status,
			numero: resultado.numero,
			serie: dados.serie,
			chave_acesso: resultado.chaveAcesso,
			xml_url: resultado.xmlUrl,
			pdf_url: resultado.pdfUrl,
			protocolo: resultado.protocolo,
			motivo_status: resultado.status === 'rejeitada' ? resultado.motivo : null,
			valor_total: valorTotal,
			nome_cliente: venda.cliente.nome,
		});

		if (resultado.status === 'rejeitada') {
			return NextResponse.json(
				{
					error: `NF-e rejeitada: ${resultado.motivo ?? 'motivo não informado'}`,
					status: 'rejeitada',
					motivo: resultado.motivo,
				},
				{ status: 422 },
			);
		}
		if (resultado.status === 'autorizada') {
			await incrementNumeroNotaFiscal(auth.companyId);
		}

		return NextResponse.json({
			success: true,
			pedidoId,
			status: resultado.status,
			id: idEnotas,
			numero: resultado.numero,
			chaveAcesso: resultado.chaveAcesso,
			xmlUrl: resultado.xmlUrl,
			pdfUrl: resultado.pdfUrl,
		});
	} catch (err) {
		console.error('Erro ao emitir NFe:', err);
		return NextResponse.json(
			{ error: err instanceof Error ? err.message : 'Erro ao emitir NFe' },
			{
				status:
					err instanceof EnotasValidacaoError && err.status < 500 ? 422 : 500,
			},
		);
	}
}
