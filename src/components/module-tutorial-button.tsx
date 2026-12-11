'use client';

import { GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InteractiveTutorial } from '@/components/interactive-tutorial';
import { useNavigation } from '@/components/navigation-context';
import { Button } from '@/components/ui/button';
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '@/components/ui/tooltip';
import { getModuleTutorialSteps } from '@/lib/module-tutorial-steps';
import { cn } from '@/lib/utils';

interface ModuleTutorialButtonProps {
	moduleId: string;
	className?: string;
}

export function ModuleTutorialButton({
	moduleId,
	className,
}: ModuleTutorialButtonProps) {
	const [showTutorial, setShowTutorial] = useState(false);
	const { pendingTutorial, clearPendingTutorial } = useNavigation();
	const steps = getModuleTutorialSteps(moduleId);

	// Abre sozinho quando o "Guia do Sistema" pede um tour guiado para este módulo
	useEffect(() => {
		if (pendingTutorial === moduleId) {
			if (steps.length > 0) setShowTutorial(true);
			clearPendingTutorial();
		}
	}, [pendingTutorial, moduleId, steps.length, clearPendingTutorial]);

	if (steps.length === 0) return null;

	return (
		<>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						variant="ghost"
						size="icon"
						data-tutorial-trigger
						className={cn(
							'h-7 w-7 text-muted-foreground hover:text-foreground',
							className,
						)}
						onClick={() => setShowTutorial(true)}
						aria-label="Tutorial do módulo"
					>
						<GraduationCap className="h-4 w-4" />
					</Button>
				</TooltipTrigger>
				<TooltipContent>Tutorial</TooltipContent>
			</Tooltip>

			{showTutorial && (
				<InteractiveTutorial
					steps={steps}
					onClose={() => setShowTutorial(false)}
				/>
			)}
		</>
	);
}
