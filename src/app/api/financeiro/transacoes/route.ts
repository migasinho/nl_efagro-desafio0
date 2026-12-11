import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

// GET - Listar todas as transações
export async function GET(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const bancoId = searchParams.get('bancoId');

		const where: any = {};
		if (bancoId) {
			where.bancoId = bancoId;
		}

		const transacoes = await prisma.transacoes.findMany({
			where,
			include: {
				banco: true,
			},
			orderBy: { criado: 'desc' },
		});

		return NextResponse.json(transacoes, { status: 200 });
	} catch (error) {
		console.error('[GET /financeiro/transacoes]', error);
		return NextResponse.json(
			{ error: 'Falha ao buscar transações.' },
			{ status: 500 },
		);
	}
}

// POST - Criar nova transação
export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { tipo, categoria, descricao, metodo, status, valor, bancoId } = body;

		// Validações
		if (
			tipo === undefined ||
			categoria === undefined ||
			metodo === undefined ||
			status === undefined ||
			valor === undefined
		) {
			return NextResponse.json(
				{
					error: 'Campos obrigatórios: tipo, categoria, metodo, status, valor.',
				},
				{ status: 400 },
			);
		}

		if (tipo !== 1 && tipo !== 2) {
			return NextResponse.json(
				{ error: 'Tipo deve ser 1 (entrada) ou 2 (saída).' },
				{ status: 400 },
			);
		}

		if (status !== 1 && status !== 2 && status !== 3) {
			return NextResponse.json(
				{ error: 'Status deve ser 1 (pago), 2 (pendente) ou 3 (atrasado).' },
				{ status: 400 },
			);
		}

		const valorNum = Number(valor);
		if (!Number.isFinite(valorNum) || valorNum <= 0) {
			return NextResponse.json(
				{ error: 'Valor deve ser um número maior que zero.' },
				{ status: 400 },
			);
		}

		// Validar se o banco existe (se fornecido)
		if (bancoId) {
			const banco = await prisma.banco.findUnique({
				where: { id: bancoId },
			});
			if (!banco || !banco.ativo) {
				return NextResponse.json(
					{ error: 'Banco não encontrado ou inativo.' },
					{ status: 400 },
				);
			}
		}

		const novaTransacao = await prisma.transacoes.create({
			data: {
				tipo: Number(tipo),
				categoria: Number(categoria),
				descricao: descricao ? String(descricao).trim() : null,
				metodo: Number(metodo),
				status: Number(status),
				valor: valorNum,
				bancoId: bancoId || null,
			},
			include: {
				banco: true,
			},
		});

		return NextResponse.json(novaTransacao, { status: 201 });
	} catch (error) {
		console.error('[POST /financeiro/transacoes]', error);
		return NextResponse.json(
			{ error: 'Falha ao criar transação.' },
			{ status: 500 },
		);
	}
}

// PUT - Atualizar transação
export async function PUT(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { id, tipo, categoria, descricao, metodo, status, valor, bancoId } =
			body;

		if (!id) {
			return NextResponse.json(
				{ error: 'ID da transação é obrigatório.' },
				{ status: 400 },
			);
		}

		const dadosAtualizacao: any = {};
		if (tipo !== undefined) dadosAtualizacao.tipo = Number(tipo);
		if (categoria !== undefined) dadosAtualizacao.categoria = Number(categoria);
		if (descricao !== undefined)
			dadosAtualizacao.descricao = descricao ? String(descricao).trim() : null;
		if (metodo !== undefined) dadosAtualizacao.metodo = Number(metodo);
		if (status !== undefined) dadosAtualizacao.status = Number(status);
		if (valor !== undefined) dadosAtualizacao.valor = Number(valor);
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

		const transacaoAtualizada = await prisma.transacoes.update({
			where: { id },
			data: dadosAtualizacao,
			include: {
				banco: true,
			},
		});

		return NextResponse.json(transacaoAtualizada, { status: 200 });
	} catch (error) {
		console.error('[PUT /financeiro/transacoes]', error);
		return NextResponse.json(
			{ error: 'Falha ao atualizar transação.' },
			{ status: 500 },
		);
	}
}

// DELETE - Deletar transação
export async function DELETE(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id');

		if (!id) {
			return NextResponse.json(
				{ error: 'ID da transação é obrigatório.' },
				{ status: 400 },
			);
		}

		await prisma.transacoes.delete({
			where: { id },
		});

		return NextResponse.json({ ok: true }, { status: 200 });
	} catch (error) {
		console.error('[DELETE /financeiro/transacoes]', error);
		return NextResponse.json(
			{ error: 'Falha ao deletar transação.' },
			{ status: 500 },
		);
	}
}
