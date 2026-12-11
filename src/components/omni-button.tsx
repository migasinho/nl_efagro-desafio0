'use client';

import { ExternalLink, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function OmniButton() {
	return (
		<Button
			onClick={() =>
				window.open('https://omniresposta-meta-laser.vercel.app/', '_blank')
			}
			variant="outline"
			size="sm"
			className="bg-gradient-to-r from-emerald-50 to-blue-50 border-emerald-200 hover:from-emerald-100 hover:to-blue-100 hover:border-emerald-300 transition-all duration-200 shadow-sm hover:shadow-md group"
		>
			<Sparkles className="mr-2 h-4 w-4 text-emerald-600 group-hover:text-emerald-700" />
			<span className="font-medium text-emerald-700 group-hover:text-emerald-800">
				Omni AI Chat
			</span>
			<ExternalLink className="ml-2 h-3 w-3 text-emerald-500 group-hover:text-emerald-600" />
		</Button>
	);
}
