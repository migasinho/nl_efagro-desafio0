import bcrypt from 'bcryptjs';
import { type NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api-auth';
import { DEFAULT_PERMISSIONS_BY_CARGO } from '@/lib/default-permissions';
import prisma from '@/lib/prisma';

function normalizeEmail(email: string): string {
	return email
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim();
}

export async function POST(request: NextRequest) {
	const auth = await requireAdmin();
	if (auth instanceof NextResponse) return auth;

	try {
		const body = await request.json();
		const { nome, email: emailRaw, cargo, senha, ativo } = body;

		const email = normalizeEmail(emailRaw ?? '');

		// Validações
		if (!nome || !email || !cargo || !senha) {
			return NextResponse.json(
				{ error: 'Todos os campos são obrigatórios' },
				{ status: 400 },
			);
		}

		if (senha.length < 6) {
			return NextResponse.json(
				{ error: 'A senha deve ter no mínimo 6 caracteres' },
				{ status: 400 },
			);
		}

		// Verificar se o email já existe
		const usuarioExistente = await prisma.user_System.findFirst({
			where: { email },
		});

		if (usuarioExistente) {
			return NextResponse.json(
				{ error: 'Este e-mail já está cadastrado' },
				{ status: 400 },
			);
		}

		const hashedPassword = await bcrypt.hash(senha, 10);

		// Função para obter permissões baseadas no cargo
		const getPermissoesPorCargo = (cargo: string) => {
			const cargoLower = cargo.toLowerCase();

			// CONTADOR - área própria, só NFes emitidas
			if (cargoLower === 'contador') {
				return DEFAULT_PERMISSIONS_BY_CARGO.contador;
			}

			// ADMINISTRADOR - Acesso total
			if (cargoLower === 'administrador') {
				return {
					rh: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gestão de funcionários',
					},
					custos: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gerenciar custos e despesas',
					},
					perdas: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gerenciar perdas de produtos',
					},
					vendas: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Criar e gerenciar pedidos',
					},
					estoque: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gerenciar produtos e inventário',
					},
					omni: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Sistema de mensagens internas',
					},
					aiprevias: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gestão de IA',
					},
					iaCompleta: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'IA Completa - Chat, geração e análise',
					},
					dashboard: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Visualizar painel principal e métricas',
					},
					financeiro: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Controle financeiro e transações',
					},
					relatorios: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Gerar e visualizar relatórios',
					},
					configuracoes: {
						canEdit: true,
						canView: true,
						canAdmin: true,
						canPrice: true,
						description: 'Configurações do sistema',
					},
				};
			}

			// GERENTE - Acesso intermediário
			if (cargoLower === 'gerente') {
				return {
					rh: {
						canEdit: false,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Gestão de funcionários',
					},
					custos: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Gerenciar custos e despesas',
					},
					perdas: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Gerenciar perdas de produtos',
					},
					vendas: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Criar e gerenciar pedidos',
					},
					estoque: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Gerenciar produtos e inventário',
					},
					omni: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: true,
						description: 'Sistema de mensagens internas',
					},
					aiprevias: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: false,
						description: 'Gestão de IA',
					},
					iaCompleta: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: false,
						description: 'IA Completa - Chat, geração e análise',
					},
					dashboard: {
						canEdit: true,
						canView: true,
						canAdmin: false,
						canPrice: false,
						description: 'Visualizar painel principal e métricas',
					},
					financeiro: {
						canEdit: false,
						canView: false,
						canAdmin: false,
						canPrice: false,
						description: 'Controle financeiro e transações',
					},
					relatorios: {
						canEdit: false,
						canView: false,
						canAdmin: false,
						canPrice: false,
						description: 'Gerar e visualizar relatórios',
					},
					configuracoes: {
						canEdit: false,
						canView: false,
						canAdmin: false,
						canPrice: false,
						description: 'Configurações do sistema',
					},
				};
			}

			// FUNCIONÁRIO - Acesso básico
			return {
				rh: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Gestão de funcionários',
				},
				custos: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Gerenciar custos e despesas',
				},
				perdas: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Gerenciar perdas de produtos',
				},
				vendas: {
					canEdit: true,
					canView: true,
					canAdmin: false,
					canPrice: false,
					description: 'Criar e gerenciar pedidos',
				},
				estoque: {
					canEdit: true,
					canView: true,
					canAdmin: false,
					canPrice: false,
					description: 'Gerenciar produtos e inventário',
				},
				omni: {
					canEdit: false,
					canView: true,
					canAdmin: false,
					canPrice: false,
					description: 'Sistema de mensagens internas',
				},
				aiprevias: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Gestão de IA',
				},
				dashboard: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Visualizar painel principal e métricas',
				},
				financeiro: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Controle financeiro e transações',
				},
				relatorios: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Gerar e visualizar relatórios',
				},
				configuracoes: {
					canEdit: false,
					canView: false,
					canAdmin: false,
					canPrice: false,
					description: 'Configurações do sistema',
				},
			};
		};

		const permissoesPadrao = getPermissoesPorCargo(cargo);

		// A empresa é a do administrador logado (multi-tenant); o findFirst só
		// vale como fallback de instalação single-tenant.
		const companyId =
			auth.companyId ??
			(await prisma.company.findFirst({ select: { id: true } }))?.id;

		const newUser = await prisma.user_System.create({
			data: {
				nome,
				email,
				cargo,
				senha: hashedPassword,
				ativo: ativo !== undefined ? ativo : true,
				data_criacao: new Date(),
				data_edicao: new Date(),
				permissoes: permissoesPadrao as any,
				...(companyId ? { companyId } : {}),
			},
		});

		return NextResponse.json(
			{
				message: 'Usuário criado com sucesso',
				user: {
					id: newUser.id,
					nome: newUser.nome,
					email: newUser.email,
					cargo: newUser.cargo,
					ativo: newUser.ativo,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error('Erro ao criar usuário:', error);
		return NextResponse.json(
			{
				error: 'Erro ao criar usuário',
				details: error instanceof Error ? error.message : 'Erro desconhecido',
			},
			{ status: 500 },
		);
	}
}
