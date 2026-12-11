import { toast } from 'sonner';

export interface StockChangeOptions {
	productName?: string;
	variationColor?: string;
	onUndo?: () => void | Promise<void>;
}

/**
 * Notificação unificada para mudanças de quantidade de estoque.
 * Substitui as duas toasts duplicadas que existiam em gestao-estoque.tsx.
 *
 * - Exibe delta (+N ou -N) e destino
 * - Inclui botão "Desfazer" quando callback é passado
 * - Usa ID estável para consolidar múltiplas alterações rápidas na mesma variação
 */
export function notifyStockChange(
	originalQty: number,
	newQty: number,
	options: StockChangeOptions = {},
): void {
	const delta = newQty - originalQty;
	const { productName, variationColor, onUndo } = options;

	const targetLabel = [productName, variationColor].filter(Boolean).join(' · ');

	// Sem mudança real: apenas confirmação leve
	if (delta === 0) {
		toast.success('Quantidade confirmada', {
			id: targetLabel ? `stock-${targetLabel}` : undefined,
			duration: 1500,
		});
		return;
	}

	const sign = delta > 0 ? '+' : '';
	const title = `Estoque ${delta > 0 ? 'aumentado' : 'reduzido'} ${sign}${delta}`;
	const description = [
		targetLabel && `Item: ${targetLabel}`,
		`De ${originalQty} para ${newQty}`,
	]
		.filter(Boolean)
		.join(' · ');

	toast.success(title, {
		id: targetLabel ? `stock-${targetLabel}` : undefined,
		description,
		duration: 3500,
		...(onUndo && {
			action: {
				label: 'Desfazer',
				onClick: () => {
					void onUndo();
				},
			},
		}),
	});
}
