'use client';

import {
	BarChart3,
	Briefcase,
	GraduationCap,
	MessageSquare,
	PenTool,
	Sparkles,
	Wallet,
	X,
	Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const sections = [
	{
		title: 'Gestão do Negócio',
		icon: Briefcase,
		color: 'from-emerald-500 to-emerald-600',
		items: [
			'Dashboard com visão geral completa',
			'Vendas e Pedidos em tempo real',
			'Gestão de Estoque multi-loja',
			'Controle de Custos e Perdas',
		],
	},
	{
		title: 'Financeiro & Fiscal',
		icon: Wallet,
		color: 'from-emerald-500 to-emerald-600',
		items: [
			'Fluxo de caixa e transações',
			'Emissão de NFe integrada',
			'Relatórios financeiros detalhados',
		],
	},
	{
		title: 'Comunicação',
		icon: MessageSquare,
		color: 'from-emerald-600 to-emerald-500',
		items: ['Omni Chat inteligente com IA', 'Chat interno da equipe'],
	},
	{
		title: 'Ferramentas Criativas',
		icon: PenTool,
		color: 'from-lime-500 to-emerald-600',
		items: [
			'Editor de imagens e prévias',
			'Drive de arquivos e imagens',
			'Personalização visual da loja',
		],
	},
	{
		title: 'Inteligência Artificial',
		icon: Sparkles,
		color: 'from-emerald-600 to-lime-500',
		items: [
			'IA Completa — chat, geração e análise',
			'Previsões inteligentes de vendas',
			'Gerenciamento e configuração de IAs',
		],
	},
	{
		title: 'Profissão Laser',
		icon: GraduationCap,
		color: 'from-emerald-500 to-emerald-600',
		items: [
			'Cursos e aulas online',
			'Comunidade e fórum de alunos',
			'Loja de produtos digitais',
			'Vetorização e biblioteca de vetores',
			'Agendamentos e suporte',
		],
	},
];

export default function VersionAnnouncement() {
	const [visible, setVisible] = useState(false);
	const [showSections, setShowSections] = useState(false);

	useEffect(() => {
		try {
			const storageKey = 'welcome_laserOne_shown';
			const alreadyShown =
				typeof window !== 'undefined' && localStorage.getItem(storageKey);
			if (!alreadyShown) {
				setVisible(true);
				localStorage.setItem(storageKey, 'true');
			}
		} catch {
			// Em caso de bloqueio do localStorage, não quebra a página
		}
	}, []);

	useEffect(() => {
		if (visible) {
			const timer = setTimeout(() => setShowSections(true), 400);
			return () => clearTimeout(timer);
		}
	}, [visible]);

	if (!visible) return null;

	return (
		<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto py-4">
			{/* Background */}
			<div className="absolute inset-0 overflow-hidden">
				<div className="absolute inset-0 bg-gradient-to-b from-black via-[#0d0a1a] to-black" />

				{/* Orbs */}
				<div className="absolute top-1/4 left-1/4 h-96 w-96 animate-pulse rounded-full bg-emerald-600/20 blur-[120px]" />
				<div
					className="absolute bottom-1/4 right-1/4 h-80 w-80 animate-pulse rounded-full bg-emerald-600/15 blur-[100px]"
					style={{ animationDelay: '1s' }}
				/>
				<div
					className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-lime-500/10 blur-[80px]"
					style={{ animationDelay: '0.5s' }}
				/>

				{/* Grid pattern */}
				<div
					className="absolute inset-0 opacity-[0.03]"
					style={{
						backgroundImage:
							'linear-gradient(rgba(139, 92, 246, 0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(139, 92, 246, 0.4) 1px, transparent 1px)',
						backgroundSize: '48px 48px',
					}}
				/>
			</div>

			{/* Close button */}
			<button
				onClick={() => setVisible(false)}
				className="absolute top-4 right-4 z-10 rounded-full border border-emerald-500/20 bg-white/5 p-2 text-white/60 backdrop-blur-sm transition-all hover:border-emerald-500/40 hover:bg-emerald-500/20 hover:text-white"
			>
				<X className="h-5 w-5" />
			</button>

			{/* Main card */}
			<div className="relative mx-4 w-full max-w-2xl animate-[slideUp_600ms_ease-out] overflow-hidden rounded-2xl border border-emerald-500/30 bg-black/80 p-[1px] shadow-2xl shadow-emerald-500/10 backdrop-blur-xl">
				{/* Gradient border glow */}
				<div className="absolute -inset-[1px] -z-10 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-600 opacity-40 blur-sm" />

				<div className="rounded-[15px] bg-black/95 p-6 sm:p-8">
					{/* Header */}
					<div className="mb-6 flex flex-col items-center text-center">
						<div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/30">
							<Zap className="h-8 w-8 text-white" />
						</div>

						{/* Badge */}
						<div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-3 py-1">
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
							<span className="text-xs font-medium text-emerald-200">
								Laser One
							</span>
						</div>

						{/* Title */}
						<h2 className="mb-1 animate-[pop_500ms_ease-out] text-3xl font-black tracking-tight text-white sm:text-4xl">
							Bem-vindo ao Sistema
						</h2>
						<p className="text-base font-light text-emerald-300/80">
							Tudo que você precisa para gerenciar seu negócio
						</p>
					</div>

					{/* Sections grid */}
					<div className="mb-6 max-h-[55vh] space-y-3 overflow-y-auto pr-1 scrollbar-thin">
						{sections.map((section, sectionIdx) => {
							const Icon = section.icon;
							return (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: seções estáticas de changelog
									key={sectionIdx}
									className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.03] p-4 transition-colors hover:border-emerald-500/25 hover:bg-emerald-500/[0.06]"
									style={{
										animation: showSections
											? `fadeInLeft 0.5s ease-out ${sectionIdx * 0.1}s both`
											: 'none',
										opacity: showSections ? undefined : 0,
									}}
								>
									{/* Section header */}
									<div className="mb-2.5 flex items-center gap-2.5">
										<div
											className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${section.color} shadow-md shadow-emerald-500/20`}
										>
											<Icon className="h-4 w-4 text-white" />
										</div>
										<h3 className="text-sm font-bold text-white">
											{section.title}
										</h3>
									</div>

									{/* Items */}
									<div className="ml-[42px] space-y-1.5">
										{section.items.map((item, itemIdx) => (
											<div
												// biome-ignore lint/suspicious/noArrayIndexKey: itens estáticos de changelog
												key={itemIdx}
												className="flex items-start gap-2 text-[13px] text-slate-400"
											>
												<span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500/60" />
												<span>{item}</span>
											</div>
										))}
									</div>
								</div>
							);
						})}
					</div>

					{/* CTA button */}
					<div className="flex justify-center">
						<button
							onClick={() => setVisible(false)}
							className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-8 py-3.5 font-bold text-white shadow-lg shadow-emerald-500/30 transition-all duration-300 hover:from-emerald-500 hover:to-emerald-600 hover:shadow-xl hover:shadow-emerald-500/40 active:scale-[0.98]"
						>
							<span className="relative z-10">Começar a Explorar</span>
							<BarChart3 className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-0.5" />

							{/* Shine effect */}
							<div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
						</button>
					</div>

					{/* Footer */}
					<p className="mt-5 text-center text-xs text-slate-600">
						Next Layer &bull; Laser One &bull; Profissão Laser
					</p>
				</div>
			</div>

			<style jsx global>{`
				@keyframes pop {
					0% { transform: scale(0.8); opacity: 0; }
					50% { transform: scale(1.05); }
					100% { transform: scale(1); opacity: 1; }
				}
				@keyframes slideUp {
					0% { transform: translateY(30px); opacity: 0; }
					100% { transform: translateY(0); opacity: 1; }
				}
				@keyframes fadeInLeft {
					0% { transform: translateX(-10px); opacity: 0; }
					100% { transform: translateX(0); opacity: 1; }
				}
			`}</style>
		</div>
	);
}
