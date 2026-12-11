'use client';

import type * as React from 'react';
import { cn } from '@/lib/utils';

function TopBar({
	className,
	children,
	...props
}: React.ComponentProps<'header'>) {
	return (
		<header
			data-slot="topbar"
			data-topbar="true"
			className={cn(
				'fixed top-0 left-0 right-0 z-20 flex h-14 w-full shrink-0 items-center gap-2 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60',
				className,
			)}
			{...props}
		>
			{children}
		</header>
	);
}

function TopBarSection({
	className,
	children,
	...props
}: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="topbar-section"
			className={cn('flex items-center gap-2', className)}
			{...props}
		>
			{children}
		</div>
	);
}

function TopBarDivider({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="topbar-divider"
			className={cn('h-6 w-px bg-border', className)}
			{...props}
		/>
	);
}

export { TopBar, TopBarSection, TopBarDivider };
