'use client';

import type { LucideIcon } from 'lucide-react';
import {
	AlertTriangle,
	ArrowRight,
	ArrowUpRight,
	BarChart3,
	BookOpen,
	BotMessageSquare,
	Boxes,
	Building2,
	CalendarDays,
	DollarSign,
	Eye,
	Gauge,
	Image as ImageIcon,
	Lock,
	Package,
	Receipt,
	Settings,
	ShoppingCart,
	Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AgroAgenda } from '@/components/agenda/agro-agenda';
import { AgroCadastros } from '@/components/agro-cadastros';
import { AgroClientes } from '@/components/agro-clientes';
import { AgroContasReceber } from '@/components/agro-contas-receber';
import { AgroDashboard } from '@/components/agro-dashboard';
import { AgroEstoque } from '@/components/agro-estoque';
import { AgroFaturas } from '@/components/agro-faturas';
import { AgroGuia } from '@/components/agro-guia';
import { AgroLotes } from '@/components/agro-lotes';
import { AgroVendas } from '@/components/agro-vendas';
import { ControlePlano } from '@/components/controle-plano';
import { useEstoque } from '@/components/estoque-context';
// (Dashboard antigo removido — substituído por AgroDashboard)
import { useNavigation } from '@/components/navigation-context';
import { Relatorios } from '@/components/relatorios';
import { ControleSistema } from './controle-sistema';
import { Financeiro } from './financeiro';
import { GerenciamentoSistema } from './gerenciamento-sistema';
import { GestaoCustosMetalLaser } from './gestao-custos';
import { HelpCenter } from './help-center';
import { IACompleta } from './ia-completa';
import { ModuleDetailModal } from './module-detail-modal';
import { ModuleFullscreenPresentation } from './module-fullscreen-presentation';
import { ModuleTutorialButton } from './module-tutorial-button';
import { NfesEmitidas } from './nfes-emitidas';
import { Omni } from './omni';
import { Button } from './ui/button';
import { WelcomeGuide } from './welcome-guide';

// Page metadata for module headers
type PageMeta = {
	title: string;
	description: string;
	icon: LucideIcon;
	color: string;
	bgColor: string;
	textColor: string;
};

const PAGE_META: Record<string, PageMeta> = {
	guia: {
		title: 'Guia do Sistema',
		description: 'Tutorial guiado de cada etapa do negócio',
		icon: BookOpen,
		color: 'emerald',
		bgColor: 'bg-emerald-100 dark:bg-emerald-900/50',
		textColor: 'text-emerald-600 dark:text-emerald-300',
	},
	dashboard: {
		title: 'Dashboard',
		description: 'Visão geral do negócio',
		icon: Gauge,
		color: 'emerald',
		bgColor: 'bg-emerald-100 dark:bg-emerald-900/50',
		textColor: 'text-emerald-600 dark:text-emerald-300',
	},
	agenda: {
		title: 'Rotina',
		description: 'Sua rotina da semana com tarefas e lembretes',
		icon: CalendarDays,
		color: 'blue',
		bgColor: 'bg-blue-100 dark:bg-blue-900/50',
		textColor: 'text-blue-600 dark:text-blue-300',
	},
	lotes: {
		title: 'Lotes & Produção',
		description:
			'Recebimento em caixas, produção do dia por funcionário e merma',
		icon: Boxes,
		color: 'lime',
		bgColor: 'bg-lime-100 dark:bg-lime-900/50',
		textColor: 'text-lime-600 dark:text-lime-300',
	},
	estoque: {
		title: 'Estoque',
		description: 'Saldos por lote, entradas, ajustes e transferências',
		icon: Package,
		color: 'amber',
		bgColor: 'bg-amber-100 dark:bg-amber-900/50',
		textColor: 'text-amber-600 dark:text-amber-300',
	},
	vendas: {
		title: 'Pedidos',
		description: 'Pedido do dia por cliente em bandeja (BJ) e caixa (CX)',
		icon: ShoppingCart,
		color: 'emerald',
		bgColor: 'bg-emerald-100 dark:bg-emerald-900/50',
		textColor: 'text-emerald-600 dark:text-emerald-300',
	},
	faturas: {
		title: 'Faturamento',
		description: 'Notas consolidadas por romaneio (não baixa estoque)',
		icon: Receipt,
		color: 'orange',
		bgColor: 'bg-orange-100 dark:bg-orange-900/50',
		textColor: 'text-orange-600 dark:text-orange-300',
	},
	'contas-receber': {
		title: 'Contas a Receber',
		description: 'Vencimentos, recebimentos e inadimplência',
		icon: DollarSign,
		color: 'green',
		bgColor: 'bg-green-100 dark:bg-green-900/50',
		textColor: 'text-green-600 dark:text-green-300',
	},
	clientes: {
		title: 'Clientes',
		description: 'Cadastro, faturamento e recebimentos por cliente',
		icon: Users,
		color: 'blue',
		bgColor: 'bg-blue-100 dark:bg-blue-900/50',
		textColor: 'text-blue-600 dark:text-blue-300',
	},
	cadastros: {
		title: 'Cadastros',
		description: 'Produtos e fornecedores',
		icon: Users,
		color: 'slate',
		bgColor: 'bg-slate-100 dark:bg-slate-800/60',
		textColor: 'text-slate-600 dark:text-slate-300',
	},
	relatorios: {
		title: 'Relatórios',
		description: 'Análises e exportações de dados',
		icon: BarChart3,
		color: 'lime',
		bgColor: 'bg-lime-100 dark:bg-lime-900/50',
		textColor: 'text-lime-600 dark:text-lime-300',
	},
	custos: {
		title: 'Gestão de Custos',
		description: 'Análise e controle de custos',
		icon: DollarSign,
		color: 'amber',
		bgColor: 'bg-amber-100 dark:bg-amber-900/50',
		textColor: 'text-amber-600 dark:text-amber-300',
	},
	financeiro: {
		title: 'Financeiro',
		description: 'Fluxo de caixa e transações',
		icon: DollarSign,
		color: 'green',
		bgColor: 'bg-green-100 dark:bg-green-900/50',
		textColor: 'text-green-600 dark:text-green-300',
	},
	rh: {
		title: 'Controle do Sistema',
		description: 'Usuários, permissões e acessos',
		icon: Users,
		color: 'slate',
		bgColor: 'bg-slate-100 dark:bg-slate-800/60',
		textColor: 'text-slate-600 dark:text-slate-300',
	},
	gerenciamento: {
		title: 'Gerenciamento do Sistema',
		description: 'Configurações e parâmetros',
		icon: Settings,
		color: 'gray',
		bgColor: 'bg-gray-100 dark:bg-gray-800/60',
		textColor: 'text-gray-600 dark:text-gray-300',
	},
	'nfes-emitidas': {
		title: 'NF-es Emitidas',
		description: 'Notas fiscais eletrônicas',
		icon: Receipt,
		color: 'teal',
		bgColor: 'bg-teal-100 dark:bg-teal-900/50',
		textColor: 'text-teal-600 dark:text-teal-300',
	},
	'ia-completa': {
		title: 'IA Completa',
		description: 'Assistente de inteligência artificial',
		icon: BotMessageSquare,
		color: 'emerald',
		bgColor: 'bg-emerald-100 dark:bg-emerald-900/50',
		textColor: 'text-emerald-600 dark:text-emerald-300',
	},
	arquivos: {
		title: 'Drive de Imagens',
		description: 'Gerenciamento de arquivos e imagens',
		icon: ImageIcon,
		color: 'cyan',
		bgColor: 'bg-cyan-100 dark:bg-cyan-900/50',
		textColor: 'text-cyan-600 dark:text-cyan-300',
	},
	'controle-plano': {
		title: 'Controle do Plano',
		description: 'Assinatura e recursos disponíveis',
		icon: Building2,
		color: 'emerald',
		bgColor: 'bg-emerald-100 dark:bg-emerald-900/50',
		textColor: 'text-emerald-600 dark:text-emerald-300',
	},
};

// Components that should NOT have the page header (full-screen modules)
const NO_HEADER_COMPONENTS = new Set(['omni', 'ia-completa']);

function PageHeader({ component }: { component: string }) {
	const meta = PAGE_META[component];
	if (!meta || NO_HEADER_COMPONENTS.has(component)) return null;

	const Icon = meta.icon;

	return (
		<div className="flex items-center gap-3 pb-3 mb-1 border-b border-border/60 animate-fade-up">
			<div
				className={`${meta.bgColor} ${meta.textColor} p-2 rounded-xl shrink-0 shadow-sm`}
			>
				<Icon className="w-5 h-5" />
			</div>
			<div className="flex-1 min-w-0">
				<h1 className="text-base font-bold text-foreground tracking-tight leading-tight">
					{meta.title}
				</h1>
				<p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
					{meta.description}
				</p>
			</div>
			<ModuleTutorialButton moduleId={component} />
		</div>
	);
}

function ModuloNaoDisponivelNoPlano({
	onConhecerModulo,
}: {
	onConhecerModulo: () => void;
}) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-50/80 to-lime-50/40 dark:from-emerald-950/30 dark:to-lime-950/20 p-10 animate-fade-up">
			<div className="relative">
				<div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-lime-600 opacity-20 blur-xl scale-150" />
				<div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-lime-100 dark:from-emerald-900/60 dark:to-lime-900/60 flex items-center justify-center shadow-lg ring-1 ring-emerald-200 dark:ring-emerald-800">
					<Lock className="h-8 w-8 text-emerald-500 dark:text-emerald-400" />
				</div>
			</div>
			<div className="text-center space-y-2">
				<h2 className="text-lg font-bold text-foreground">
					Módulo não disponível no seu plano
				</h2>
				<p className="max-w-sm text-center text-sm text-muted-foreground leading-relaxed">
					Este recurso faz parte de um plano superior. Conheça o que este módulo
					oferece e veja como ativá-lo.
				</p>
			</div>
			<Button
				onClick={onConhecerModulo}
				className="gap-2 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-500 hover:to-lime-500 font-semibold text-white shadow-lg hover:shadow-lime-500/30 transition-all duration-200 rounded-xl px-6"
			>
				<Eye className="h-4 w-4" />
				Conhecer este módulo
				<ArrowRight className="h-3.5 w-3.5" />
			</Button>
		</div>
	);
}

function PagamentoBloqueado({
	onGoToPlano,
	status,
}: {
	onGoToPlano: () => void;
	status: string;
}) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-2xl border border-red-200/60 dark:border-red-800/40 bg-gradient-to-br from-red-50/80 to-orange-50/40 dark:from-red-950/30 dark:to-orange-950/20 p-10 animate-fade-up">
			<div className="relative">
				<div className="absolute inset-0 rounded-full bg-gradient-to-br from-red-400 to-orange-600 opacity-20 blur-xl scale-150" />
				<div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-red-100 to-orange-100 dark:from-red-900/60 dark:to-orange-900/60 flex items-center justify-center shadow-lg ring-1 ring-red-200 dark:ring-red-800">
					<AlertTriangle className="h-8 w-8 text-red-500 dark:text-red-400" />
				</div>
			</div>
			<div className="text-center space-y-2">
				<h2 className="text-lg font-bold text-foreground">
					{status === 'cancelled'
						? 'Assinatura Cancelada'
						: 'Pagamento não confirmado'}
				</h2>
				<p className="max-w-md text-center text-sm text-muted-foreground leading-relaxed">
					{status === 'cancelled'
						? 'Sua assinatura foi cancelada. Para continuar usando o sistema, regularize sua situação.'
						: 'Seu último pagamento não foi confirmado. Regularize sua situação para continuar acessando o sistema.'}
				</p>
			</div>
			<div className="flex flex-col sm:flex-row items-center gap-3">
				<Button
					onClick={onGoToPlano}
					className="gap-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 font-semibold text-white shadow-lg hover:shadow-red-500/30 transition-all duration-200 rounded-xl px-6"
				>
					<Building2 className="h-4 w-4" />
					Ver meu plano
					<ArrowUpRight className="h-3.5 w-3.5" />
				</Button>
			</div>
		</div>
	);
}

export function MainContent() {
	const {
		activeComponent,
		gerenciamentoInitialTab,
		pedidoDetalheId,
		setActiveComponent,
	} = useNavigation();
	const { canAccessByPlan, company, isOnlyProfissao } = useEstoque();
	const [lockedModuleModalId, setLockedModuleModalId] = useState<string | null>(
		null,
	);

	const hasPlanAccess = canAccessByPlan(activeComponent);

	const isPaymentBlocked =
		company?.payment_status === 'failed' ||
		company?.payment_status === 'cancelled';

	const renderedComponent = useMemo(() => {
		// Bloqueio por pagamento (exceto controle-plano)
		if (isPaymentBlocked && activeComponent !== 'controle-plano') {
			return (
				<PagamentoBloqueado
					onGoToPlano={() => setActiveComponent('controle-plano')}
					status={company?.payment_status ?? 'failed'}
				/>
			);
		}

		if (!hasPlanAccess) {
			if (isOnlyProfissao) {
				return (
					<ModuleFullscreenPresentation
						moduleId={activeComponent}
						onGoToPlano={() => setActiveComponent('controle-plano')}
					/>
				);
			}
			return (
				<ModuloNaoDisponivelNoPlano
					onConhecerModulo={() => setLockedModuleModalId(activeComponent)}
				/>
			);
		}
		switch (activeComponent) {
			case 'guia':
				return <AgroGuia />;
			case 'dashboard':
				return <AgroDashboard />;
			case 'agenda':
				return <AgroAgenda />;
			case 'lotes':
				return <AgroLotes />;
			case 'estoque':
				return <AgroEstoque />;
			case 'vendas':
				return <AgroVendas initialVendaId={pedidoDetalheId ?? undefined} />;
			case 'faturas':
				return <AgroFaturas />;
			case 'contas-receber':
				return <AgroContasReceber />;
			case 'clientes':
				return <AgroClientes />;
			case 'cadastros':
				return <AgroCadastros />;
			case 'relatorios':
				return <Relatorios />;
			case 'custos':
				return <GestaoCustosMetalLaser />;
			case 'financeiro':
				return <Financeiro />;
			case 'rh':
				return <ControleSistema />;
			case 'omni':
				return <Omni />;
			case 'gerenciamento':
				return (
					<GerenciamentoSistema
						initialTab={gerenciamentoInitialTab ?? undefined}
					/>
				);
			case 'nfes-emitidas':
				return <NfesEmitidas />;
			case 'ia-completa':
				return <IACompleta />;
			case 'controle-plano':
				return <ControlePlano />;
			default:
				return <AgroDashboard />;
		}
	}, [
		activeComponent,
		hasPlanAccess,
		isPaymentBlocked,
		gerenciamentoInitialTab,
		pedidoDetalheId,
		company,
		isOnlyProfissao,
		setActiveComponent,
	]);

	const isPresentation = !hasPlanAccess && isOnlyProfissao;
	const isBlockedView =
		isPaymentBlocked && activeComponent !== 'controle-plano';
	const showHeader = !isPresentation && !isBlockedView && hasPlanAccess;

	return (
		<>
			<div
				className={`flex flex-1 flex-col min-h-0 ${
					isPresentation ? '' : 'gap-3 p-4'
				}`}
			>
				{showHeader && <PageHeader component={activeComponent} />}
				{renderedComponent}
			</div>
			<ModuleDetailModal
				moduleId={lockedModuleModalId}
				open={!!lockedModuleModalId}
				onOpenChange={(open) => !open && setLockedModuleModalId(null)}
			/>
			<WelcomeGuide />
			<HelpCenter />
		</>
	);
}
