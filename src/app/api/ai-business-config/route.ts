import { type NextRequest, NextResponse } from 'next/server';
import {
	type AIBusinessConfig,
	DEFAULT_AI_BUSINESS_CONFIG,
} from '@/lib/ai-business-config';
import { buildSystemMessage } from '@/lib/ai-prompt-builder';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

const N8N_BASE_URL = (
	process.env.N8N_BASE_URL || 'http://localhost:5678'
).replace(/\/$/, '');
const N8N_API_KEY = process.env.N8N_API_KEY || '';

function getN8nHeaders(): Record<string, string> {
	return {
		'Content-Type': 'application/json',
		'X-N8N-API-KEY': N8N_API_KEY,
	};
}

/**
 * Campos aceitos pelo PUT /api/v1/workflows/{id} do n8n.
 * A API tem additionalProperties: false, então enviar campos extras causa erro.
 * Settings também tem additionalProperties: false.
 */
const N8N_ALLOWED_SETTINGS_KEYS = new Set([
	'saveExecutionProgress',
	'saveManualExecutions',
	'saveDataErrorExecution',
	'saveDataSuccessExecution',
	'executionTimeout',
	'errorWorkflow',
	'timezone',
	'executionOrder',
	'callerPolicy',
	'callerIds',
	'timeSavedPerExecution',
	'availableInMCP',
]);

function sanitizeN8nSettings(
	settings: Record<string, unknown> | undefined,
): Record<string, unknown> {
	if (!settings) return {};
	const clean: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(settings)) {
		if (N8N_ALLOWED_SETTINGS_KEYS.has(key) && value !== undefined) {
			clean[key] = value;
		}
	}
	return clean;
}

/**
 * Lê o _aiBusinessConfig salvo dentro do campo n8nWorkflowIds (Json).
 * Evita precisar de migration — reutiliza o Json existente.
 */
function extractConfig(workflowIds: Record<string, unknown>): AIBusinessConfig {
	const saved = workflowIds._aiBusinessConfig;
	if (saved && typeof saved === 'object') {
		return {
			...DEFAULT_AI_BUSINESS_CONFIG,
			...(saved as Record<string, unknown>),
		} as AIBusinessConfig;
	}
	return DEFAULT_AI_BUSINESS_CONFIG;
}

/**
 * GET — Retorna a configuração de negócio da IA para a empresa do usuário logado.
 */
export async function GET() {
	try {
		const session = await getSession();
		if (!session?.companyId) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const company = await prisma.company.findUnique({
			where: { id: session.companyId },
			select: { name: true },
		});
		const companyName = company?.name || 'Empresa';

		const instance = await prisma.omniInstance.findFirst({
			where: { companyId: session.companyId, status: { not: 'deleted' } },
			orderBy: { updatedAt: 'desc' },
		});

		if (!instance) {
			return NextResponse.json({
				config: DEFAULT_AI_BUSINESS_CONFIG,
				hasInstance: false,
				hasWorkflow: false,
				companyName,
			});
		}

		const workflowIds =
			(instance.n8nWorkflowIds as Record<string, unknown>) || {};
		const hasWorkflow = !!workflowIds.WorkflowBase;
		const config = extractConfig(workflowIds);

		return NextResponse.json({
			config,
			hasInstance: true,
			hasWorkflow,
			companyName,
		});
	} catch (error) {
		console.error('Erro ao buscar config da IA:', error);
		return NextResponse.json(
			{ error: 'Erro interno do servidor' },
			{ status: 500 },
		);
	}
}

/**
 * PUT — Salva a configuração de negócio e atualiza o prompt no workflow n8n.
 */
export async function PUT(request: NextRequest) {
	try {
		const session = await getSession();
		if (!session?.companyId) {
			return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
		}

		const body = await request.json();
		const config: AIBusinessConfig = {
			...DEFAULT_AI_BUSINESS_CONFIG,
			...body,
		};

		// Buscar instância da empresa
		const instance = await prisma.omniInstance.findFirst({
			where: { companyId: session.companyId, status: { not: 'deleted' } },
			orderBy: { updatedAt: 'desc' },
		});

		if (!instance) {
			return NextResponse.json(
				{
					error:
						'Nenhuma instância Omni encontrada. Configure o Omni Chat primeiro.',
				},
				{ status: 404 },
			);
		}

		// Buscar nome da empresa
		const company = await prisma.company.findUnique({
			where: { id: session.companyId },
			select: { name: true },
		});

		const companyName = company?.name || 'Empresa';

		// Gerar o prompt completo
		const systemMessage = buildSystemMessage(config, companyName);

		// Atualizar workflow no n8n se existir
		const workflowIds =
			(instance.n8nWorkflowIds as Record<string, unknown>) || {};
		const workflowBaseId = workflowIds.WorkflowBase as string | undefined;

		let n8nUpdated = false;
		let n8nError: string | null = null;

		if (workflowBaseId && N8N_API_KEY) {
			try {
				// Buscar workflow atual
				const getRes = await fetch(
					`${N8N_BASE_URL}/api/v1/workflows/${workflowBaseId}`,
					{ headers: getN8nHeaders() },
				);

				if (getRes.ok) {
					const workflow = await getRes.json();
					const nodes = workflow.nodes || [];

					// Encontrar o nó MainRouter (agente principal)
					const mainRouterIndex = nodes.findIndex(
						(node: Record<string, unknown>) =>
							node.type === '@n8n/n8n-nodes-langchain.agent' &&
							node.name === 'MainRouter',
					);

					if (mainRouterIndex !== -1) {
						const node = nodes[mainRouterIndex];
						if (!node.parameters) node.parameters = {};
						const params = node.parameters as Record<string, unknown>;
						if (!params.options) params.options = {};
						const options = params.options as Record<string, unknown>;
						options.systemMessage = systemMessage;

						// n8n PUT API aceita apenas: name, nodes, connections, settings, staticData
						// Tanto o body quanto settings têm additionalProperties: false
						const putBody: Record<string, unknown> = {
							name: workflow.name,
							nodes,
							connections: workflow.connections,
							settings: sanitizeN8nSettings(workflow.settings),
							staticData: workflow.staticData ?? null,
						};

						const putRes = await fetch(
							`${N8N_BASE_URL}/api/v1/workflows/${workflowBaseId}`,
							{
								method: 'PUT',
								headers: getN8nHeaders(),
								body: JSON.stringify(putBody),
							},
						);

						if (putRes.ok) {
							n8nUpdated = true;
						} else {
							const errorText = await putRes.text();
							console.error('Erro ao atualizar workflow n8n (PUT):', errorText);
							n8nError = errorText;
						}
					} else {
						n8nError = 'Nó MainRouter não encontrado no workflow';
						console.warn(n8nError, workflowBaseId);
					}
				} else {
					n8nError = `Não foi possível buscar workflow do n8n: ${getRes.status}`;
					console.warn(n8nError);
				}
			} catch (err) {
				n8nError =
					err instanceof Error ? err.message : 'Erro de conexão com n8n';
				console.error('Erro de conexão com n8n:', err);
			}
		}

		// Salvar config dentro do n8nWorkflowIds (reutiliza campo Json existente)
		const updatedWorkflowIds = {
			...workflowIds,
			_aiBusinessConfig: config,
		} as Record<string, unknown>;
		await prisma.omniInstance.update({
			where: { id: instance.id },
			data: { n8nWorkflowIds: updatedWorkflowIds as any },
		});

		return NextResponse.json({
			success: true,
			n8nUpdated,
			n8nError,
			message: n8nUpdated
				? 'Configurações salvas e prompt da IA atualizado!'
				: `Configurações salvas no banco.${n8nError ? ` Aviso: ${n8nError}` : ''}`,
		});
	} catch (error) {
		console.error('Erro ao salvar config da IA:', error);
		return NextResponse.json(
			{
				error: 'Erro interno do servidor',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
