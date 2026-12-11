'use client';

import { Lightbulb, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFirstVisit } from '@/hooks/use-first-visit';

interface FirstVisitHintProps {
	moduleId: string;
	message: string;
	children: React.ReactNode;
}

export function FirstVisitHint({
	moduleId,
	message,
	children,
}: FirstVisitHintProps) {
	const { isFirstVisit, markVisited } = useFirstVisit(moduleId);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		if (isFirstVisit) {
			const showTimer = setTimeout(() => setVisible(true), 500);
			const hideTimer = setTimeout(() => {
				setVisible(false);
				markVisited();
			}, 8000);
			return () => {
				clearTimeout(showTimer);
				clearTimeout(hideTimer);
			};
		}
	}, [isFirstVisit, markVisited]);

	const handleDismiss = () => {
		setVisible(false);
		markVisited();
	};

	return (
		<div className="relative inline-block">
			{children}
			{visible && (
				<div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 animate-fade-up">
					<div className="relative rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 shadow-lg dark:border-emerald-800 dark:bg-emerald-950/90 max-w-xs">
						{/* Arrow */}
						<div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 border-l border-t border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/90" />
						<div className="flex items-start gap-2">
							<Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
							<p className="text-xs text-emerald-700 dark:text-emerald-300">
								{message}
							</p>
							<button
								type="button"
								onClick={handleDismiss}
								className="shrink-0 text-emerald-400 hover:text-emerald-600"
							>
								<X className="h-3.5 w-3.5" />
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
