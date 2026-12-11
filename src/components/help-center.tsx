'use client';

import {
	CircleHelp,
	GraduationCap,
	LayoutGrid,
	ListChecks,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigation } from '@/components/navigation-context';
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet';
import { getModuleTutorialSteps } from '@/lib/module-tutorial-steps';
import { MODULE_TITLES } from '@/lib/plan-features';

interface HelpItem {
	icon: typeof CircleHelp;
	title: string;
	description: string;
	action: () => void;
	color: string;
}

export function HelpCenter() {
	const [open, setOpen] = useState(false);
	const { activeComponent, setActiveComponent } = useNavigation();

	const moduleTitle = MODULE_TITLES[activeComponent] ?? activeComponent;
	const hasTutorial =
		(getModuleTutorialSteps(activeComponent)?.length ?? 0) > 0;

	const helpItems: HelpItem[] = [
		...(hasTutorial
			? [
					{
						icon: GraduationCap,
						title: `Tutorial: ${moduleTitle}`,
						description:
							'Clique no botão de tutorial no topo da página para um guia passo-a-passo.',
						action: () => {
							setOpen(false);
							// Trigger the tutorial button click
							const tutorialBtn = document.querySelector(
								'[data-tutorial-trigger]',
							) as HTMLButtonElement;
							tutorialBtn?.click();
						},
						color:
							'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
					},
				]
			: []),
		{
			icon: LayoutGrid,
			title: 'Mapa do Sistema',
			description:
				'Veja todos os módulos disponíveis, seus status e navegue facilmente.',
			action: () => {
				setOpen(false);
				setActiveComponent('dashboard');
			},
			color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
		},
		{
			icon: ListChecks,
			title: 'Checklist de Configuração',
			description: 'Veja o que falta configurar no Dashboard.',
			action: () => {
				setOpen(false);
				setActiveComponent('dashboard');
			},
			color:
				'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
		},
	];

	return (
		<>
			{/* Floating button */}
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="fixed bottom-6 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-lime-600 text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl active:scale-95 print:hidden"
				title="Ajuda"
			>
				<CircleHelp className="h-5 w-5" />
			</button>

			{/* Help sheet */}
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent side="right" className="w-[340px] sm:w-[380px]">
					<SheetHeader>
						<SheetTitle className="flex items-center gap-2">
							<CircleHelp className="h-5 w-5 text-emerald-500" />
							Central de Ajuda
						</SheetTitle>
					</SheetHeader>

					<div className="mt-6 space-y-3">
						{helpItems.map((item) => {
							const Icon = item.icon;
							return (
								<button
									key={item.title}
									type="button"
									onClick={item.action}
									className="group flex w-full items-start gap-3 rounded-xl border bg-background p-4 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20"
								>
									<div
										className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.color}`}
									>
										<Icon className="h-5 w-5" />
									</div>
									<div className="min-w-0">
										<p className="font-medium text-sm">{item.title}</p>
										<p className="mt-0.5 text-xs text-muted-foreground">
											{item.description}
										</p>
									</div>
								</button>
							);
						})}
					</div>

					<div className="mt-8 rounded-xl border bg-muted/30 p-4">
						<p className="text-xs font-medium text-muted-foreground">
							Dica: Cada módulo tem um botão{' '}
							<GraduationCap className="inline h-3.5 w-3.5" /> no topo da página
							com um tutorial interativo guiado.
						</p>
					</div>
				</SheetContent>
			</Sheet>
		</>
	);
}
