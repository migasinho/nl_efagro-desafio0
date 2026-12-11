import type { LucideIcon } from 'lucide-react';
import {
	BarChart3,
	BookOpen,
	Boxes,
	CalendarDays,
	CircleDollarSign,
	ClipboardList,
	CreditCard,
	FileText,
	Home,
	Package,
	Settings,
	Shield,
	ShoppingCart,
	TrendingUp,
	Users,
	Wallet,
	Wrench,
} from 'lucide-react';

/** Preferências do sidebar persistidas por usuário */
export interface SidebarPreferences {
	groupOrder?: string[];
	hiddenItems?: string[];
	itemOrder?: Record<string, string[]>;
	/** Itens fixados exibidos no topo (Acesso rápido) */
	pinnedItems?: string[];
	/** IDs das categorias abertas ao carregar (vazio = todas fechadas) */
	expandedGroups?: string[];
}

/** Ordem padrão das categorias no sidebar */
export const DEFAULT_GROUP_ORDER: string[] = [
	'principal',
	'operacoes',
	'financeiro',
	'ferramentas',
	'administracao',
	'analise',
];

export interface SidebarGroupDef {
	id: string;
	label: string;
	icon: LucideIcon;
}

export const SIDEBAR_GROUPS: SidebarGroupDef[] = [
	{ id: 'principal', label: 'Principal', icon: Home },
	{ id: 'operacoes', label: 'Operações', icon: TrendingUp },
	{ id: 'financeiro', label: 'Financeiro', icon: Wallet },
	{ id: 'ferramentas', label: 'Ferramentas', icon: Wrench },
	{ id: 'administracao', label: 'Administração', icon: Shield },
	{ id: 'analise', label: 'Análise', icon: BarChart3 },
];

export interface SidebarMenuItemDef {
	component: string;
	title: string;
	icon: LucideIcon;
	group: string;
	description?: string;
	badge?: string;
}

export const SIDEBAR_MENU_ITEMS: SidebarMenuItemDef[] = [
	{
		title: 'Guia do Sistema',
		icon: BookOpen,
		component: 'guia',
		group: 'principal',
		description: 'Tutorial guiado de cada etapa do negócio',
	},
	{
		title: 'Dashboard',
		icon: Home,
		component: 'dashboard',
		group: 'principal',
		description: 'Visão geral do sistema',
	},
	{
		title: 'Rotina',
		icon: CalendarDays,
		component: 'agenda',
		group: 'principal',
		description: 'Sua rotina da semana com tarefas e lembretes',
	},
	{
		title: 'Lotes & Produção',
		icon: Boxes,
		component: 'lotes',
		group: 'operacoes',
		description: 'Recebimento, produção do dia e merma',
	},
	{
		title: 'Estoque',
		icon: Package,
		component: 'estoque',
		group: 'operacoes',
		description: 'Saldos por lote, entradas, ajustes e transferências',
	},
	{
		title: 'Pedidos',
		icon: ShoppingCart,
		component: 'vendas',
		group: 'operacoes',
		description: 'Pedido do dia por cliente (BJ/CX) e saída',
	},
	{
		title: 'Faturamento',
		icon: FileText,
		component: 'faturas',
		group: 'operacoes',
		description: 'Notas por romaneio (não baixa estoque)',
	},
	{
		title: 'Contas a Receber',
		icon: Wallet,
		component: 'contas-receber',
		group: 'financeiro',
		description: 'Vencimentos e baixa de pagamento',
	},
	{
		title: 'Clientes',
		icon: Users,
		component: 'clientes',
		group: 'operacoes',
		description: 'Cadastro, faturamento e recebimentos por cliente',
	},
	{
		title: 'Cadastros',
		icon: ClipboardList,
		component: 'cadastros',
		group: 'administracao',
		description: 'Produtos e fornecedores',
	},
	{
		title: 'Gestão de Custos',
		icon: CircleDollarSign,
		component: 'custos',
		group: 'financeiro',
		description: 'Análise de custos',
	},
	{
		title: 'Financeiro',
		icon: Wallet,
		component: 'financeiro',
		group: 'financeiro',
		description: 'Gestão financeira',
	},
	{
		title: 'Controle do Sistema',
		icon: Users,
		component: 'rh',
		group: 'administracao',
		description: 'Usuários e acessos',
	},
	{
		title: 'Gerenciamento do Sistema',
		icon: Settings,
		component: 'gerenciamento',
		group: 'administracao',
		description: 'Configurações e usuários',
	},
	{
		title: 'NFes Emitidas',
		icon: FileText,
		component: 'nfes-emitidas',
		group: 'administracao',
		description: 'Histórico de notas fiscais emitidas',
	},
	{
		title: 'Relatórios',
		icon: BarChart3,
		component: 'relatorios',
		group: 'analise',
		description: 'Relatórios e análises',
	},
	{
		title: 'Controle do Plano',
		icon: CreditCard,
		component: 'controle-plano',
		group: 'administracao',
		description: 'Seu plano e módulos disponíveis',
	},
];

const groupById = new Map(SIDEBAR_GROUPS.map((g) => [g.id, g]));
const itemsByComponent = new Map(
	SIDEBAR_MENU_ITEMS.map((i) => [i.component, i]),
);
const itemsByGroup = new Map<string, SidebarMenuItemDef[]>();
for (const item of SIDEBAR_MENU_ITEMS) {
	const list = itemsByGroup.get(item.group) ?? [];
	list.push(item);
	itemsByGroup.set(item.group, list);
}

/** Retorna label da categoria pelo id */
export function getGroupLabel(groupId: string): string {
	return groupById.get(groupId)?.label ?? groupId;
}

/** Retorna ícone da categoria pelo id */
export function getGroupIcon(groupId: string): LucideIcon {
	return groupById.get(groupId)?.icon ?? Settings;
}

/** Retorna itens fixados na ordem definida (para seção Acesso rápido) */
export function getPinnedItems(
	prefs: SidebarPreferences | null | undefined,
): SidebarMenuItemDef[] {
	const ids = prefs?.pinnedItems ?? [];
	return ids
		.map((c) => itemsByComponent.get(c))
		.filter(Boolean) as SidebarMenuItemDef[];
}

/** Aplica preferências e retorna grupos ordenados com itens (ordenados, sem ocultos, sem fixados na categoria) */
export function applySidebarPreferences(
	prefs: SidebarPreferences | null | undefined,
): { groupId: string; items: SidebarMenuItemDef[] }[] {
	const groupOrder = prefs?.groupOrder?.length
		? prefs.groupOrder
		: DEFAULT_GROUP_ORDER;
	const hidden = new Set(prefs?.hiddenItems ?? []);
	const pinned = new Set(prefs?.pinnedItems ?? []);
	const itemOrder = prefs?.itemOrder ?? {};

	const result: { groupId: string; items: SidebarMenuItemDef[] }[] = [];
	for (const gid of groupOrder) {
		const defaultItems = itemsByGroup.get(gid) ?? [];
		const order = itemOrder[gid];
		let items: SidebarMenuItemDef[];
		if (order?.length) {
			const byComponent = new Map(defaultItems.map((i) => [i.component, i]));
			items = order
				.map((c) => byComponent.get(c))
				.filter(Boolean) as SidebarMenuItemDef[];
			for (const i of defaultItems) {
				if (!order.includes(i.component)) items.push(i);
			}
		} else {
			items = [...defaultItems];
		}
		items = items.filter(
			(i) => !hidden.has(i.component) && !pinned.has(i.component),
		);
		if (items.length > 0) {
			result.push({ groupId: gid, items });
		}
	}
	for (const [gid, list] of itemsByGroup) {
		if (groupOrder.includes(gid)) continue;
		const order = itemOrder[gid];
		let items = order?.length
			? (order
					.map((c) => list.find((i) => i.component === c))
					.filter(Boolean) as SidebarMenuItemDef[])
			: [...list];
		items = items.filter(
			(i) => !hidden.has(i.component) && !pinned.has(i.component),
		);
		if (items.length > 0) result.push({ groupId: gid, items });
	}
	return result;
}
