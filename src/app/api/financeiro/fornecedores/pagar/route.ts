import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

export async function GET() {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const pagamentos = await prisma.pagamentoFornecedor.findMany({
			include: {
				banco: true,
			},
			orderBy: [{ dataPagamento: 'desc' }, { createdAt: 'desc' }],
		});
		return NextResponse.json(pagamentos, { status: 200 });
	} catch (error) {
		console.error('[GET /financeiro/fornecedores/pagar]', error);
		return NextResponse.json(
			{ error: 'Falha ao listar pagamentos.' },
			{ status: 500 },
		);
	}
}

export async function POST(request: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const {
			fornecedor,
			descricao,
			valor,
			dataPagamento,
			metodo,
			comprovante,
			bancoId,
		} = body;

		if (!fornecedor || !valor || !dataPagamento || !metodo) {
			return NextResponse.json(
				{ error: 'Campos obrigatórios ausentes.' },
				{ status: 400 },
			);
		}

		// Validar banco se fornecido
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

		const created = await prisma.pagamentoFornecedor.create({
			data: {
				fornecedor,
				descricao: descricao || null,
				valor,
				dataPagamento: new Date(dataPagamento),
				metodo,
				bancoId: bancoId || null,
				comprovante: comprovante || null,
			},
			include: {
				banco: true,
			},
		});
		return NextResponse.json(created, { status: 201 });
	} catch (error) {
		console.error('[POST /financeiro/fornecedores/pagar]', error);
		return NextResponse.json(
			{ error: 'Falha ao registrar pagamento.' },
			{ status: 500 },
		);
	}
}
