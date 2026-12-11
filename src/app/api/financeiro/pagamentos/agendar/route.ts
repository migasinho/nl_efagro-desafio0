import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET() {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const itens = await prisma.pagamentoAgendado.findMany({
			include: {
				banco: true,
			},
			orderBy: [{ dataVencimento: 'asc' }, { createdAt: 'desc' }],
		});
		return NextResponse.json(itens, { status: 200 });
	} catch (error) {
		console.error('[GET /financeiro/pagamentos/agendar]', error);
		return NextResponse.json(
			{ error: 'Falha ao buscar agenda.' },
			{ status: 500 },
		);
	}
}

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { descricao, favorecido, valor, dataVencimento, metodo, bancoId } =
			body as {
				descricao?: unknown;
				favorecido?: unknown;
				valor?: unknown;
				dataVencimento?: unknown;
				metodo?: unknown;
				bancoId?: unknown;
			};

		// Validações e coerções robustas
		const desc = typeof descricao === 'string' ? descricao.trim() : '';
		const fav = typeof favorecido === 'string' ? favorecido.trim() : '';
		const valorNum = typeof valor === 'number' ? valor : Number(valor);
		const vencStr = typeof dataVencimento === 'string' ? dataVencimento : '';
		const vencDate = vencStr ? new Date(vencStr) : undefined;
		const bancoIdStr = typeof bancoId === 'string' ? bancoId.trim() : null;

		if (!desc || !fav) {
			return NextResponse.json(
				{ error: "'descricao' e 'favorecido' são obrigatórios." },
				{ status: 400 },
			);
		}
		if (!Number.isFinite(valorNum) || valorNum <= 0) {
			return NextResponse.json(
				{ error: "'valor' inválido (use número maior que 0)." },
				{ status: 400 },
			);
		}
		if (!vencDate || Number.isNaN(vencDate.getTime())) {
			return NextResponse.json(
				{ error: "'dataVencimento' inválida (use YYYY-MM-DD)." },
				{ status: 400 },
			);
		}

		// Validar banco se fornecido
		if (bancoIdStr) {
			const banco = await prisma.banco.findUnique({
				where: { id: bancoIdStr },
			});
			if (!banco || !banco.ativo) {
				return NextResponse.json(
					{ error: 'Banco não encontrado ou inativo.' },
					{ status: 400 },
				);
			}
		}

		const created = await prisma.pagamentoAgendado.create({
			data: {
				descricao: desc,
				favorecido: fav,
				valor: valorNum,
				dataVencimento: vencDate,
				metodo:
					typeof metodo === 'string' && metodo.trim() ? String(metodo) : null,
				bancoId: bancoIdStr,
			},
			include: {
				banco: true,
			},
		});

		return NextResponse.json(created, { status: 201 });
	} catch (error) {
		console.error('[POST /financeiro/pagamentos/agendar]', error);
		return NextResponse.json(
			{ error: 'Falha ao agendar pagamento.' },
			{ status: 500 },
		);
	}
}

export async function PUT(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const {
			id,
			status,
			descricao,
			favorecido,
			valor,
			dataVencimento,
			metodo,
			bancoId,
		} = body;
		if (!id) {
			return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });
		}

		const dadosAtualizacao: any = {};
		if (status !== undefined) dadosAtualizacao.status = status;
		if (descricao !== undefined)
			dadosAtualizacao.descricao = String(descricao).trim();
		if (favorecido !== undefined)
			dadosAtualizacao.favorecido = String(favorecido).trim();
		if (valor !== undefined) dadosAtualizacao.valor = Number(valor);
		if (dataVencimento !== undefined)
			dadosAtualizacao.dataVencimento = new Date(dataVencimento);
		if (metodo !== undefined)
			dadosAtualizacao.metodo = metodo ? String(metodo).trim() : null;
		if (bancoId !== undefined) {
			if (bancoId === null) {
				dadosAtualizacao.bancoId = null;
			} else {
				const banco = await prisma.banco.findUnique({
					where: { id: bancoId },
				});
				if (!banco || !banco.ativo) {
					return NextResponse.json(
						{ error: 'Banco não encontrado ou inativo.' },
						{ status: 400 },
					);
				}
				dadosAtualizacao.bancoId = bancoId;
			}
		}

		const updated = await prisma.pagamentoAgendado.update({
			where: { id },
			data: dadosAtualizacao,
			include: {
				banco: true,
			},
		});
		return NextResponse.json(updated, { status: 200 });
	} catch (error) {
		console.error('[PUT /financeiro/pagamentos/agendar]', error);
		return NextResponse.json(
			{ error: 'Falha ao atualizar item da agenda.' },
			{ status: 500 },
		);
	}
}

export async function DELETE(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id');
		if (!id)
			return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });
		await prisma.pagamentoAgendado.delete({ where: { id } });
		return NextResponse.json({ ok: true }, { status: 200 });
	} catch (error) {
		console.error('[DELETE /financeiro/pagamentos/agendar]', error);
		return NextResponse.json(
			{ error: 'Falha ao remover item.' },
			{ status: 500 },
		);
	}
}
