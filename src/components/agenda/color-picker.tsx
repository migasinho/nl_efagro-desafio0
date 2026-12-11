'use client';

import { Check } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { CORES_PRESET } from '@/lib/agenda-types';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
	value: string;
	onChange: (hex: string) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
	const [open, setOpen] = React.useState(false);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="outline"
					className="h-10 w-full justify-start gap-2"
				>
					<span
						className="h-5 w-5 rounded-md border border-border"
						style={{ backgroundColor: value }}
					/>
					<span className="text-sm uppercase tracking-wide">{value}</span>
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-64" align="start">
				<div className="grid grid-cols-5 gap-2">
					{CORES_PRESET.map((cor) => (
						<button
							key={cor}
							type="button"
							onClick={() => {
								onChange(cor);
								setOpen(false);
							}}
							className={cn(
								'h-9 w-9 rounded-md border transition-transform hover:scale-110',
								value.toLowerCase() === cor && 'ring-2 ring-ring ring-offset-1',
							)}
							style={{ backgroundColor: cor }}
							aria-label={`Cor ${cor}`}
						>
							{value.toLowerCase() === cor && (
								<Check className="mx-auto h-4 w-4 text-white drop-shadow" />
							)}
						</button>
					))}
				</div>
				<div className="mt-3 flex items-center gap-2">
					<span className="text-xs text-muted-foreground">Personalizada</span>
					<input
						type="color"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						className="h-8 w-12 cursor-pointer rounded border border-border bg-background"
					/>
					<input
						type="text"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						className="h-8 flex-1 rounded border border-border bg-background px-2 text-xs uppercase"
					/>
				</div>
			</PopoverContent>
		</Popover>
	);
}
