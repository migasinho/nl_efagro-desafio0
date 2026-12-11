import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const schema = z.object({
	itens: z
		.array(
			z.object({
				produtoId: z.string().min(1),
				vendaItemId: z.string().optional().nullable(),
				qtdKg: z.number().nonnegative(),
				precoUnitario: z.number().nonnegative(),
				// Unidade do cliente (ex.: bandeja). Quando vem, quantidade e preço
				// são nessa unidade e o kg/preço por kg são derivados no servidor.
				unidade: z.string().max(10).optional().nullable(),
				quantidade: z.number().nonnegative().optional().nullable(),
				pesoBandejaG: z.number().nonnegative().optional().nullable(),
				precoUnidade: z.number().nonnegative().optional().nullable(),
			}),
		)
		.min(1, 'Informe ao menos um item do romaneio'),
});

/**
 * POST /api/faturas/:id/romaneio
 * Substitui os itens da fatura pelos itens do romaneio do cliente (autoritativo).
 * A quantidade vem do romaneio; o preço pode diferir do estimado. Recalcula o total.
 * Não mexe no estoque — divergências são tratadas em /reconciliar.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const fatura = await prisma.fatura.findFirst({
		where: { id, companyId: ctx.companyId },
	});
	if (!fatura) {
		return NextResponse.json(
			{ error: 'Fatura não encontrada' },
			{ status: 404 },
		);
	}
	if (fatura.status !== 'RASCUNHO') {
		return NextResponse.json(
			{ error: 'Romaneio só pode ser lançado em fatura rascunho.' },
			{ status: 409 },
		);
	}

	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const itens = parsed.data.itens.map(normalizarItem);
	const valorTotal = arred(
		itens.reduce((acc, it) => acc + it.total, 0),
		2,
	);

	const atualizada = await prisma.$transaction(async (tx) => {
		await tx.faturaItem.deleteMany({ where: { faturaId: id } });
		for (const it of itens) {
			await tx.faturaItem.create({ data: { faturaId: id, ...it } });
		}
		return tx.fatura.update({
			where: { id },
			data: { valorTotal },
			include: { itens: true },
		});
	});

	return NextResponse.json(atualizada);
}

const arred = (v: number, casas: number) => {
	const f = 10 ** casas;
	return Math.round((v + Number.EPSILON) * f) / f;
};

/**
 * Item em bandeja/caixa: quantidade × preço por unidade é o total; o kg sai do
 * peso da bandeja (ou do kg informado, p/ caixa) e o preço por kg é total ÷ kg.
 * Item em kg: kg × preço por kg, como sempre.
 */
function normalizarItem(it: z.infer<typeof schema>['itens'][number]) {
	const unidade = it.unidade || 'kg';
	const quantidade = Number(it.quantidade ?? 0);
	const precoUnidade = Number(it.precoUnidade ?? 0);
	const base = {
		produtoId: it.produtoId,
		vendaItemId: it.vendaItemId ?? null,
	};

	if (unidade !== 'kg' && it.quantidade != null && it.precoUnidade != null) {
		const peso = Number(it.pesoBandejaG ?? 0);
		const qtdKg =
			unidade === 'BJ' && peso > 0
				? arred((quantidade * peso) / 1000, 3)
				: it.qtdKg;
		const total = arred(quantidade * precoUnidade, 2);
		return {
			...base,
			unidade,
			quantidade,
			pesoBandejaG: peso > 0 ? peso : null,
			precoUnidade,
			qtdKg,
			precoUnitario: qtdKg > 0 ? arred(total / qtdKg, 2) : precoUnidade,
			total,
		};
	}

	return {
		...base,
		unidade: 'kg',
		quantidade: it.qtdKg,
		pesoBandejaG: null,
		precoUnidade: it.precoUnitario,
		qtdKg: it.qtdKg,
		precoUnitario: it.precoUnitario,
		total: arred(it.qtdKg * it.precoUnitario, 2),
	};
}
