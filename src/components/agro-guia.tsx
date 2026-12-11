'use client';

import {
	ArrowRight,
	Boxes,
	ClipboardList,
	ExternalLink,
	Gauge,
	GraduationCap,
	type LucideIcon,
	PackageCheck,
	PackagePlus,
	Receipt,
	Scissors,
	ShoppingCart,
	Truck,
	Wallet,
} from 'lucide-react';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface FluxoPasso {
	label: string;
	descricao: string;
	icone: LucideIcon;
	moduleId: string;
}

const FLUXO: FluxoPasso[] = [
	{
		label: 'Recebimento',
		descricao: 'Lote chega em caixas',
		icone: PackagePlus,
		moduleId: 'lotes',
	},
	{
		label: 'Beneficiamento',
		descricao: 'Vira kg líquido, registra merma',
		icone: Scissors,
		moduleId: 'lotes',
	},
	{
		label: 'Estoque disponível',
		descricao: 'Pronto para vender',
		icone: PackageCheck,
		moduleId: 'dashboard',
	},
	{
		label: 'Pedido',
		descricao: 'Cliente pede em BJ/CX/kg',
		icone: ShoppingCart,
		moduleId: 'vendas',
	},
	{
		label: 'Despacho',
		descricao: 'Estoque baixa, sai do barracão',
		icone: Truck,
		moduleId: 'vendas',
	},
	{
		label: 'Faturamento',
		descricao: 'Consolida por romaneio, emite NF-e',
		icone: Receipt,
		moduleId: 'faturas',
	},
	{
		label: 'Contas a Receber',
		descricao: 'Baixa parcial ou total',
		icone: Wallet,
		moduleId: 'contas-receber',
	},
];

interface GuiaModulo {
	id: string;
	titulo: string;
	icone: LucideIcon;
	paraQueServe: string;
	passoAPasso: string[];
	dicas: string[];
}

const MODULOS_GUIA: GuiaModulo[] = [
	{
		id: 'dashboard',
		titulo: 'Dashboard',
		icone: Gauge,
		paraQueServe:
			'O Dashboard é a primeira tela que você vê ao entrar no sistema. Ele resume, em tempo real, a saúde do seu barracão: quanto tem em estoque pronto pra vender, quanto ainda precisa ser beneficiado, quanto já foi vendido mas ainda não faturado, e quanto está a receber (incluindo o que já venceu). Use-o todo dia como ponto de partida antes de decidir o que priorizar.',
		passoAPasso: [
			'Abra o Dashboard pelo menu lateral (é a primeira opção logo abaixo do Guia).',
			'Olhe os 6 cards do topo: Kg disponível, Caixas a beneficiar, Vendido s/ nota, Faturado no mês, A receber e Vencidas.',
			'Confira o Funil do estoque para entender o caminho do produto: Recebido → Beneficiado → Disponível → Merma.',
			'Veja a tabela Estoque por produto — produtos marcados "abaixo do mínimo" precisam de um novo lote em breve.',
		],
		dicas: [
			'O Dashboard não tem nenhuma ação de cadastro — é só leitura e navegação.',
			'Os valores somam todos os produtos e clientes, sem filtro de período configurável nesta versão.',
			'Se "Vencidas" estiver alto, vá direto para Contas a Receber e comece a cobrar.',
		],
	},
	{
		id: 'lotes',
		titulo: 'Lotes & Produção',
		icone: Boxes,
		paraQueServe:
			'É onde nasce o produto dentro do sistema: você registra o recebimento de caixas de um fornecedor (o "lote"), e depois registra o beneficiamento — o processo de transformar essas caixas em quilos líquidos prontos para venda, com a merma contabilizada. A aba "Produção do Dia" organiza esse trabalho por funcionário e cruza com o que os pedidos do dia estão exigindo.',
		passoAPasso: [
			'Na aba Lotes, clique em "Novo lote" ao receber mercadoria de um fornecedor. Informe produto, fornecedor, quantidade de caixas e o fator de conversão (kg por caixa).',
			'O card do lote mostra o status: Recebido → Em beneficiamento → Beneficiado → Encerrado.',
			'Clique em "Beneficiar" para registrar uma sessão de processamento: funcionário, caixas processadas e kg líquido pesado. A merma pode ser digitada ou calculada automaticamente.',
			'Quando o lote não vai gerar mais produção (mesmo com sobra), clique em "Encerrar" — a sobra vira perda registrada.',
			'Troque para a aba "Produção do Dia" para ver o quadro funcionário × tipo de produto. Clique numa célula vazia para lançar produção direto — o sistema escolhe automaticamente o lote mais antigo em aberto (FIFO).',
			'Defina a "Meta do dia" em kg para acompanhar o progresso na barra.',
			'A linha "Necessário (pedidos)" no rodapé do quadro mostra quanto os pedidos do dia estão pedindo de cada tipo de produto — compare com a produção lançada.',
		],
		dicas: [
			'O kg bruto estimado do lote é sempre caixas × fator de conversão — ajuste o fator se a caixa do fornecedor for diferente do padrão do produto.',
			'Um mesmo lote pode ter várias sessões de beneficiamento até esgotar as caixas.',
			'Encerrar um lote não pode ser desfeito.',
			'O "tipo" que organiza as colunas do quadro de produção é a categoria do produto (cadastrada em Cadastros → Produtos); sem categoria, usa o próprio nome do produto.',
		],
	},
	{
		id: 'vendas',
		titulo: 'Pedidos',
		icone: ShoppingCart,
		paraQueServe:
			'É a tela do dia a dia comercial: aqui você monta a "folha de pedidos" de cada cliente, organizados em blocos, e controla o despacho — o momento em que o estoque efetivamente sai. Pedidos de clientes CEASA aparecem destacados e sempre por último na folha.',
		passoAPasso: [
			'Escolha a data no topo (o padrão é hoje).',
			'Clique em "Novo pedido", escolha o cliente e adicione itens: produto, unidade (BJ = bandeja, CX = caixa, kg = avulso) e preço.',
			'Em BJ é obrigatório informar o peso da bandeja em gramas — o sistema converte para kg automaticamente. Em CX, a conversão usa o fator de conversão do produto.',
			'O pedido nasce como "A despachar" (rascunho) e ainda não baixa estoque.',
			'Quando o pedido for separado e for sair fisicamente, clique em "Despachar" — aí sim o estoque é baixado.',
			'Se o estoque disponível for insuficiente, o sistema avisa e pede confirmação antes de deixar saldo negativo.',
			'Use "Repetir dia anterior" para clonar os pedidos do último dia com movimento, e ajuste as quantidades depois.',
			'Preencha os "Contadores do dia" (Câmara Fria, Percas, Toco e Miúdas) — ficam salvos por data e aparecem no rodapé da folha impressa.',
			'Confira "Total por produto no dia" para saber quanto o barracão precisa produzir, e clique em "Imprimir" para gerar a folha formatada.',
		],
		dicas: [
			'Sem clientes CEASA cadastrados, um atalho aparece para criá-los automaticamente.',
			'Cancelar um pedido já despachado devolve o estoque automaticamente.',
			'Só pedidos com status "Despachada" podem entrar numa fatura depois.',
		],
	},
	{
		id: 'faturas',
		titulo: 'Faturamento',
		icone: Receipt,
		paraQueServe:
			'Consolida vendas já despachadas em uma fatura por cliente (o romaneio), permite ajustar quantidades e preços finais, e emite a NF-e. É importante entender: emitir a fatura NÃO baixa estoque — isso já aconteceu no despacho do pedido.',
		passoAPasso: [
			'Clique em "Nova fatura", escolha o cliente e, se quiser, um período de datas.',
			'O sistema traz automaticamente as vendas despachadas e ainda não faturadas desse cliente no período escolhido.',
			'Enquanto a fatura está em "Rascunho", ajuste quantidade e preço unitário de cada item e clique em "Salvar romaneio".',
			'Use "Reconciliar" para comparar o romaneio com o que foi realmente despachado — qualquer diferença retorna automaticamente ao estoque disponível.',
			'Clique em "Emitir" para gerar a NF-e. Isso cria automaticamente a Conta a Receber correspondente, com vencimento calculado pelo prazo de pagamento do cliente.',
			'Depois de emitida, a fatura fica imutável — só pode ser cancelada, não editada.',
		],
		dicas: [
			'Se um cliente tem "fatura por romaneio" marcado no cadastro, isso indica que ele fecha conta por romaneio consolidado, não por pedido avulso.',
			'Reconciliar antes de emitir evita divergência entre o que saiu de fato e o que está sendo cobrado.',
			'Cancelar uma fatura emitida não desfaz automaticamente a conta a receber gerada — confira o impacto financeiro antes de cancelar.',
		],
	},
	{
		id: 'contas-receber',
		titulo: 'Contas a Receber',
		icone: Wallet,
		paraQueServe:
			'Mostra tudo que a empresa tem a receber dos clientes. Toda conta aqui nasce automaticamente quando uma fatura é emitida — não existe lançamento manual. Use esta tela para acompanhar vencimentos e registrar pagamentos recebidos.',
		passoAPasso: [
			'Confira os cards do topo: total a receber e, dentro dele, quanto já está vencido.',
			'Na tabela, veja cliente, número da NF-e, valor total, valor já pago, vencimento e status (Aberta, Parcial, Paga, Vencida).',
			'Quando o cliente pagar, clique em "Baixar" na linha correspondente.',
			'O valor já vem pré-preenchido com o saldo restante — ajuste se for um pagamento parcial.',
			'Confirme para registrar. O status muda automaticamente conforme o valor pago.',
		],
		dicas: [
			'"Vencida" é calculado automaticamente pela data atual comparada ao vencimento, independente de já ter pagamento parcial.',
			'O prazo de pagamento que define o vencimento é configurado no cadastro do cliente.',
			'Pagamentos parciais múltiplos são permitidos — a conta só fecha como "Paga" quando o total pago atinge o valor total.',
		],
	},
	{
		id: 'cadastros',
		titulo: 'Cadastros',
		icone: ClipboardList,
		paraQueServe:
			'É a base de dados de todo o sistema: produtos, clientes e fornecedores. As configurações feitas aqui afetam diretamente o comportamento de Lotes, Pedidos e Faturamento.',
		passoAPasso: [
			'Navegue entre as abas Produtos, Clientes e Fornecedores.',
			'Em Produtos, clique em "Novo produto": defina nome, categoria (agrupa o produto no quadro de Produção do Dia), fator de conversão (kg por caixa) e estoque mínimo (dispara o alerta no Dashboard).',
			'Em Clientes, clique em "Novo cliente": defina nome, CNPJ, prazo de pagamento em dias (define o vencimento da conta a receber), ciclo de faturamento e se fatura por romaneio.',
			'Em Fornecedores, clique em "Novo fornecedor": nome e documento, usados para vincular a origem de cada lote recebido.',
		],
		dicas: [
			'Produtos sem categoria usam o próprio nome como agrupador na Produção do Dia.',
			'Clientes com nome iniciando em "CEASA" recebem tratamento especial (destaque em âmbar e ordenação por último) na tela de Pedidos.',
			'Ajuste o fator de conversão sempre que o padrão de caixa do fornecedor mudar, para manter as estimativas de kg corretas.',
		],
	},
];

export function AgroGuia() {
	const { setActiveComponent, requestTutorial } = useNavigation();

	return (
		<div className="flex flex-1 flex-col gap-5">
			<div>
				<h2 className="text-xl font-bold tracking-tight">Guia do Sistema</h2>
				<p className="text-xs text-muted-foreground">
					Aprenda a operar cada etapa do fluxo, do recebimento da mercadoria até
					o recebimento do pagamento.
				</p>
			</div>

			<Card>
				<CardHeader className="pb-2">
					<CardTitle className="text-sm">
						Como o fluxo do negócio funciona
					</CardTitle>
					<CardDescription className="text-xs">
						Do recebimento da mercadoria até o dinheiro na conta — veja como
						cada módulo se conecta.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-wrap items-center gap-1.5">
					{FLUXO.map((passo, idx) => (
						<div
							key={`${passo.moduleId}-${idx}`}
							className="flex items-center gap-1.5"
						>
							<button
								type="button"
								onClick={() => setActiveComponent(passo.moduleId)}
								className="flex flex-col items-center gap-1 rounded-xl border bg-background px-3 py-2.5 text-center transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20"
							>
								<passo.icone className="h-5 w-5 text-emerald-600" />
								<span className="text-xs font-semibold">{passo.label}</span>
								<span className="max-w-[110px] text-[10px] leading-tight text-muted-foreground">
									{passo.descricao}
								</span>
							</button>
							{idx < FLUXO.length - 1 && (
								<ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
							)}
						</div>
					))}
				</CardContent>
			</Card>

			<Tabs
				defaultValue={MODULOS_GUIA[0].id}
				className="flex flex-1 flex-col gap-4"
			>
				<TabsList className="h-auto flex-wrap">
					{MODULOS_GUIA.map((m) => (
						<TabsTrigger key={m.id} value={m.id} className="gap-1.5">
							<m.icone className="h-4 w-4" /> {m.titulo}
						</TabsTrigger>
					))}
				</TabsList>

				{MODULOS_GUIA.map((m) => (
					<TabsContent
						key={m.id}
						value={m.id}
						className="mt-0 flex flex-1 flex-col gap-4"
					>
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
									<m.icone className="h-5 w-5" />
								</div>
								<h3 className="text-lg font-bold">{m.titulo}</h3>
							</div>
							<div className="flex gap-2">
								<Button
									variant="outline"
									className="gap-2"
									onClick={() => setActiveComponent(m.id)}
								>
									Ir para a tela <ExternalLink className="h-3.5 w-3.5" />
								</Button>
								<Button
									className="gap-2 bg-emerald-600 hover:bg-emerald-700"
									onClick={() => requestTutorial(m.id)}
								>
									<GraduationCap className="h-4 w-4" /> Iniciar tour guiado
									nesta tela
								</Button>
							</div>
						</div>

						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm">Para que serve</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-sm leading-relaxed text-muted-foreground">
									{m.paraQueServe}
								</p>
							</CardContent>
						</Card>

						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="flex items-center gap-2 text-sm">
									<ClipboardList className="h-4 w-4 text-muted-foreground" />{' '}
									Passo a passo
								</CardTitle>
							</CardHeader>
							<CardContent>
								<ol className="space-y-2">
									{m.passoAPasso.map((passo, i) => (
										// biome-ignore lint/suspicious/noArrayIndexKey: lista estática (constante MODULOS_GUIA), nunca reordena/insere em runtime
										<li key={i} className="flex gap-2.5 text-sm">
											<Badge
												variant="secondary"
												className="h-5 w-5 shrink-0 items-center justify-center rounded-full p-0 text-[11px]"
											>
												{i + 1}
											</Badge>
											<span className="text-muted-foreground">{passo}</span>
										</li>
									))}
								</ol>
							</CardContent>
						</Card>

						<Card>
							<CardHeader className="pb-2">
								<CardTitle className="text-sm">
									Dicas e regras importantes
								</CardTitle>
							</CardHeader>
							<CardContent>
								<ul className="space-y-1.5">
									{m.dicas.map((dica, i) => (
										<li
											// biome-ignore lint/suspicious/noArrayIndexKey: lista estática (constante MODULOS_GUIA), nunca reordena/insere em runtime
											key={i}
											className="flex gap-2 text-sm text-muted-foreground"
										>
											<span className="text-emerald-600">•</span> {dica}
										</li>
									))}
								</ul>
							</CardContent>
						</Card>
					</TabsContent>
				))}
			</Tabs>
		</div>
	);
}
