'use client';

import { Loader2, MessageSquare, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const EXEMPLOS = [
	'tenho 50 chaveiros pretos a 10 reais',
	'quero cadastrar 3 canecas brancas de 25 reais e 2 copos transparentes de 15',
	'20 canecas mágicas 325ml a 35 reais',
];

export function CadastroConversacionalButton() {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [message, setMessage] = useState('');
	const [loading, setLoading] = useState(false);

	const handleSubmit = async () => {
		if (message.trim().length < 3) {
			toast.error('Descreva melhor o que quer cadastrar');
			return;
		}
		setLoading(true);
		try {
			const res = await fetch('/api/produto/from-message', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message, autoImport: true }),
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || 'Falha');
			toast.success(data.message ?? 'Produtos cadastrados!');
			setOpen(false);
			setMessage('');
			router.refresh();
		} catch (err) {
			console.error(err);
			toast.error(err instanceof Error ? err.message : 'Erro');
		} finally {
			setLoading(false);
		}
	};

	return (
		<>
			<Button type="button" variant="outline" onClick={() => setOpen(true)}>
				<MessageSquare className="mr-2 h-4 w-4" />
				Cadastrar conversando
			</Button>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="max-w-lg">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<MessageSquare className="h-5 w-5 text-emerald-500" />
							Cadastrar em linguagem natural
						</DialogTitle>
						<DialogDescription>
							Escreva como você falaria no WhatsApp. A IA entende quantidade,
							cor, preço e cadastra automaticamente.
						</DialogDescription>
					</DialogHeader>

					<Textarea
						placeholder="Ex: tenho 50 chaveiros pretos a 10 reais"
						value={message}
						onChange={(e) => setMessage(e.target.value)}
						rows={4}
						disabled={loading}
					/>

					<div className="space-y-2">
						<p className="text-xs font-semibold uppercase text-muted-foreground">
							Exemplos rápidos
						</p>
						<div className="flex flex-wrap gap-2">
							{EXEMPLOS.map((ex) => (
								<button
									key={ex}
									type="button"
									onClick={() => setMessage(ex)}
									disabled={loading}
									className="rounded-full border bg-muted/40 px-3 py-1 text-xs transition-colors hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/30"
								>
									{ex}
								</button>
							))}
						</div>
					</div>

					<DialogFooter className="gap-2 sm:gap-0">
						<Button
							variant="outline"
							onClick={() => setOpen(false)}
							disabled={loading}
						>
							Cancelar
						</Button>
						<Button
							onClick={handleSubmit}
							disabled={loading || message.trim().length < 3}
							className="bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700"
						>
							{loading ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Processando...
								</>
							) : (
								<>
									<Sparkles className="mr-2 h-4 w-4" />
									Cadastrar
								</>
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
