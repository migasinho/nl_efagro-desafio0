import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

// Função auxiliar para calcular o saldo atual de um banco
async function calcularSaldoBanco(bancoId: string): Promise<number> {
	const banco = await prisma.banco.findUnique({
		where: { id: bancoId },
	});

	if (!banco) return 0;

	// Saldo inicial
	let saldo = Number(banco.saldoInicial);

	// Somar entradas (tipo = 1) e subtrair saídas (tipo = 2) das transações
	const transacoes = await prisma.transacoes.findMany({
		where: { bancoId: bancoId },
	});

	transacoes.forEach((t) => {
		if (t.tipo === 1) {
			// Entrada
			saldo += Number(t.valor);
		} else if (t.tipo === 2) {
			// Saída
			saldo -= Number(t.valor);
		}
	});

	// Subtrair pagamentos a fornecedores
	const pagamentosFornecedor = await prisma.pagamentoFornecedor.findMany({
		where: { bancoId: bancoId },
	});

	pagamentosFornecedor.forEach((p) => {
		saldo -= Number(p.valor);
	});

	// Subtrair pagamentos agendados que foram pagos (status = "pago")
	const pagamentosAgendadosPagos = await prisma.pagamentoAgendado.findMany({
		where: {
			bancoId: bancoId,
			status: 'pago',
		},
	});

	pagamentosAgendadosPagos.forEach((p) => {
		saldo -= Number(p.valor);
	});

	return saldo;
}

// GET - Listar todos os bancos com saldo calculado
export async function GET() {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const bancos = await prisma.banco.findMany({
			where: { ativo: true },
			orderBy: { createdAt: 'desc' },
		});

		// Calcular saldo para cada banco
		const bancosComSaldo = await Promise.all(
			bancos.map(async (banco) => {
				const saldoAtual = await calcularSaldoBanco(banco.id);
				return {
					...banco,
					saldo: saldoAtual,
				};
			}),
		);

		return NextResponse.json(bancosComSaldo, { status: 200 });
	} catch (error) {
		console.error('[GET /financeiro/bancos]', error);
		return NextResponse.json(
			{ error: 'Falha ao buscar bancos.' },
			{ status: 500 },
		);
	}
}

// POST - Criar novo banco
export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { nome, agencia, conta, tipo, saldoInicial } = body;

		if (!nome || !agencia || !conta || !tipo) {
			return NextResponse.json(
				{ error: 'Campos obrigatórios: nome, agencia, conta, tipo.' },
				{ status: 400 },
			);
		}

		if (tipo !== 'corrente' && tipo !== 'poupanca') {
			return NextResponse.json(
				{ error: "Tipo deve ser 'corrente' ou 'poupanca'." },
				{ status: 400 },
			);
		}

		const novoBanco = await prisma.banco.create({
			data: {
				nome: String(nome).trim(),
				agencia: String(agencia).trim(),
				conta: String(conta).trim(),
				tipo: String(tipo),
				saldoInicial: saldoInicial ? Number(saldoInicial) : 0,
			},
		});

		return NextResponse.json(novoBanco, { status: 201 });
	} catch (error) {
		console.error('[POST /financeiro/bancos]', error);
		return NextResponse.json(
			{ error: 'Falha ao criar banco.' },
			{ status: 500 },
		);
	}
}

// PUT - Atualizar banco
export async function PUT(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { id, nome, agencia, conta, tipo, saldoInicial, ativo } = body;

		if (!id) {
			return NextResponse.json(
				{ error: 'ID do banco é obrigatório.' },
				{ status: 400 },
			);
		}

		const dadosAtualizacao: any = {};
		if (nome !== undefined) dadosAtualizacao.nome = String(nome).trim();
		if (agencia !== undefined)
			dadosAtualizacao.agencia = String(agencia).trim();
		if (conta !== undefined) dadosAtualizacao.conta = String(conta).trim();
		if (tipo !== undefined) {
			if (tipo !== 'corrente' && tipo !== 'poupanca') {
				return NextResponse.json(
					{ error: "Tipo deve ser 'corrente' ou 'poupanca'." },
					{ status: 400 },
				);
			}
			dadosAtualizacao.tipo = String(tipo);
		}
		if (saldoInicial !== undefined)
			dadosAtualizacao.saldoInicial = Number(saldoInicial);
		if (ativo !== undefined) dadosAtualizacao.ativo = Boolean(ativo);

		const bancoAtualizado = await prisma.banco.update({
			where: { id },
			data: dadosAtualizacao,
		});

		return NextResponse.json(bancoAtualizado, { status: 200 });
	} catch (error) {
		console.error('[PUT /financeiro/bancos]', error);
		return NextResponse.json(
			{ error: 'Falha ao atualizar banco.' },
			{ status: 500 },
		);
	}
}

// DELETE - Deletar banco (soft delete - marcar como inativo)
export async function DELETE(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const { searchParams } = new URL(request.url);
		const id = searchParams.get('id');

		if (!id) {
			return NextResponse.json(
				{ error: 'ID do banco é obrigatório.' },
				{ status: 400 },
			);
		}

		// Soft delete - marcar como inativo
		await prisma.banco.update({
			where: { id },
			data: { ativo: false },
		});

		return NextResponse.json({ ok: true }, { status: 200 });
	} catch (error) {
		console.error('[DELETE /financeiro/bancos]', error);
		return NextResponse.json(
			{ error: 'Falha ao deletar banco.' },
			{ status: 500 },
		);
	}
}
