'use client';

import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';
import { login } from '@/app/actions/auth';
import {
	ENFEITE_LOGO_LARGA,
	EnfeiteLogo,
} from '@/components/temas-datas/enfeite-logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCompanyLogo } from '@/hooks/use-company-logo';
import { COMPANY_NAME } from '@/lib/company';

export function LoginForm() {
	const [state, action, isPending] = useActionState(login, {
		error: '',
		success: false,
	});
	const [showPassword, setShowPassword] = useState(false);
	const [blockedMsg, setBlockedMsg] = useState<string>('');
	const { logoUrl } = useCompanyLogo();

	useEffect(() => {
		try {
			const msg = localStorage.getItem('blockedNotice');
			if (msg) {
				setBlockedMsg(msg);
				localStorage.removeItem('blockedNotice');
			}
		} catch {}
	}, []);

	return (
		<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-lime-50 to-emerald-100 dark:from-emerald-950 dark:via-emerald-950/60 dark:to-lime-950/40 p-4">
			<Card className="w-full max-w-md shadow-xl border-emerald-100 dark:border-emerald-900/60">
				<CardHeader className="text-center">
					<div className="mx-auto flex items-center justify-center mb-2">
						<div className="relative">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							{/* biome-ignore lint/performance/noImgElement: logo dinâmica por empresa, sem domínio configurado para next/image */}
							<img
								src={logoUrl || '/images/fraga-legumes-logo.png'}
								alt="Logo da Empresa"
								width={220}
								height={149}
								className="h-28 w-auto object-contain relative z-10 drop-shadow-md dark:rounded-xl dark:bg-white/90 dark:px-3 dark:py-2"
							/>
							<EnfeiteLogo className={ENFEITE_LOGO_LARGA} />
						</div>
					</div>
					<CardTitle className="text-2xl font-bold text-primary">
						{COMPANY_NAME}
					</CardTitle>
					<CardDescription>Sistema de Controle de Estoque</CardDescription>
				</CardHeader>
				<CardContent>
					<form action={action} className="space-y-4">
						{blockedMsg && (
							<Alert>
								<AlertCircle className="h-4 w-4" />
								<AlertDescription>
									{blockedMsg} Entre em contato com o administrador.
								</AlertDescription>
							</Alert>
						)}
						{state.error && (
							<Alert variant="destructive">
								<AlertCircle className="h-4 w-4" />
								<AlertDescription>{state.error}</AlertDescription>
							</Alert>
						)}

						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								name="email"
								type="email"
								placeholder="seu@email.com"
								required
								disabled={isPending}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="password">Senha</Label>
							<div className="relative">
								<Input
									id="password"
									name="password"
									type={showPassword ? 'text' : 'password'}
									placeholder="Sua senha"
									required
									disabled={isPending}
								/>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
									onClick={() => setShowPassword(!showPassword)}
									disabled={isPending}
								>
									{showPassword ? (
										<EyeOff className="h-4 w-4 text-gray-400" />
									) : (
										<Eye className="h-4 w-4 text-gray-400" />
									)}
								</Button>
							</div>
						</div>

						<Button type="submit" className="w-full" disabled={isPending}>
							{isPending ? 'Entrando...' : 'Entrar'}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
