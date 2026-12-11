import type {
	ArquivoEstoqueLoja,
	ContaBancaria,
	Custo,
	EstoqueLoja,
	Loja,
	ModeloPermissoes,
	MovimentacaoEstoqueLoja,
	PagamentoAgendado,
	PagamentoFornecedor,
	Pedido,
	Perda,
	Produto,
	TransacaoFinanceira,
	UserSystem,
} from '@/components/estoque-context';
import prisma from '@/lib/prisma';

interface InitialData {
	produtos: Produto[];
	pedidos: Pedido[];
	perdas: Perda[];
	custos: Custo[];
	usuarios: UserSystem[];
	permissoes: ModeloPermissoes | null;
	transacoes: TransacaoFinanceira[];
	contasBancarias: ContaBancaria[];
	pagamentosAgendados: PagamentoAgendado[];
	pagamentosFornecedores: PagamentoFornecedor[];
	// Dados de controle de estoque por loja (legado — vazios no sistema agro)
	lojas: Loja[];
	estoquesLoja: EstoqueLoja[];
	arquivosEstoqueLoja: ArquivoEstoqueLoja[];
	movimentacoesEstoqueLoja: MovimentacaoEstoqueLoja[];
	// Carrinhos abandonados (legado — vazios no sistema agro)
	carrinhosAbandonados: Array<{
		id: string;
		item: unknown;
		cliente_infos: unknown;
		total: number;
		total_custo: number | null;
		metricas: unknown;
		status: string;
		data_criacao: string;
		data_abandonado: string | null;
	}>;
	// Conversas recentes de IA (opcional)
	iaChats?: Array<{
		id: string;
		title: string;
		createdAt: string;
		updatedAt: string;
		isArchived: boolean;
		metadata: unknown;
		_count: {
			messages: number;
		};
	}>;
	// Company do usuário (plano e acesso)
	company: {
		id: string;
		name: string;
		status: string;
		plan: string;
		payment_status: string | null;
		start_plan: string | null;
		end_plan: string | null;
		method_payment: string | null;
		profissao_laser: boolean;
		only_profissao: boolean;
		segmento: string | null;
		onboarding_data: Record<string, unknown> | null;
	} | null;
	passwordActionAtiva: boolean;
}

/**
 * Carrega os dados iniciais do dashboard no servidor.
 *
 * No sistema agro o núcleo de estoque/vendas é servido por endpoints próprios
 * (lotes, vendas, estoque/atual, dashboard). Aqui carregamos apenas o que o
 * shell e os módulos mantidos consomem: financeiro, usuários/permissões,
 * conversas de IA e a Company. Entidades do sistema antigo (produtos/pedidos/
 * lojas) retornam vazias.
 */
export async function getInitialData(userId: string): Promise<InitialData> {
	try {
		const [
			custosRaw,
			usuariosRaw,
			permissoesRaw,
			transacoesRaw,
			bancosRaw,
			pagamentosAgendadosRaw,
			pagamentosFornecedoresRaw,
			iaChatsRaw,
			userWithCompanyRaw,
		] = await Promise.all([
			prisma.custos.findMany({ orderBy: { dataVencimento: 'desc' } }),

			prisma.user_System.findMany({
				select: {
					id: true,
					nome: true,
					email: true,
					cargo: true,
					ativo: true,
					data_criacao: true,
					data_edicao: true,
					permissoes: true,
				},
				orderBy: { nome: 'asc' },
			}),

			prisma.user_System.findUnique({
				where: { id: userId },
				select: { permissoes: true },
			}),

			prisma.transacoes.findMany({
				include: { banco: true },
				orderBy: { criado: 'desc' },
			}),

			prisma.banco.findMany({
				where: { ativo: true },
				orderBy: { createdAt: 'desc' },
			}),

			prisma.pagamentoAgendado.findMany({
				include: { banco: true },
				orderBy: { dataVencimento: 'asc' },
			}),

			prisma.pagamentoFornecedor.findMany({
				include: { banco: true },
				orderBy: { dataPagamento: 'desc' },
			}),

			prisma.iAChat
				.findMany({
					where: { userId, isArchived: false },
					orderBy: { updatedAt: 'desc' },
					take: 10,
					select: {
						id: true,
						title: true,
						createdAt: true,
						updatedAt: true,
						isArchived: true,
						metadata: true,
						_count: { select: { messages: true } },
					},
				})
				.catch(() => []),

			prisma.user_System
				.findUnique({
					where: { id: userId },
					select: {
						company: {
							select: {
								id: true,
								name: true,
								status: true,
								plan: true,
								payment_status: true,
								start_plan: true,
								end_plan: true,
								method_payment: true,
								password_action_ativa: true,
								profissao_laser: true,
								only_profissao: true,
								segmento: true,
								onboarding_data: true,
							},
						},
					},
				})
				.catch(() => null),
		]);

		const custos: Custo[] = custosRaw.map((custo) => ({
			id: custo.id,
			categoria: custo.categoria as Custo['categoria'],
			subcategoria: custo.subcategoria,
			descricao: custo.descricao,
			valor: Number(custo.valor),
			dataVencimento: custo.dataVencimento.toISOString(),
			dataPagamento: custo.dataPagamento?.toISOString(),
			status: custo.status as Custo['status'],
			fornecedor: custo.fornecedor || undefined,
			observacoes: custo.observacoes || undefined,
			recorrente: custo.recorrente || undefined,
			centroCusto: custo.centroCusto || undefined,
		}));

		const usuarios: UserSystem[] = usuariosRaw.map((usuario) => ({
			id: usuario.id,
			nome: usuario.nome,
			email: usuario.email,
			cargo: usuario.cargo,
			ativo: usuario.ativo,
			data_criacao: usuario.data_criacao
				? usuario.data_criacao.toISOString()
				: new Date().toISOString(),
			data_edicao: usuario.data_edicao
				? usuario.data_edicao.toISOString()
				: new Date().toISOString(),
			permissoes: usuario.permissoes as unknown as ModeloPermissoes,
		}));

		const transacoes: TransacaoFinanceira[] = transacoesRaw.map((t) => ({
			id: t.id,
			tipo: t.tipo,
			categoria: t.categoria,
			descricao: t.descricao,
			valor: Number(t.valor),
			criado: t.criado.toISOString(),
			status: t.status,
			metodo: t.metodo,
			bancoId: t.bancoId,
			banco: t.banco
				? {
						id: t.banco.id,
						nome: t.banco.nome,
						agencia: t.banco.agencia,
						conta: t.banco.conta,
						tipo: t.banco.tipo,
					}
				: null,
		}));

		// Calcula o saldo de cada banco agregando em memória, reaproveitando as
		// transações/pagamentos já buscados acima. Evita o N+1 de uma consulta
		// por banco (antes eram 3 queries por banco). Mesma lógica da API de
		// financeiro.
		const saldoPorBanco = new Map<string, number>();
		for (const banco of bancosRaw) {
			saldoPorBanco.set(banco.id, Number(banco.saldoInicial));
		}
		for (const t of transacoesRaw) {
			if (!t.bancoId) continue;
			const atual = saldoPorBanco.get(t.bancoId) ?? 0;
			if (t.tipo === 1) saldoPorBanco.set(t.bancoId, atual + Number(t.valor));
			else if (t.tipo === 2)
				saldoPorBanco.set(t.bancoId, atual - Number(t.valor));
		}
		for (const p of pagamentosFornecedoresRaw) {
			if (!p.bancoId) continue;
			const atual = saldoPorBanco.get(p.bancoId) ?? 0;
			saldoPorBanco.set(p.bancoId, atual - Number(p.valor));
		}
		for (const p of pagamentosAgendadosRaw) {
			if (p.status !== 'pago' || !p.bancoId) continue;
			const atual = saldoPorBanco.get(p.bancoId) ?? 0;
			saldoPorBanco.set(p.bancoId, atual - Number(p.valor));
		}

		const contasBancarias: ContaBancaria[] = bancosRaw.map((banco) => ({
			id: banco.id,
			nome: banco.nome,
			agencia: banco.agencia,
			conta: banco.conta,
			saldo: saldoPorBanco.get(banco.id) ?? Number(banco.saldoInicial),
			saldoInicial: Number(banco.saldoInicial),
			tipo: banco.tipo as 'corrente' | 'poupanca',
			ativo: banco.ativo,
		}));

		const pagamentosAgendados: PagamentoAgendado[] = pagamentosAgendadosRaw.map(
			(p) => ({
				id: p.id,
				descricao: p.descricao,
				favorecido: p.favorecido,
				valor: Number(p.valor),
				dataVencimento: p.dataVencimento.toISOString(),
				metodo: p.metodo || 'Não informado',
				bancoId: p.bancoId,
				status: p.status as 'agendado' | 'pago' | 'cancelado',
				banco: p.banco
					? {
							id: p.banco.id,
							nome: p.banco.nome,
							agencia: p.banco.agencia,
							conta: p.banco.conta,
							tipo: p.banco.tipo,
						}
					: null,
			}),
		);

		const pagamentosFornecedores: PagamentoFornecedor[] =
			pagamentosFornecedoresRaw.map((p) => ({
				id: p.id,
				fornecedor: p.fornecedor,
				descricao: p.descricao,
				valor: Number(p.valor),
				dataPagamento: p.dataPagamento.toISOString(),
				metodo: p.metodo,
				bancoId: p.bancoId,
				comprovante: p.comprovante || null,
				banco: p.banco
					? {
							id: p.banco.id,
							nome: p.banco.nome,
							agencia: p.banco.agencia,
							conta: p.banco.conta,
							tipo: p.banco.tipo,
						}
					: null,
			}));

		const iaChats = (iaChatsRaw || []).map((chat) => ({
			id: chat.id,
			title: chat.title,
			createdAt: chat.createdAt.toISOString(),
			updatedAt: chat.updatedAt.toISOString(),
			isArchived: chat.isArchived,
			metadata: chat.metadata || {},
			_count: { messages: chat._count?.messages || 0 },
		}));

		const company = userWithCompanyRaw?.company
			? {
					id: userWithCompanyRaw.company.id,
					name: userWithCompanyRaw.company.name,
					status: userWithCompanyRaw.company.status,
					plan: userWithCompanyRaw.company.plan,
					payment_status: userWithCompanyRaw.company.payment_status,
					start_plan:
						userWithCompanyRaw.company.start_plan?.toISOString() ?? null,
					end_plan: userWithCompanyRaw.company.end_plan?.toISOString() ?? null,
					method_payment: userWithCompanyRaw.company.method_payment,
					profissao_laser: userWithCompanyRaw.company.profissao_laser ?? false,
					only_profissao: userWithCompanyRaw.company.only_profissao ?? false,
					segmento: userWithCompanyRaw.company.segmento ?? null,
					onboarding_data:
						(userWithCompanyRaw.company.onboarding_data as Record<
							string,
							unknown
						> | null) ?? null,
				}
			: null;

		let passwordActionAtiva =
			userWithCompanyRaw?.company?.password_action_ativa ?? false;
		if (userWithCompanyRaw?.company == null) {
			const firstCompany = await prisma.company.findFirst({
				select: { password_action_ativa: true },
			});
			passwordActionAtiva = firstCompany?.password_action_ativa ?? false;
		}

		return {
			produtos: [],
			pedidos: [],
			carrinhosAbandonados: [],
			perdas: [],
			custos,
			usuarios,
			permissoes:
				(permissoesRaw?.permissoes as unknown as ModeloPermissoes) || null,
			transacoes,
			contasBancarias,
			pagamentosAgendados,
			pagamentosFornecedores,
			lojas: [],
			estoquesLoja: [],
			arquivosEstoqueLoja: [],
			movimentacoesEstoqueLoja: [],
			iaChats,
			company,
			passwordActionAtiva,
		};
	} catch (error) {
		console.error('Erro ao buscar dados iniciais no servidor:', error);
		return {
			produtos: [],
			pedidos: [],
			carrinhosAbandonados: [],
			perdas: [],
			custos: [],
			usuarios: [],
			permissoes: null,
			transacoes: [],
			contasBancarias: [],
			pagamentosAgendados: [],
			pagamentosFornecedores: [],
			lojas: [],
			estoquesLoja: [],
			arquivosEstoqueLoja: [],
			movimentacoesEstoqueLoja: [],
			iaChats: [],
			company: null,
			passwordActionAtiva: false,
		};
	}
}
