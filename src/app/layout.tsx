import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type React from 'react';
import './globals.css';
import { QueryProvider } from '@/components/query-provider';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'] });

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
	maximumScale: 5,
	viewportFit: 'cover',
};

export const metadata: Metadata = {
	title: 'Fraga Legumes — Gestão',
	description: 'Sistema de gestão para o atacado de hortifrúti',
	icons: {
		icon: [
			{
				url: '/images/fraga-legumes-icon.png',
				type: 'image/png',
				sizes: '32x32',
			},
			{
				url: '/images/fraga-legumes-icon.png',
				type: 'image/png',
				sizes: '16x16',
			},
		],
		shortcut: '/images/fraga-legumes-icon.png',
		apple: '/images/fraga-legumes-icon.png',
	},
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="pt-BR" suppressHydrationWarning>
			<body className={inter.className}>
				<ThemeProvider
					attribute="class"
					defaultTheme="light"
					enableSystem
					disableTransitionOnChange
				>
					<QueryProvider>
						{children}
						<Toaster />
					</QueryProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
