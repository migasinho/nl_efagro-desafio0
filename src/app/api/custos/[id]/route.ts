import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function DELETE(
	_request: Request,
	context: RouteContext,
): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id;

	try {
		const deletedCusto = await prisma.custos.delete({
			where: { id: id }, // id é string (UUID)
		});

		return NextResponse.json(
			{ message: 'Custo deletado com sucesso!', deletedCusto },
			{ status: 200 },
		);
	} catch (_error) {
		return NextResponse.json(
			{ error: 'Erro ao deletar custo.' },
			{ status: 500 },
		);
	}
}

export async function PUT(
	request: Request,
	context: RouteContext,
): Promise<NextResponse> {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id; // ID do custo a ser atualizado

	try {
		const body = await request.json();

		// Desestruture todos os campos que você espera atualizar
		// Use Partial<Custo> ou um tipo mais específico se tiver um schema preciso
		const {
			descricao,
			valor,
			categoria,
			subcategoria,
			dataVencimento,
			dataPagamento,
			status, // <-- Adicione 'status' aqui
			fornecedor,
			observacoes,
			recorrente,
			centroCusto,
		} = body;

		// Crie um objeto com os dados para atualização, incluindo apenas os campos presentes no body
		const updateData: { [key: string]: any } = {};

		if (descricao !== undefined) updateData.descricao = descricao;
		if (valor !== undefined) updateData.valor = Number(valor); // Garanta que é número
		if (categoria !== undefined) updateData.categoria = categoria;
		if (subcategoria !== undefined) updateData.subcategoria = subcategoria;
		if (dataVencimento !== undefined)
			updateData.dataVencimento = new Date(dataVencimento);
		if (dataPagamento !== undefined && dataPagamento !== '')
			updateData.dataPagamento = new Date(dataPagamento); // Cuidado com string vazia
		if (status !== undefined) updateData.status = status; // <-- Adicione 'status' aqui
		if (fornecedor !== undefined) updateData.fornecedor = fornecedor;
		if (observacoes !== undefined) updateData.observacoes = observacoes;
		if (recorrente !== undefined) updateData.recorrente = recorrente;
		if (centroCusto !== undefined) updateData.centroCusto = centroCusto;

		const updatedCusto = await prisma.custos.update({
			where: { id },
			data: updateData, // Passe o objeto com os dados a serem atualizados
		});

		return NextResponse.json(
			{ message: 'Custo atualizado com sucesso!', updatedCusto },
			{ status: 200 },
		);
	} catch (error: any) {
		console.error('Erro ao atualizar custo:', error);
		return NextResponse.json(
			{ error: 'Erro ao atualizar custo.', details: error.message },
			{ status: 500 },
		);
	}
}
