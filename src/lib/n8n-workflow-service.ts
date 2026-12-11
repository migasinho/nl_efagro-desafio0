/**
 * Serviço para criação programática de workflows n8n
 * Cria 2 workflows de IA para cada empresa: WorkflowBase + Previas
 */

import crypto from 'node:crypto';

const N8N_BASE_URL = (
	process.env.N8N_BASE_URL || 'http://localhost:5678'
).replace(/\/$/, '');
const N8N_WEBHOOK_BASE_URL = (
	process.env.N8N_WEBHOOK_BASE_URL ||
	'https://n8n_metalaser-n8n-webhook.1nwz76.easypanel.host'
).replace(/\/$/, '');
const N8N_API_KEY = process.env.N8N_API_KEY || '';

interface N8nWorkflowResponse {
	id: string;
	name: string;
	active: boolean;
	nodes?: any[];
	connections?: any;
	settings?: any;
}

interface N8nTagResponse {
	id: string;
	name: string;
}

export interface WorkflowCreationParams {
	companyName: string;
	zapiInstanceId: string;
	zapiInstanceToken: string;
	zapiClientToken: string;
	supabaseUrl?: string;
	supabaseKey?: string;
	postgresDirectUrl?: string;
	appWebhookBaseUrl: string;
	omniApiKey?: string;
}

export interface WorkflowCreationResult {
	tagId: string | null;
	workflowIds: Record<string, string>;
	credentialIds: Record<string, string>;
	mainWebhookUrl: string;
}

interface N8nCredentialResponse {
	id: string;
	name: string;
	type: string;
}

// Os 2 workflows reais (ordem importa: Previas primeiro, WorkflowBase segundo)
const WORKFLOW_TEMPLATES = ['Previas', 'WorkflowBase'] as const;
type WorkflowTemplateName = (typeof WORKFLOW_TEMPLATES)[number];

function getHeaders(): Record<string, string> {
	return {
		'Content-Type': 'application/json',
		'X-N8N-API-KEY': N8N_API_KEY,
	};
}

/**
 * Cria ou encontra uma tag no n8n para organizar workflows por empresa
 */
async function getOrCreateTag(companyName: string): Promise<string | null> {
	const tagName = `empresa_${companyName.replace(/\s+/g, '_').toLowerCase()}`;

	// 1. Buscar tags existentes com limite alto (n8n default é 100, max 250)
	const listRes = await fetch(`${N8N_BASE_URL}/api/v1/tags?limit=250`, {
		method: 'GET',
		headers: getHeaders(),
	});

	if (listRes.ok) {
		const data = await listRes.json();
		const tags = data.data || data;
		const existing = (Array.isArray(tags) ? tags : []).find(
			(t: any) => t.name === tagName,
		);
		if (existing) return existing.id;
	}

	// 2. Criar tag
	const createRes = await fetch(`${N8N_BASE_URL}/api/v1/tags`, {
		method: 'POST',
		headers: getHeaders(),
		body: JSON.stringify({ name: tagName }),
	});

	if (createRes.ok) {
		const tag: N8nTagResponse = await createRes.json();
		return tag.id;
	}

	// 3. 409 Conflict — tag já existe, tentar extrair ID
	if (createRes.status === 409) {
		// 3a. Tentar extrair ID do body da resposta 409
		try {
			const conflictBody = await createRes.json();
			const conflictId =
				conflictBody?.id || conflictBody?.data?.id || conflictBody?.tag?.id;
			if (conflictId) {
				console.log(
					`🏷️ [n8n] Tag "${tagName}" encontrada no body da resposta 409: ${conflictId}`,
				);
				return conflictId;
			}
		} catch {
			// Body não era JSON — continuar para retry
		}

		// 3b. Retry GET com limite alto
		const retryRes = await fetch(`${N8N_BASE_URL}/api/v1/tags?limit=250`, {
			method: 'GET',
			headers: getHeaders(),
		});
		if (retryRes.ok) {
			const retryData = await retryRes.json();
			const retryTags = retryData.data || retryData;
			const found = (Array.isArray(retryTags) ? retryTags : []).find(
				(t: any) => t.name === tagName,
			);
			if (found) return found.id;
		}

		// 3c. Não conseguiu resolver — criar tag com sufixo aleatório
		const suffix = Math.floor(Math.random() * 10000);
		const fallbackName = `${tagName}_${suffix}`;
		console.warn(
			`⚠️ [n8n] Tag "${tagName}" existe (409) mas não foi possível resolver seu ID. Criando com sufixo: ${fallbackName}`,
		);
		const fallbackRes = await fetch(`${N8N_BASE_URL}/api/v1/tags`, {
			method: 'POST',
			headers: getHeaders(),
			body: JSON.stringify({ name: fallbackName }),
		});
		if (fallbackRes.ok) {
			const fallbackTag: N8nTagResponse = await fallbackRes.json();
			return fallbackTag.id;
		}
		console.warn(
			`⚠️ [n8n] Falha ao criar tag fallback "${fallbackName}". Pulando atribuição de tag.`,
		);
		return null;
	}

	// 4. Outro erro — criar tag com sufixo aleatório
	const err = await createRes.text();
	console.warn(
		`⚠️ [n8n] Falha ao criar tag "${tagName}" (${createRes.status}): ${err}. Tentando com sufixo.`,
	);
	const suffix = Math.floor(Math.random() * 10000);
	const fallbackName = `${tagName}_${suffix}`;
	const fallbackRes = await fetch(`${N8N_BASE_URL}/api/v1/tags`, {
		method: 'POST',
		headers: getHeaders(),
		body: JSON.stringify({ name: fallbackName }),
	});
	if (fallbackRes.ok) {
		const fallbackTag: N8nTagResponse = await fallbackRes.json();
		return fallbackTag.id;
	}
	console.warn(
		`⚠️ [n8n] Falha ao criar tag fallback "${fallbackName}". Pulando atribuição de tag.`,
	);
	return null;
}

/**
 * Parsear PostgreSQL connection URL em componentes
 */
function _parsePostgresUrl(url: string): {
	host: string;
	port: number;
	database: string;
	user: string;
	password: string;
} {
	try {
		const parsed = new URL(url);
		return {
			host: parsed.hostname,
			port: parseInt(parsed.port || '5432', 10),
			database: parsed.pathname.replace(/^\//, ''),
			user: decodeURIComponent(parsed.username),
			password: decodeURIComponent(parsed.password),
		};
	} catch {
		return {
			host: 'localhost',
			port: 5432,
			database: 'postgres',
			user: 'postgres',
			password: '',
		};
	}
}

/**
 * Cria credenciais no n8n via API (Supabase + Postgres por empresa)
 * Redis, OpenRouter, OpenAI são compartilhados e mantêm IDs fixos.
 */
async function createCredentials(
	companyName: string,
	params: {
		supabaseUrl?: string;
		supabaseKey?: string;
		postgresDirectUrl?: string;
	},
): Promise<{
	supabaseCredId: string;
	supabaseCredName: string;
	postgresCredId: string;
	postgresCredName: string;
}> {
	const companySlug = companyName.replace(/\s+/g, '_').toLowerCase();

	// Criar credencial Supabase (por empresa)
	// Chat Memory usa Redis compartilhado (REDISNEXT) — não precisa de credencial Postgres
	const supabaseCredName = `Supabase_${companySlug}`;
	console.log(`🔑 [n8n] Criando credencial Supabase: ${supabaseCredName}`);

	const supabaseRes = await fetch(`${N8N_BASE_URL}/api/v1/credentials`, {
		method: 'POST',
		headers: getHeaders(),
		body: JSON.stringify({
			name: supabaseCredName,
			type: 'supabaseApi',
			data: {
				host: params.supabaseUrl || '',
				serviceRole: params.supabaseKey || '',
			},
		}),
	});

	if (!supabaseRes.ok) {
		const err = await supabaseRes.text();
		throw new Error(
			`Erro ao criar credencial Supabase (${supabaseRes.status}): ${err}`,
		);
	}

	const supabaseCred: N8nCredentialResponse = await supabaseRes.json();
	console.log(`✅ [n8n] Credencial Supabase criada: ${supabaseCred.id}`);

	return {
		supabaseCredId: supabaseCred.id,
		supabaseCredName: supabaseCred.name,
		postgresCredId: '',
		postgresCredName: '',
	};
}

/**
 * Carrega um template de workflow e substitui placeholders
 */
async function loadAndPrepareTemplate(
	templateName: WorkflowTemplateName,
	params: WorkflowCreationParams & {
		previasWorkflowId?: string;
		webhookUuid?: string;
		supabaseCredId?: string;
		supabaseCredName?: string;
		postgresCredId?: string;
		postgresCredName?: string;
	},
): Promise<any> {
	let template: any;

	try {
		template = (await import(`./n8n-templates/${templateName}.json`)).default;
	} catch {
		throw new Error(
			`Template n8n não encontrado: ${templateName}. Certifique-se de que src/lib/n8n-templates/${templateName}.json existe.`,
		);
	}

	// Serializar para string, fazer replaces, e parsear de volta
	let json = JSON.stringify(template);

	// Extrair host da URL base (sem protocolo)
	let appHost = params.appWebhookBaseUrl;
	try {
		appHost = new URL(params.appWebhookBaseUrl).host;
	} catch {
		appHost = params.appWebhookBaseUrl.replace(/^https?:\/\//, '');
	}

	// Gerar UUID único para webhook se não fornecido
	const webhookUuid = params.webhookUuid || crypto.randomUUID();

	// Substituir placeholders — valores dinâmicos
	const companySlug = params.companyName.replace(/\s+/g, '_').toLowerCase();
	json = json.replaceAll('{{COMPANY_SLUG}}', companySlug);
	json = json.replaceAll('{{COMPANY_NAME}}', params.companyName);
	json = json.replaceAll('{{APP_HOST}}', appHost);
	json = json.replaceAll('{{OMNI_API_KEY}}', params.omniApiKey || '');
	json = json.replaceAll(
		'{{PREVIAS_WORKFLOW_ID}}',
		params.previasWorkflowId || '',
	);
	json = json.replaceAll('{{WEBHOOK_UUID}}', webhookUuid);
	json = json.replaceAll('{{N8N_BASE_URL}}', N8N_BASE_URL);
	json = json.replaceAll(
		'{{OPENROUTER_API_KEY}}',
		process.env.OPENROUTER_API_KEY || '',
	);
	json = json.replaceAll('{{ZAPI_INSTANCE_ID}}', params.zapiInstanceId);
	json = json.replaceAll('{{ZAPI_INSTANCE_TOKEN}}', params.zapiInstanceToken);
	json = json.replaceAll('{{ZAPI_CLIENT_TOKEN}}', params.zapiClientToken);
	json = json.replaceAll('{{SUPABASE_URL}}', params.supabaseUrl || '');
	json = json.replaceAll('{{SUPABASE_KEY}}', params.supabaseKey || '');

	// Substituir placeholders — credenciais n8n (criadas por empresa)
	json = json.replaceAll('{{SUPABASE_CRED_ID}}', params.supabaseCredId || '');
	json = json.replaceAll(
		'{{SUPABASE_CRED_NAME}}',
		params.supabaseCredName || '',
	);
	json = json.replaceAll('{{POSTGRES_CRED_ID}}', params.postgresCredId || '');
	json = json.replaceAll(
		'{{POSTGRES_CRED_NAME}}',
		params.postgresCredName || '',
	);

	const workflow = JSON.parse(json);

	// Definir nome do workflow com prefixo da empresa
	workflow.name = `${templateName}_${companySlug}`;

	// IMPORTANTE: NÃO adicionar tags aqui — n8n API v1 trata tags como read-only no body
	// Tags são adicionadas via chamada PUT separada após criação
	delete workflow.tags;

	// Remover campos que n8n não aceita no POST
	delete workflow.id;
	delete workflow.versionId;
	delete workflow.activeVersionId;
	delete workflow.versionCounter;
	delete workflow.triggerCount;
	delete workflow.shared;
	delete workflow.activeVersion;
	delete workflow.staticData;
	delete workflow.meta;
	delete workflow.pinData;
	delete workflow.updatedAt;
	delete workflow.createdAt;
	delete workflow.isArchived;

	return { workflow, webhookUuid };
}

/**
 * Cria um workflow no n8n (sem tags — adicionadas depois)
 */
async function createWorkflow(workflowData: any): Promise<N8nWorkflowResponse> {
	const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows`, {
		method: 'POST',
		headers: getHeaders(),
		body: JSON.stringify(workflowData),
	});

	if (!response.ok) {
		const err = await response.text();
		throw new Error(`Erro ao criar workflow n8n (${response.status}): ${err}`);
	}

	return response.json();
}

/**
 * Adiciona tags a um workflow (chamada separada, pois tags são read-only no POST)
 */
async function addTagsToWorkflow(
	workflowId: string,
	tagIds: string[],
): Promise<void> {
	const response = await fetch(
		`${N8N_BASE_URL}/api/v1/workflows/${workflowId}/tags`,
		{
			method: 'PUT',
			headers: getHeaders(),
			body: JSON.stringify(tagIds.map((id) => ({ id }))),
		},
	);

	if (!response.ok) {
		const err = await response.text();
		console.warn(
			`⚠️ [n8n] Erro ao adicionar tags ao workflow ${workflowId}: ${err}`,
		);
	}
}

/**
 * Ativa um workflow no n8n
 */
async function activateWorkflow(workflowId: string): Promise<void> {
	const response = await fetch(
		`${N8N_BASE_URL}/api/v1/workflows/${workflowId}/activate`,
		{
			method: 'POST',
			headers: getHeaders(),
		},
	);

	if (!response.ok) {
		const err = await response.text();
		throw new Error(`Erro ao ativar workflow ${workflowId}: ${err}`);
	}
}

/**
 * Extrai a URL do webhook do WorkflowBase
 */
function extractWebhookUrl(
	_workflow: N8nWorkflowResponse,
	webhookUuid: string,
): string {
	// Construir URL do webhook usando o UUID gerado
	return `${N8N_WEBHOOK_BASE_URL}/webhook/${webhookUuid}`;
}

/**
 * Cria os 2 workflows para uma empresa (Previas → WorkflowBase)
 */
export async function createWorkflowsForCompany(
	params: WorkflowCreationParams,
): Promise<WorkflowCreationResult> {
	if (!N8N_API_KEY) {
		throw new Error('N8N_API_KEY não configurada');
	}

	// 1. Criar/encontrar tag para a empresa
	const tagId = await getOrCreateTag(params.companyName);

	// 2. Criar credenciais (Supabase + Postgres) por empresa
	console.log(`🔑 [n8n] Criando credenciais para ${params.companyName}`);
	const creds = await createCredentials(params.companyName, {
		supabaseUrl: params.supabaseUrl,
		supabaseKey: params.supabaseKey,
		postgresDirectUrl: params.postgresDirectUrl,
	});

	const workflowIds: Record<string, string> = {};
	const credentialIds: Record<string, string> = {
		supabase: creds.supabaseCredId,
		postgres: creds.postgresCredId,
	};
	let mainWebhookUrl = '';
	let previasWorkflowId = '';
	const webhookUuid = crypto.randomUUID();

	const templateParams = {
		...params,
		supabaseCredId: creds.supabaseCredId,
		supabaseCredName: creds.supabaseCredName,
		postgresCredId: creds.postgresCredId,
		postgresCredName: creds.postgresCredName,
	};

	// 3. Criar Previas PRIMEIRO (WorkflowBase referencia o ID do Previas)
	console.log(`📦 [n8n] Criando workflow: Previas para ${params.companyName}`);
	const { workflow: previasData } = await loadAndPrepareTemplate(
		'Previas',
		templateParams,
	);
	const previasCreated = await createWorkflow(previasData);
	workflowIds.Previas = previasCreated.id;
	previasWorkflowId = previasCreated.id;
	console.log(
		`✅ [n8n] Previas criado: ${previasCreated.name} (ID: ${previasCreated.id})`,
	);

	// 4. Criar WorkflowBase COM o ID do Previas + credenciais
	console.log(
		`📦 [n8n] Criando workflow: WorkflowBase para ${params.companyName}`,
	);
	const { workflow: workflowBaseData } = await loadAndPrepareTemplate(
		'WorkflowBase',
		{
			...templateParams,
			previasWorkflowId,
			webhookUuid,
		},
	);
	const workflowBaseCreated = await createWorkflow(workflowBaseData);
	workflowIds.WorkflowBase = workflowBaseCreated.id;
	mainWebhookUrl = extractWebhookUrl(workflowBaseCreated, webhookUuid);
	console.log(
		`✅ [n8n] WorkflowBase criado: ${workflowBaseCreated.name} (ID: ${workflowBaseCreated.id})`,
	);

	// 5. Adicionar tags a ambos os workflows (se tag disponível)
	if (tagId) {
		for (const [name, id] of Object.entries(workflowIds)) {
			console.log(`🏷️ [n8n] Adicionando tag ao workflow: ${name}`);
			await addTagsToWorkflow(id, [tagId]);
		}
	} else {
		console.warn(
			'⚠️ [n8n] Tag não disponível, pulando atribuição de tags aos workflows',
		);
	}

	// 6. Ativar todos os workflows
	for (const [name, id] of Object.entries(workflowIds)) {
		console.log(`🔄 [n8n] Ativando workflow: ${name}`);
		await activateWorkflow(id);
	}

	console.log(
		`🎉 [n8n] Workflows criados e ativados para ${params.companyName}`,
	);
	console.log(`🔗 [n8n] Webhook URL: ${mainWebhookUrl}`);

	return {
		tagId,
		workflowIds,
		credentialIds,
		mainWebhookUrl,
	};
}

/**
 * Deleta workflows de uma empresa (para rollback)
 */
export async function deleteCompanyWorkflows(
	workflowIds: Record<string, string>,
): Promise<void> {
	for (const [name, id] of Object.entries(workflowIds)) {
		try {
			const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows/${id}`, {
				method: 'DELETE',
				headers: getHeaders(),
			});

			if (!response.ok) {
				console.error(
					`Erro ao deletar workflow ${name} (${id}): ${response.status}`,
				);
			} else {
				console.log(`🗑️ [n8n] Workflow deletado: ${name} (${id})`);
			}
		} catch (err) {
			console.error(`Erro ao deletar workflow ${name}:`, err);
		}
	}
}

/**
 * Deleta credenciais de uma empresa no n8n (para rollback/recriação)
 */
export async function deleteCompanyCredentials(
	credentialIds: Record<string, string>,
): Promise<void> {
	for (const [name, id] of Object.entries(credentialIds)) {
		try {
			const response = await fetch(`${N8N_BASE_URL}/api/v1/credentials/${id}`, {
				method: 'DELETE',
				headers: getHeaders(),
			});

			if (!response.ok) {
				console.error(
					`Erro ao deletar credencial ${name} (${id}): ${response.status}`,
				);
			} else {
				console.log(`🗑️ [n8n] Credencial deletada: ${name} (${id})`);
			}
		} catch (err) {
			console.error(`Erro ao deletar credencial ${name}:`, err);
		}
	}
}

/**
 * Verifica se os workflows de uma empresa existem e estão ativos
 */
export async function checkCompanyWorkflows(
	workflowIds: Record<string, string>,
): Promise<{ allActive: boolean; status: Record<string, boolean> }> {
	const status: Record<string, boolean> = {};
	let allActive = true;

	for (const [name, id] of Object.entries(workflowIds)) {
		try {
			const response = await fetch(`${N8N_BASE_URL}/api/v1/workflows/${id}`, {
				method: 'GET',
				headers: getHeaders(),
			});

			if (response.ok) {
				const data: N8nWorkflowResponse = await response.json();
				status[name] = data.active;
				if (!data.active) allActive = false;
			} else {
				status[name] = false;
				allActive = false;
			}
		} catch {
			status[name] = false;
			allActive = false;
		}
	}

	return { allActive, status };
}
