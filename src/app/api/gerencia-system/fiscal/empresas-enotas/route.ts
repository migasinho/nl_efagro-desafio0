import { type NextRequest, NextResponse } from 'next/server';
import {
	buscarEmpresasEnotas,
	EnotasApiError,
	enotasErrorResponse,
	enotasErrorStatus,
	extractEnotasId,
	incluirAlterarEmpresa,
} from '@/lib/enotas-client';
import { requireFiscalAccess } from '@/lib/fiscal-auth';
import {
	getDadosFiscaisEmpresaAny,
	insertNfeLog,
	updateDadosFiscaisEmpresa,
} from '@/lib/fiscal-db';

// ---------------------------------------------------------------------------
// GET — buscar empresas no eNotas filtradas pelo nome salvo localmente
// ---------------------------------------------------------------------------
export async function GET() {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	try {
		const local = await getDadosFiscaisEmpresaAny(companyId);
		const razao = (local?.razao_social ?? '').trim();
		const fantasia = (local?.nome_fantasia ?? '').trim();
		if (!razao && !fantasia) {
			return NextResponse.json(
				{
					empresas: [],
					error:
						'Informe e salve a Razão Social ou Nome Fantasia antes de buscar no eNotas.',
				},
				{ status: 400 },
			);
		}

		let empresas = razao
			? await buscarEmpresasEnotas({
					searchBy: 'razao_social',
					searchTerm: razao,
					pageNumber: 0,
					pageSize: 10,
				})
			: [];

		if (
			empresas.length === 0 &&
			fantasia &&
			fantasia.toLowerCase() !== razao.toLowerCase()
		) {
			empresas = await buscarEmpresasEnotas({
				searchBy: 'nome_fantasia',
				searchTerm: fantasia,
				pageNumber: 0,
				pageSize: 10,
			});
		}

		return NextResponse.json({ empresas });
	} catch (err) {
		console.error('Erro ao buscar empresas eNotas:', err);
		return NextResponse.json(enotasErrorResponse(err), {
			status: enotasErrorStatus(err),
		});
	}
}

// ---------------------------------------------------------------------------
// POST — cadastrar ou atualizar empresa no eNotas
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
	const auth = await requireFiscalAccess();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const body = await request.json();
	const dados = body as Record<string, unknown>;

	const existing = await getDadosFiscaisEmpresaAny(companyId);
	const numeroNota = dados.numeroNotaAtual ?? existing?.numero_nota_atual ?? 1;
	const serie = dados.serie ?? existing?.serie ?? 1;
	const seqLote = 1;
	const blocoNfe = {
		sequencialNFe: numeroNota,
		serieNFe: String(serie),
		sequencialLoteNFe: seqLote,
	};
	const empresaPayload = {
		cnpj: String(dados.cnpj ?? '').replace(/\D/g, ''),
		inscricaoEstadual: String(dados.inscricaoEstadual ?? ''),
		inscricaoMunicipal: dados.inscricaoMunicipal
			? String(dados.inscricaoMunicipal)
			: null,
		razaoSocial: String(dados.razaoSocial ?? ''),
		nomeFantasia: String(dados.nomeFantasia ?? ''),
		optanteSimplesNacional: (dados.codigoRegimeTributario ?? 1) === 1,
		email: dados.email ? String(dados.email) : null,
		telefoneComercial: dados.telefone
			? String(dados.telefone).replace(/\D/g, '')
			: null,
		endereco: {
			uf: String(dados.uf ?? ''),
			cidade: String(dados.municipio ?? ''),
			logradouro: String(dados.logradouro ?? ''),
			numero: String(dados.numero ?? ''),
			complemento: dados.complemento ? String(dados.complemento) : null,
			bairro: String(dados.bairro ?? ''),
			cep: String(dados.cep ?? '').replace(/\D/g, ''),
		},
		emissaoNFeProduto: {
			ambienteHomologacao: blocoNfe,
			ambienteProducao: blocoNfe,
		},
	};

	try {
		if (existing?.id_enotas) {
			// UPDATE — empresa já cadastrada
			await incluirAlterarEmpresa(empresaPayload, existing.id_enotas);

			await insertNfeLog(companyId, {
				acao: 'empresa_update',
				status_code: 200,
			}).catch(() => {});

			return NextResponse.json({ id: existing.id_enotas, updated: true });
		}

		// CREATE — nova empresa no eNotas
		const rawResponse = await incluirAlterarEmpresa(empresaPayload);
		const enotasId = extractEnotasId(rawResponse);

		console.log(
			'[eNotas] POST /v2/empresas → extracted id:',
			enotasId ?? 'null',
			'| response type:',
			typeof rawResponse,
		);

		if (!enotasId) {
			console.error(
				'[eNotas] Não foi possível extrair o ID da empresa da resposta:',
				JSON.stringify(rawResponse),
			);

			await insertNfeLog(companyId, {
				acao: 'empresa_create',
				status_code: 200,
				erro_mensagem: 'ID não extraído da resposta eNotas',
				resposta_enotas: JSON.stringify(rawResponse),
			}).catch(() => {});

			return NextResponse.json(
				{
					error:
						'Empresa registrada no eNotas mas o ID não foi retornado. Use "Vincular existente" para vincular manualmente.',
					rawResponse: JSON.stringify(rawResponse),
				},
				{ status: 500 },
			);
		}

		await updateDadosFiscaisEmpresa(companyId, { id_enotas: enotasId });

		await insertNfeLog(companyId, {
			acao: 'empresa_create',
			status_code: 200,
			resposta_enotas: JSON.stringify(rawResponse),
		}).catch(() => {});

		return NextResponse.json({ id: enotasId, updated: false });
	} catch (err) {
		console.error('Erro ao enviar empresa para eNotas:', err);

		await insertNfeLog(companyId, {
			acao: 'empresa_cadastro',
			status_code: err instanceof EnotasApiError ? err.statusCode : 500,
			erro_codigo:
				err instanceof EnotasApiError
					? (err.errorCode ?? undefined)
					: undefined,
			erro_mensagem: err instanceof Error ? err.message : 'Erro desconhecido',
			resposta_enotas:
				err instanceof EnotasApiError ? err.rawResponse : undefined,
		}).catch(() => {});

		return NextResponse.json(enotasErrorResponse(err), {
			status: enotasErrorStatus(err),
		});
	}
}
