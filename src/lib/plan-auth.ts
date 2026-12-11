import { getSession } from '@/lib/auth';
import { type PlanType, planLevel } from '@/lib/plan-features';

/**
 * Planos que requerem cada recurso nas APIs.
 * Deve estar alinhado com MODULE_PLAN_MAP em plan-features.ts.
 */
const API_PLAN_REQUIREMENTS: Record<string, PlanType> = {
	// Rotas de IA Prévias e IA Completa (geração de imagens/vetores)
	'ia-previsoes': 'OURO',
	'ia-completa': 'OURO',
	'gerar-previa-ia': 'OURO',
	'chat-ia-previsoes': 'OURO',
	// Omni e Gerenciamento de IA
	omni: 'PLATINA',
};

/**
 * Retorna o plano mínimo necessário para a rota/recurso.
 * Se não estiver mapeado, considera PRATA (acesso base).
 */
function getRequiredPlanForRoute(routeOrResource: string): PlanType {
	return API_PLAN_REQUIREMENTS[routeOrResource] ?? 'PRATA';
}

/**
 * Verifica se o usuário tem o plano necessário para acessar o recurso.
 * Usar em rotas API que dependem de plano (Omni, IA Prévias, etc.).
 *
 * @param request - Request (para compatibilidade; sessão vem de cookies)
 * @param requiredPlanOrRoute - PlanType ou identificador da rota (ex: 'omni', 'gerar-previa-ia')
 * @returns { authorized: true } ou { authorized: false, response: NextResponse } para retornar 403
 */
export async function requirePlan(
	_request: Request,
	requiredPlanOrRoute: PlanType | string,
): Promise<
	| { authorized: true; plan: PlanType; userId: string }
	| { authorized: false; response: Response }
> {
	const session = await getSession();
	if (!session) {
		return {
			authorized: false,
			response: new Response(
				JSON.stringify({ error: 'Não autorizado. Faça login.' }),
				{ status: 401, headers: { 'Content-Type': 'application/json' } },
			),
		};
	}

	const requiredPlan: PlanType =
		requiredPlanOrRoute === 'PRATA' ||
		requiredPlanOrRoute === 'OURO' ||
		requiredPlanOrRoute === 'PLATINA'
			? requiredPlanOrRoute
			: getRequiredPlanForRoute(requiredPlanOrRoute);

	// Sem plano na sessão (ex.: company não configurada ou login antigo) = compatibilidade: permite acesso (trata como PLATINA)
	const userPlan = (session.plan ?? 'PLATINA') as PlanType;
	if (planLevel(userPlan) < planLevel(requiredPlan)) {
		return {
			authorized: false,
			response: new Response(
				JSON.stringify({
					error: `Este recurso requer o plano ${requiredPlan} ou superior. Seu plano atual: ${userPlan}.`,
				}),
				{ status: 403, headers: { 'Content-Type': 'application/json' } },
			),
		};
	}

	return {
		authorized: true,
		plan: userPlan,
		userId: session.userId,
	};
}
