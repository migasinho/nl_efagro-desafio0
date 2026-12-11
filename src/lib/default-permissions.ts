import type {
	ModeloPermissoes,
	Permissoes,
} from '@/components/estoque-context';

function p(
	canView: boolean,
	canEdit: boolean,
	canAdmin: boolean,
	canPrice: boolean,
	description: string,
): Permissoes {
	return { canView, canEdit, canAdmin, canPrice, description };
}

/**
 * Permissões padrão por cargo.
 * Usado ao criar novos usuários e no botão "Aplicar Padrões do Cargo" do modal.
 *
 * administrador → acesso total a tudo
 * gerente       → visualiza + edita tudo, admin em rh/config, vê preços
 * analista      → visualiza tudo + edita operacional, vê preços, sem admin
 * assistente    → visualiza maioria + edita vendas/estoque, sem preços, sem admin
 * vendedor      → foco em vendas + estoque básico, sem preços, sem admin
 */
export const DEFAULT_PERMISSIONS_BY_CARGO: Record<string, ModeloPermissoes> = {
	administrador: {
		dashboard: p(true, true, true, true, 'Visão geral do sistema'),
		estoque: p(true, true, true, true, 'Controle de produtos e estoque'),
		estoqueLoja: p(true, true, true, true, 'Controle de estoque por loja'),
		vendas: p(true, true, true, true, 'Gestão de vendas e pedidos'),
		perdas: p(true, true, true, true, 'Controle de perdas'),
		custos: p(true, true, true, true, 'Gestão de custos'),
		financeiro: p(true, true, true, true, 'Gestão financeira'),
		relatorios: p(true, true, true, true, 'Relatórios e análises'),
		rh: p(true, true, true, true, 'Usuários e acessos'),
		configuracoes: p(true, true, true, true, 'Configurações do sistema'),
		omni: p(true, true, true, true, 'Omni Chat IA'),
		aiprevias: p(true, true, true, true, 'IA de Prévias'),
		iaCompleta: p(true, true, true, true, 'IA Completa'),
		arquivos: p(true, true, true, true, 'Drive de arquivos e imagens'),
		editorCanva: p(true, true, true, true, 'Editor de imagens'),
		nfesEmitidas: p(true, true, true, true, 'NFes emitidas'),
		personalizacaoLoja: p(true, true, true, true, 'Personalização da loja'),
		gerenciamentoIa: p(true, true, true, true, 'Gerenciamento de IAs'),
		profissaoLaser: p(true, true, true, true, 'Profissão Laser'),
		ecommerce: p(true, true, true, true, 'Gestão de e-commerce'),
	},

	gerente: {
		dashboard: p(true, true, false, true, 'Visão geral do sistema'),
		estoque: p(true, true, false, true, 'Controle de produtos e estoque'),
		estoqueLoja: p(true, true, false, true, 'Controle de estoque por loja'),
		vendas: p(true, true, false, true, 'Gestão de vendas e pedidos'),
		perdas: p(true, true, false, true, 'Controle de perdas'),
		custos: p(true, true, false, true, 'Gestão de custos'),
		financeiro: p(true, true, false, true, 'Gestão financeira'),
		relatorios: p(true, true, false, true, 'Relatórios e análises'),
		rh: p(true, true, true, true, 'Usuários e acessos'),
		configuracoes: p(true, true, true, true, 'Configurações do sistema'),
		omni: p(true, false, false, false, 'Omni Chat IA'),
		aiprevias: p(true, true, false, false, 'IA de Prévias'),
		iaCompleta: p(true, true, false, false, 'IA Completa'),
		arquivos: p(true, true, false, false, 'Drive de arquivos e imagens'),
		editorCanva: p(true, true, false, false, 'Editor de imagens'),
		nfesEmitidas: p(true, false, false, false, 'NFes emitidas'),
		personalizacaoLoja: p(true, false, false, false, 'Personalização da loja'),
		gerenciamentoIa: p(true, false, false, false, 'Gerenciamento de IAs'),
		profissaoLaser: p(true, false, false, false, 'Profissão Laser'),
		ecommerce: p(true, true, false, true, 'Gestão de e-commerce'),
	},

	analista: {
		dashboard: p(true, false, false, true, 'Visão geral do sistema'),
		estoque: p(true, true, false, true, 'Controle de produtos e estoque'),
		estoqueLoja: p(true, true, false, true, 'Controle de estoque por loja'),
		vendas: p(true, true, false, true, 'Gestão de vendas e pedidos'),
		perdas: p(true, true, false, false, 'Controle de perdas'),
		custos: p(true, false, false, true, 'Gestão de custos'),
		financeiro: p(true, false, false, true, 'Gestão financeira'),
		relatorios: p(true, false, false, false, 'Relatórios e análises'),
		rh: p(false, false, false, false, 'Usuários e acessos'),
		configuracoes: p(false, false, false, false, 'Configurações do sistema'),
		omni: p(true, false, false, false, 'Omni Chat IA'),
		aiprevias: p(true, true, false, false, 'IA de Prévias'),
		iaCompleta: p(true, true, false, false, 'IA Completa'),
		arquivos: p(true, true, false, false, 'Drive de arquivos e imagens'),
		editorCanva: p(true, true, false, false, 'Editor de imagens'),
		nfesEmitidas: p(false, false, false, false, 'NFes emitidas'),
		personalizacaoLoja: p(false, false, false, false, 'Personalização da loja'),
		gerenciamentoIa: p(false, false, false, false, 'Gerenciamento de IAs'),
		profissaoLaser: p(true, false, false, false, 'Profissão Laser'),
		ecommerce: p(true, false, false, false, 'Gestão de e-commerce'),
	},

	assistente: {
		dashboard: p(true, false, false, false, 'Visão geral do sistema'),
		estoque: p(true, false, false, false, 'Controle de produtos e estoque'),
		estoqueLoja: p(true, false, false, false, 'Controle de estoque por loja'),
		vendas: p(true, true, false, false, 'Gestão de vendas e pedidos'),
		perdas: p(true, false, false, false, 'Controle de perdas'),
		custos: p(false, false, false, false, 'Gestão de custos'),
		financeiro: p(false, false, false, false, 'Gestão financeira'),
		relatorios: p(true, false, false, false, 'Relatórios e análises'),
		rh: p(false, false, false, false, 'Usuários e acessos'),
		configuracoes: p(false, false, false, false, 'Configurações do sistema'),
		omni: p(true, false, false, false, 'Omni Chat IA'),
		aiprevias: p(true, false, false, false, 'IA de Prévias'),
		iaCompleta: p(true, false, false, false, 'IA Completa'),
		arquivos: p(true, false, false, false, 'Drive de arquivos e imagens'),
		editorCanva: p(false, false, false, false, 'Editor de imagens'),
		nfesEmitidas: p(false, false, false, false, 'NFes emitidas'),
		personalizacaoLoja: p(false, false, false, false, 'Personalização da loja'),
		gerenciamentoIa: p(false, false, false, false, 'Gerenciamento de IAs'),
		profissaoLaser: p(false, false, false, false, 'Profissão Laser'),
		ecommerce: p(false, false, false, false, 'Gestão de e-commerce'),
	},

	vendedor: {
		dashboard: p(true, false, false, false, 'Visão geral do sistema'),
		estoque: p(true, false, false, false, 'Controle de produtos e estoque'),
		estoqueLoja: p(false, false, false, false, 'Controle de estoque por loja'),
		vendas: p(true, true, false, false, 'Gestão de vendas e pedidos'),
		perdas: p(false, false, false, false, 'Controle de perdas'),
		custos: p(false, false, false, false, 'Gestão de custos'),
		financeiro: p(false, false, false, false, 'Gestão financeira'),
		relatorios: p(false, false, false, false, 'Relatórios e análises'),
		rh: p(false, false, false, false, 'Usuários e acessos'),
		configuracoes: p(false, false, false, false, 'Configurações do sistema'),
		omni: p(false, false, false, false, 'Omni Chat IA'),
		aiprevias: p(true, false, false, false, 'IA de Prévias'),
		iaCompleta: p(true, false, false, false, 'IA Completa'),
		arquivos: p(true, false, false, false, 'Drive de arquivos e imagens'),
		editorCanva: p(false, false, false, false, 'Editor de imagens'),
		nfesEmitidas: p(false, false, false, false, 'NFes emitidas'),
		personalizacaoLoja: p(false, false, false, false, 'Personalização da loja'),
		gerenciamentoIa: p(false, false, false, false, 'Gerenciamento de IAs'),
		profissaoLaser: p(false, false, false, false, 'Profissão Laser'),
		ecommerce: p(false, false, false, false, 'Gestão de e-commerce'),
	},
};

// Contador: área própria em /contador; no dashboard só enxerga NFes emitidas.
DEFAULT_PERMISSIONS_BY_CARGO.contador = {
	dashboard: p(false, false, false, false, 'Visão geral do sistema'),
	estoque: p(false, false, false, false, 'Controle de produtos e estoque'),
	estoqueLoja: p(false, false, false, false, 'Controle de estoque por loja'),
	vendas: p(false, false, false, false, 'Gestão de vendas e pedidos'),
	perdas: p(false, false, false, false, 'Controle de perdas'),
	custos: p(false, false, false, false, 'Gestão de custos'),
	financeiro: p(false, false, false, false, 'Gestão financeira'),
	relatorios: p(false, false, false, false, 'Relatórios e análises'),
	rh: p(false, false, false, false, 'Usuários e acessos'),
	configuracoes: p(false, false, false, false, 'Configurações do sistema'),
	omni: p(false, false, false, false, 'Omni Chat IA'),
	aiprevias: p(false, false, false, false, 'IA de Prévias'),
	iaCompleta: p(false, false, false, false, 'IA Completa'),
	arquivos: p(false, false, false, false, 'Drive de arquivos e imagens'),
	editorCanva: p(false, false, false, false, 'Editor de imagens'),
	nfesEmitidas: p(true, true, false, false, 'NFes emitidas'),
	personalizacaoLoja: p(false, false, false, false, 'Personalização da loja'),
	gerenciamentoIa: p(false, false, false, false, 'Gerenciamento de IAs'),
	profissaoLaser: p(false, false, false, false, 'Profissão Laser'),
	ecommerce: p(false, false, false, false, 'Gestão de e-commerce'),
};

export function getDefaultPermissionsForCargo(cargo: string): ModeloPermissoes {
	return (
		DEFAULT_PERMISSIONS_BY_CARGO[cargo] ??
		DEFAULT_PERMISSIONS_BY_CARGO.assistente
	);
}

/**
 * Preenche campos de permissão faltantes em um objeto de permissões existente.
 * Útil ao migrar usuários criados antes de novos módulos serem adicionados.
 */
export function mergeWithDefaults(
	existingPermissions: Partial<ModeloPermissoes>,
	cargo: string,
): ModeloPermissoes {
	const defaults = getDefaultPermissionsForCargo(cargo);
	return { ...defaults, ...existingPermissions } as ModeloPermissoes;
}
