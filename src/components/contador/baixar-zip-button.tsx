'use client';

import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

/** Baixa o ZIP (XML + DANFE + índice) das notas do mês. */
export function BaixarZipButton({
	mes,
	status = 'autorizada,cancelada',
}: {
	mes: string;
	status?: string;
}) {
	const [baixando, setBaixando] = useState(false);

	const baixar = async () => {
		if (!mes) {
			toast.error('Escolha o mês.');
			return;
		}
		setBaixando(true);
		try {
			const res = await fetch(
				`/api/gerencia-system/fiscal/exportar?mes=${encodeURIComponent(mes)}&status=${encodeURIComponent(status)}`,
				{ credentials: 'include' },
			);
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				toast.error(data.error || 'Não foi possível gerar o arquivo');
				return;
			}
			const semXml = Number(res.headers.get('X-Notas-Sem-Xml') ?? 0);
			const semPdf = Number(res.headers.get('X-Notas-Sem-Pdf') ?? 0);
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `nfes-${mes}.zip`;
			a.click();
			URL.revokeObjectURL(url);
			if (semXml + semPdf > 0) {
				toast.warning(
					`Arquivo gerado, mas faltaram ${semXml} XML e ${semPdf} DANFE (veja o indice.csv).`,
				);
			} else {
				toast.success('Arquivo gerado');
			}
		} catch {
			toast.error('Erro ao baixar o arquivo');
		} finally {
			setBaixando(false);
		}
	};

	return (
		<Button
			type="button"
			variant="outline"
			onClick={baixar}
			disabled={baixando}
		>
			{baixando ? (
				<Loader2 className="mr-1 h-4 w-4 animate-spin" />
			) : (
				<Download className="mr-1 h-4 w-4" />
			)}
			Baixar ZIP do mês
		</Button>
	);
}
