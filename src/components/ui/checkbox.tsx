'use client';

import { Check } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

interface CheckboxProps
	extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
	onCheckedChange?: (checked: boolean) => void;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
	({ className, checked, onCheckedChange, onChange, ...props }, ref) => {
		const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
			if (onCheckedChange) {
				onCheckedChange(e.target.checked);
			}
			if (onChange) {
				onChange(e);
			}
		};

		return (
			<label className="relative inline-flex items-center cursor-pointer">
				<input
					type="checkbox"
					ref={ref}
					className="sr-only"
					checked={checked}
					onChange={handleChange}
					{...props}
				/>
				<div
					className={cn(
						'h-4 w-4 shrink-0 rounded-sm border-2 border-primary bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center transition-colors',
						checked && 'bg-primary text-primary-foreground',
						className,
					)}
				>
					{checked && <Check className="h-3 w-3 text-current" />}
				</div>
			</label>
		);
	},
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
