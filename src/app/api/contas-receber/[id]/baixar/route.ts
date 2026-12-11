import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAgroContext } from '@/lib/agro-context';
import prisma from '@/lib/prisma';

const formasPagamento = ['DINHEIRO', 'CHEQUE', 'DEPOSITO', 'CARTAO', 'PIX'] as const;

const schema = z
	.object({
		valor: z.number().finite().positive('Informe um valor positivo'),
		tipo: z.enum(['PAGAMENTO', 'ABATIMENTO']),
		formaPagamento: z.enum(formasPagamento).optional(),
		data: z.coerce.date().optional(),
		observacao: z.string().trim().max(2000).optional().nullable(),
		chaveIdempotencia: z
			.string()
			.trim()
			.min(1, 'Informe a chave de idempotência.')
			.max(128)
			.optional(),
	})
	.superRefine((data, issue) => {
		if (data.tipo === 'PAGAMENTO' && !data.formaPagamento) {
			issue.addIssue({
				code: 'custom',
				path: ['formaPagamento'],
				message: 'Informe a forma de pagamento.',
			});
		}
		if (data.tipo === 'ABATIMENTO' && data.formaPagamento) {
			issue.addIssue({
				code: 'custom',
				path: ['formaPagamento'],
				message: 'Abatimento não possui forma de pagamento.',
			});
		}
	});

/**
 * POST /api/contas-receber/:id/baixar
 *
 * Registra um evento append-only de PAGAMENTO ou ABATIMENTO. O bônus deve ser
 * enviado como ABATIMENTO; por isso nunca é somado a valorPago. Nenhuma ação
 * deste endpoint movimenta estoque.
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const ctx = await requireAgroContext();
	if (ctx instanceof NextResponse) return ctx;
	const { id } = await params;

	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return NextResponse.json(
			{ error: 'Dados inválidos', detalhes: parsed.error.flatten() },
			{ status: 400 },
		);
	}

	const valor = toCents(parsed.data.valor);
	if (valor <= 0 || Math.abs(parsed.data.valor - valor) > 0.000001) {
		return NextResponse.json(
			{ error: 'O valor deve ter no máximo duas casas decimais.' },
			{ status: 400 },
		);
	}
	const chaveIdempotencia = parsed.data.chaveIdempotencia;
	if (!chaveIdempotencia) {
		return NextResponse.json(
			{ error: 'Informe a chave de idempotência.' },
			{ status: 400 },
		);
	}
	const tentativa = {
		contaReceberId: id,
		valor,
		tipo: parsed.data.tipo,
		formaPagamento:
			parsed.data.tipo === 'PAGAMENTO' ? parsed.data.formaPagamento ?? null : null,
		data: toUtcDateOnly(parsed.data.data ?? new Date()),
		observacao: parsed.data.observacao || null,
	};

	try {
		const result = await prisma.$transaction(async (tx) => {
			// Lock pessimista evita que duas baixas concorrentes ultrapassem o saldo.
			const locked = await tx.$queryRaw<Array<{ id: string }>>`
				SELECT "id" FROM "contas_receber"
				WHERE "id" = ${id} AND "companyId" = ${ctx.companyId}
				FOR UPDATE
			`;
			if (locked.length === 0) throw new ContaNotFoundError();

			const conta = await tx.contaReceber.findUnique({ where: { id } });
			if (!conta) throw new ContaNotFoundError();
			// A verificação ocorre após o lock: uma segunda requisição com a mesma
			// chave espera a primeira concluir e devolve seu resultado, sem duplicar.
			const liquidacaoExistente = await tx.liquidacaoContaReceber.findUnique({
				where: {
					companyId_chaveIdempotencia: {
						companyId: ctx.companyId,
						chaveIdempotencia,
					},
				},
				include: {
					contaReceber: {
						include: {
							liquidacoes: {
								orderBy: [{ data: 'asc' }, { createdAt: 'asc' }],
							},
						},
					},
				},
			});
			if (liquidacaoExistente) {
				if (!temMesmoPayload(liquidacaoExistente, tentativa)) {
					throw new IdempotencyConflictError();
				}
				return { conta: liquidacaoExistente.contaReceber, replayed: true };
			}
			if (conta.status === 'PAGA') throw new ContaQuitadaError();

			const saldo = toCents(
				Number(conta.valor) - Number(conta.valorPago) - Number(conta.valorAbatido),
			);
			if (valor > saldo) throw new ValorExcedenteError(saldo);

			const novoPago =
				parsed.data.tipo === 'PAGAMENTO'
					? toCents(Number(conta.valorPago) + valor)
					: Number(conta.valorPago);
			const novoAbatido =
				parsed.data.tipo === 'ABATIMENTO'
					? toCents(Number(conta.valorAbatido) + valor)
					: Number(conta.valorAbatido);
			const quitada =
				toCents(Number(conta.valor) - novoPago - novoAbatido) <= 0;
			await tx.liquidacaoContaReceber.create({
				data: {
					contaReceberId: tentativa.contaReceberId,
					companyId: ctx.companyId,
					chaveIdempotencia,
					tipo: tentativa.tipo,
					formaPagamento: tentativa.formaPagamento,
					valor: tentativa.valor,
					data: tentativa.data,
					observacao: tentativa.observacao,
				},
			});

			// Mantém o histórico usado pelo recibo PDF já disponível na main.
			if (tentativa.tipo === 'PAGAMENTO') {
				await tx.contaReceberPagamento.create({
					data: {
						companyId: ctx.companyId,
						contaReceberId: conta.id,
						valor: tentativa.valor,
						saldoApos: Math.max(0, Number(conta.valor) - novoPago - novoAbatido),
						dataPagamento: tentativa.data,
						metodo: tentativa.formaPagamento,
						observacoes: tentativa.observacao,
					},
				});
			}

			const atualizada = await tx.contaReceber.update({
				where: { id: conta.id },
				data: {
					valorPago: novoPago,
					valorAbatido: novoAbatido,
					status: quitada ? 'PAGA' : 'PARCIAL',
					dataPagamento: quitada ? tentativa.data : conta.dataPagamento,
				},
				include: { liquidacoes: { orderBy: [{ data: 'asc' }, { createdAt: 'asc' }] } },
			});

			if (quitada) {
				const pendentes = await tx.contaReceber.count({
					where: { faturaId: conta.faturaId, status: { not: 'PAGA' } },
				});
				if (pendentes === 0) {
					await tx.fatura.update({
						where: { id: conta.faturaId },
						data: { status: 'PAGA' },
					});
				}
			}

			return { conta: atualizada, replayed: false };
		});

		return NextResponse.json({ ...result.conta, replayed: result.replayed });
	} catch (error) {
		if (error instanceof ContaNotFoundError) {
			return NextResponse.json({ error: 'Conta não encontrada.' }, { status: 404 });
		}
		if (error instanceof ContaQuitadaError) {
			return NextResponse.json({ error: 'Conta já quitada.' }, { status: 409 });
		}
		if (error instanceof ValorExcedenteError) {
			return NextResponse.json(
				{ error: `Valor superior ao saldo restante de ${error.saldo.toFixed(2)}.` },
				{ status: 409 },
			);
		}
		if (error instanceof IdempotencyConflictError) {
			return NextResponse.json(
				{ error: 'Esta chave de idempotência já foi usada com dados diferentes.' },
				{ status: 409 },
			);
		}
		if (isUniqueIdempotencyError(error)) {
			try {
				const replay = await encontrarReplay(ctx.companyId, chaveIdempotencia, tentativa);
				if (replay) return NextResponse.json({ ...replay, replayed: true });
			} catch (replayError) {
				if (replayError instanceof IdempotencyConflictError) {
					return NextResponse.json(
						{ error: 'Esta chave de idempotência já foi usada com dados diferentes.' },
						{ status: 409 },
					);
				}
				throw replayError;
			}
		}
		throw error;
	}
}

class ContaNotFoundError extends Error {}
class ContaQuitadaError extends Error {}
class IdempotencyConflictError extends Error {}
class ValorExcedenteError extends Error {
	constructor(readonly saldo: number) {
		super('Valor excede o saldo da conta');
	}
}

function toCents(value: number) {
	return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toUtcDateOnly(date: Date) {
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
	);
}

function isUniqueIdempotencyError(error: unknown) {
	return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

type TentativaLiquidacao = {
	contaReceberId: string;
	valor: number;
	tipo: 'PAGAMENTO' | 'ABATIMENTO';
	formaPagamento: (typeof formasPagamento)[number] | null;
	data: Date;
	observacao: string | null;
};

function temMesmoPayload(
	liquidacao: {
		contaReceberId: string;
		valor: { toString(): string } | number;
		tipo: string;
		formaPagamento: string | null;
		data: Date;
		observacao: string | null;
	},
	tentativa: TentativaLiquidacao,
) {
	return (
		liquidacao.contaReceberId === tentativa.contaReceberId &&
		Math.round(Number(liquidacao.valor) * 100) ===
			Math.round(tentativa.valor * 100) &&
		liquidacao.tipo === tentativa.tipo &&
		liquidacao.formaPagamento === tentativa.formaPagamento &&
		liquidacao.data.getTime() === tentativa.data.getTime() &&
		(liquidacao.observacao ?? null) === tentativa.observacao
	);
}

async function encontrarReplay(
	companyId: string,
	chaveIdempotencia: string,
	tentativa: TentativaLiquidacao,
) {
	const liquidacao = await prisma.liquidacaoContaReceber.findUnique({
		where: { companyId_chaveIdempotencia: { companyId, chaveIdempotencia } },
		include: {
			contaReceber: {
				include: {
					liquidacoes: { orderBy: [{ data: 'asc' }, { createdAt: 'asc' }] },
				},
			},
		},
	});
	if (!liquidacao) return null;
	if (!temMesmoPayload(liquidacao, tentativa)) throw new IdempotencyConflictError();
	return liquidacao.contaReceber;
}
