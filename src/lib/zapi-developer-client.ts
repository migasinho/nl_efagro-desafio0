/**
 * Z-API Developer/Partner API Client
 * Operações de conta: criar, listar, deletar instâncias
 * Docs: https://developer.z-api.io/partner/create-instance
 */

const ZAPI_API_URL = 'https://api.z-api.io';
const ZAPI_CLIENT_TOKEN = process.env.ZAPI_CLIENT_TOKEN || '';

export interface ZAPINewInstance {
	id: string;
	token: string;
	due?: string;
}

export interface CreateInstanceOptions {
	name: string;
	sessionName?: string;
	deliveryCallbackUrl?: string;
	receivedCallbackUrl?: string;
	disconnectedCallbackUrl?: string;
	connectedCallbackUrl?: string;
	messageStatusCallbackUrl?: string;
}

/**
 * Cria uma nova instância na Z-API via Partner/Integrator API
 */
export async function createZapiInstance(
	options: CreateInstanceOptions,
): Promise<ZAPINewInstance> {
	const response = await fetch(
		`${ZAPI_API_URL}/instances/integrator/on-demand`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Client-Token': ZAPI_CLIENT_TOKEN,
				Authorization: `Bearer ${ZAPI_CLIENT_TOKEN}`,
			},
			body: JSON.stringify({
				name: options.name,
				...(options.sessionName && { sessionName: options.sessionName }),
				...(options.deliveryCallbackUrl && {
					deliveryCallbackUrl: options.deliveryCallbackUrl,
				}),
				...(options.receivedCallbackUrl && {
					receivedCallbackUrl: options.receivedCallbackUrl,
				}),
				...(options.disconnectedCallbackUrl && {
					disconnectedCallbackUrl: options.disconnectedCallbackUrl,
				}),
				...(options.connectedCallbackUrl && {
					connectedCallbackUrl: options.connectedCallbackUrl,
				}),
				...(options.messageStatusCallbackUrl && {
					messageStatusCallbackUrl: options.messageStatusCallbackUrl,
				}),
			}),
		},
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(
			`Z-API criar instância falhou (${response.status}): ${errorText}`,
		);
	}

	const data = await response.json();

	return {
		id: data.id,
		token: data.token,
		due: data.due,
	};
}

/**
 * Deleta uma instância na Z-API (para rollback)
 */
export async function deleteZapiInstance(instanceId: string): Promise<void> {
	const response = await fetch(`${ZAPI_API_URL}/instances/${instanceId}`, {
		method: 'DELETE',
		headers: {
			'Content-Type': 'application/json',
			'Client-Token': ZAPI_CLIENT_TOKEN,
			Authorization: `Bearer ${ZAPI_CLIENT_TOKEN}`,
		},
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(
			`Z-API deletar instância falhou (${response.status}): ${errorText}`,
		);
	}
}
