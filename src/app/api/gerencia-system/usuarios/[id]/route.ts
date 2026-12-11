import { type NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import prisma from '@/lib/prisma';

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id;

	try {
		const usuario = await prisma.user_System.findUnique({
			where: { id },
		});

		if (!usuario) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		return NextResponse.json(usuario);
	} catch (error) {
		console.error('Erro ao buscar usuário:', error);
		return NextResponse.json(
			{ error: 'Erro ao buscar usuário' },
			{ status: 500 },
		);
	}
}

export async function PUT(request: NextRequest, context: RouteContext) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id;

	try {
		const body = await request.json();

		const usuarioExistente = await prisma.user_System.findUnique({
			where: { id },
		});

		if (!usuarioExistente) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		// SEGURANÇA: mesmo sendo admin, não pode alterar o próprio cargo/permissoes/ativo
		// via API (evita auto-perpetuação e lockout). Admin troca outro admin via outra via.
		const alterandoOMesmoUsuario = auth.userId === id;
		const camposSensiveisNoBody =
			body.cargo !== undefined ||
			body.permissoes !== undefined ||
			body.ativo !== undefined;
		if (alterandoOMesmoUsuario && camposSensiveisNoBody) {
			return NextResponse.json(
				{
					error:
						'Não é permitido alterar o próprio cargo, permissões ou status de ativação via API.',
				},
				{ status: 403 },
			);
		}

		// Whitelist explícita
		const dadosAtualizacao: any = {
			data_edicao: new Date().toISOString(),
		};
		if (body.nome !== undefined) dadosAtualizacao.nome = body.nome;
		if (body.email !== undefined) dadosAtualizacao.email = body.email;
		if (body.cargo !== undefined) dadosAtualizacao.cargo = body.cargo;
		if (body.ativo !== undefined) dadosAtualizacao.ativo = body.ativo;
		if (body.permissoes !== undefined)
			dadosAtualizacao.permissoes = body.permissoes;

		const usuarioAtualizado = await prisma.user_System.update({
			where: { id },
			data: dadosAtualizacao,
		});

		return NextResponse.json({
			message: 'Usuário atualizado com sucesso',
			usuario: usuarioAtualizado,
		});
	} catch (error) {
		console.error('Erro ao atualizar usuário:', error);
		return NextResponse.json(
			{
				error: 'Erro ao atualizar usuário',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	const routeParams = await context.params;
	const id = routeParams.id;

	if (auth.userId === id) {
		return NextResponse.json(
			{ error: 'Não é permitido excluir o próprio usuário.' },
			{ status: 403 },
		);
	}

	try {
		const usuarioExistente = await prisma.user_System.findUnique({
			where: { id },
		});

		if (!usuarioExistente) {
			return NextResponse.json(
				{ error: 'Usuário não encontrado' },
				{ status: 404 },
			);
		}

		await prisma.user_System.delete({
			where: { id },
		});

		return NextResponse.json({
			message: 'Usuário removido com sucesso',
		});
	} catch (error) {
		console.error('Erro ao remover usuário:', error);
		return NextResponse.json(
			{
				error: 'Erro ao remover usuário',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
