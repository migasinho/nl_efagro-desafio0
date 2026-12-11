import type { LucideIcon } from 'lucide-react';
import {
	CircleDollarSign,
	MessageSquare,
	Package,
	ShoppingCart,
	Sparkles,
	Upload,
	Users,
	Wallet,
} from 'lucide-react';

export interface SetupStep {
	id: string;
	title: string;
	description: string;
	icon: LucideIcon;
	/** ID do componente para navegação via setActiveComponent */
	targetModule: string;
	/** Plano mínimo necessário para exibir este passo (null = todos) */
	requiredPlan: 'PRATA' | 'OURO' | 'PLATINA' | null;
	/** Chave no contexto para verificar se está completo */
	checkKey: string;
}

export const SETUP_STEPS: SetupStep[] = [
	{
		id: 'segmento',
		title: 'Conte sobre seu negócio',
		description:
			'Informe seu segmento para receber templates, preços e variações sugeridas.',
		icon: Sparkles,
		targetModule: 'dashboard',
		requiredPlan: null,
		checkKey: 'segmento',
	},
	{
		id: 'produtos',
		title: 'Cadastrar 5 produtos',
		description:
			'Use a IA, o scanner ou o importador para popular seu estoque rapidamente.',
		icon: Package,
		targetModule: 'estoque',
		requiredPlan: null,
		checkKey: 'produtos_5',
	},
	{
		id: 'vendas',
		title: 'Registrar primeira venda',
		description:
			'Crie um pedido para começar a acompanhar suas vendas e faturamento.',
		icon: ShoppingCart,
		targetModule: 'vendas',
		requiredPlan: null,
		checkKey: 'pedidos',
	},
	{
		id: 'custos',
		title: 'Configurar custos operacionais',
		description:
			'Registre seus custos (aluguel, energia, fornecedores) para ter uma visão real do lucro.',
		icon: CircleDollarSign,
		targetModule: 'custos',
		requiredPlan: null,
		checkKey: 'custos',
	},
	{
		id: 'conta-bancaria',
		title: 'Criar conta bancária',
		description:
			'Cadastre suas contas bancárias para controlar o fluxo de caixa.',
		icon: Wallet,
		targetModule: 'financeiro',
		requiredPlan: null,
		checkKey: 'contasBancarias',
	},
	{
		id: 'transacao',
		title: 'Registrar transação financeira',
		description:
			'Lance entradas e saídas para ter controle total das suas finanças.',
		icon: Wallet,
		targetModule: 'financeiro',
		requiredPlan: null,
		checkKey: 'transacoes',
	},
	{
		id: 'usuarios',
		title: 'Adicionar funcionário',
		description:
			'Cadastre sua equipe com permissões específicas para cada módulo.',
		icon: Users,
		targetModule: 'rh',
		requiredPlan: null,
		checkKey: 'usuarios',
	},
	{
		id: 'omni',
		title: 'Configurar Omni Chat',
		description: 'Conecte o WhatsApp para atendimento automático 24/7 com IA.',
		icon: MessageSquare,
		targetModule: 'omni',
		requiredPlan: 'PLATINA',
		checkKey: 'omni',
	},
	{
		id: 'arquivos',
		title: 'Fazer upload no Drive',
		description:
			'Suba imagens e arquivos para ter tudo organizado em um só lugar.',
		icon: Upload,
		targetModule: 'arquivos',
		requiredPlan: 'OURO',
		checkKey: 'arquivos',
	},
];

/**
 * Verifica se um passo do checklist está completo baseado nos dados do contexto.
 * `usuarios` é especial: precisa ter mais de 1 (o admin já conta).
 */
export function isStepComplete(
	checkKey: string,
	contextData: Record<string, unknown>,
): boolean {
	const value = contextData[checkKey];

	if (checkKey === 'usuarios') {
		return Array.isArray(value) && value.length > 1;
	}

	// Segmento: check company.segmento (string não-vazia)
	if (checkKey === 'segmento') {
		return typeof value === 'string' && value.length > 0;
	}

	// Milestone: 5+ produtos
	if (checkKey === 'produtos_5') {
		return Array.isArray(value) && value.length >= 5;
	}

	// Para arrays, verifica length > 0
	if (Array.isArray(value)) {
		return value.length > 0;
	}

	// Para booleanos ou qualquer valor truthy
	return !!value;
}
