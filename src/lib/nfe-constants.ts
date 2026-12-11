/**
 * Constantes para formulário de NFe conforme documentação NF-e
 */

export const NATUREZA_OPERACAO = [
	{ value: 'Venda', label: 'Venda' },
	{ value: 'Devolucao', label: 'Devolução' },
	{ value: 'Transferencia', label: 'Transferência' },
	{ value: 'Remessa', label: 'Remessa' },
] as const;

export const TIPO_OPERACAO = [
	{ value: 'Saida', label: 'Saída' },
	{ value: 'Entrada', label: 'Entrada' },
] as const;

export const FINALIDADE = [
	{ value: 'Normal', label: 'Normal' },
	{ value: 'Complementar', label: 'Complementar' },
	{ value: 'Ajuste', label: 'Ajuste' },
	{ value: 'DevolucaoMercadoria', label: 'Devolução de Mercadoria' },
] as const;

export const PRESENCA_CONSUMIDOR = [
	{ value: 'NaoSeAplica', label: 'Não se aplica' },
	{ value: 'OperacaoPresencial', label: 'Operação presencial' },
	{ value: 'OperacaoPelaInternet', label: 'Operação pela internet' },
	{ value: 'OperacaoTeleatendimento', label: 'Operação teleatendimento' },
	{ value: 'OperacaoEntregaDomicilio', label: 'Entrega a domicílio' },
	{
		value: 'OperacaoPresencialForaEstabelecimento',
		label: 'Presencial fora do estabelecimento',
	},
] as const;

export const PAGAMENTO_TIPO = [
	{ value: 'PagamentoAVista', label: 'À vista' },
	{ value: 'PagamentoAPrazo', label: 'A prazo' },
	{ value: 'Outros', label: 'Outros' },
] as const;

export const FORMA_PAGAMENTO_TIPO = [
	{ value: 'Dinheiro', label: 'Dinheiro' },
	{ value: 'CartaoDeCredito', label: 'Cartão de crédito' },
	{ value: 'CartaoDeDebito', label: 'Cartão de débito' },
	{ value: 'Pix', label: 'PIX' },
	{ value: 'Outros', label: 'Outros' },
] as const;

export const MODALIDADE_FRETE = [
	{ value: 'SemFrete', label: 'Sem frete' },
	{ value: 'ContratacaoPorContaDoRemetente', label: 'Por conta do remetente' },
	{
		value: 'ContratacaoPorContaDoDestinatario',
		label: 'Por conta do destinatário',
	},
	{ value: 'ContratacaoPorContaDeTerceiros', label: 'Por conta de terceiros' },
] as const;

export const TIPO_PESSOA_OPTIONS = [
	{ value: 'F', label: 'Pessoa física (CPF)' },
	{ value: 'J', label: 'Pessoa jurídica (CNPJ)' },
] as const;

export const REGIME_TRIBUTARIO_OPTIONS = [
	{ value: 1, label: 'Simples Nacional' },
	{ value: 2, label: 'Simples excesso' },
	{ value: 3, label: 'Regime Normal (Lucro Presumido)' },
	{ value: 4, label: 'Lucro Real' },
] as const;

/**
 * Defaults de PIS/COFINS por regime tributário, usados apenas como valor
 * de exibição (fallback) em ConfiguracaoFiscalForm enquanto o usuário não
 * configura explicitamente. Simples Nacional recolhe PIS/COFINS via DAS
 * (sem destaque na NFe), por isso CST 07 (isenta) / alíquota 0. Lucro
 * Presumido usa regime cumulativo (0,65%/3%); Lucro Real usa o regime
 * não-cumulativo (1,65%/7,6%, com direito a crédito).
 */
export const PIS_COFINS_DEFAULT_BY_REGIME: Record<
	number,
	{ cst: string; aliquotaPis: number; aliquotaCofins: number }
> = {
	1: { cst: '07', aliquotaPis: 0, aliquotaCofins: 0 },
	2: { cst: '07', aliquotaPis: 0, aliquotaCofins: 0 },
	3: { cst: '01', aliquotaPis: 0.65, aliquotaCofins: 3.0 },
	4: { cst: '01', aliquotaPis: 1.65, aliquotaCofins: 7.6 },
};

// ---------------------------------------------------------------------------
// Códigos tributários — usados na ConfiguracaoFiscal e no payload de emissão
// ---------------------------------------------------------------------------

export const ICMS_CSOSN_SIMPLES = [
	{ value: '101', label: '101 - Tributada com permissão de crédito' },
	{ value: '102', label: '102 - Tributada sem permissão de crédito' },
	{ value: '103', label: '103 - Isenção do ICMS para faixa de receita bruta' },
	{
		value: '201',
		label:
			'201 - Tributada com permissão de crédito e com cobrança do ICMS por ST',
	},
	{
		value: '202',
		label:
			'202 - Tributada sem permissão de crédito e com cobrança do ICMS por ST',
	},
	{
		value: '203',
		label:
			'203 - Isenção do ICMS para faixa de receita bruta e com cobrança do ICMS por ST',
	},
	{ value: '300', label: '300 - Imune' },
	{ value: '400', label: '400 - Não tributada' },
	{
		value: '500',
		label: '500 - ICMS cobrado anteriormente por ST ou por antecipação',
	},
	{ value: '900', label: '900 - Outros' },
] as const;

export const ICMS_CST_REGIME_NORMAL = [
	{ value: '00', label: '00 - Tributada integralmente' },
	{ value: '10', label: '10 - Tributada com cobrança do ICMS por ST' },
	{ value: '20', label: '20 - Com redução da base de cálculo' },
	{
		value: '30',
		label: '30 - Isenta/não tributada com cobrança do ICMS por ST',
	},
	{ value: '40', label: '40 - Isenta' },
	{ value: '41', label: '41 - Não tributada' },
	{ value: '50', label: '50 - Suspensão' },
	{ value: '51', label: '51 - Diferimento' },
	{ value: '60', label: '60 - ICMS cobrado anteriormente por ST' },
	{
		value: '70',
		label: '70 - Com redução da base de cálculo e cobrança do ICMS por ST',
	},
	{ value: '90', label: '90 - Outras' },
] as const;

export const ICMS_ORIGEM = [
	{ value: 0, label: '0 - Nacional' },
	{ value: 1, label: '1 - Estrangeira (importação direta)' },
	{ value: 2, label: '2 - Estrangeira (adquirida no mercado interno)' },
	{ value: 3, label: '3 - Nacional com mais de 40% de conteúdo importado' },
	{ value: 4, label: '4 - Nacional (produção conforme processos básicos)' },
	{ value: 5, label: '5 - Nacional com até 40% de conteúdo importado' },
	{
		value: 6,
		label: '6 - Estrangeira (importação direta, sem similar nacional)',
	},
	{
		value: 7,
		label:
			'7 - Estrangeira (adquirida no mercado interno, sem similar nacional)',
	},
	{ value: 8, label: '8 - Nacional com mais de 70% de conteúdo importado' },
] as const;

export const PIS_CST = [
	{ value: '01', label: '01 - Operação tributável (BC = valor da operação)' },
	{
		value: '02',
		label:
			'02 - Operação tributável (BC = valor da operação - alíquota diferenciada)',
	},
	{
		value: '04',
		label: '04 - Operação tributável monofásica (revenda a alíquota zero)',
	},
	{
		value: '05',
		label: '05 - Operação tributável por substituição tributária',
	},
	{ value: '06', label: '06 - Operação tributável a alíquota zero' },
	{ value: '07', label: '07 - Operação isenta da contribuição' },
	{ value: '08', label: '08 - Operação sem incidência da contribuição' },
	{ value: '09', label: '09 - Operação com suspensão da contribuição' },
	{ value: '49', label: '49 - Outras operações de saída' },
	{ value: '50', label: '50 - Operação com direito a crédito (entrada)' },
	{ value: '99', label: '99 - Outras operações' },
] as const;

export const COFINS_CST = [
	{ value: '01', label: '01 - Operação tributável (BC = valor da operação)' },
	{
		value: '02',
		label:
			'02 - Operação tributável (BC = valor da operação - alíquota diferenciada)',
	},
	{
		value: '04',
		label: '04 - Operação tributável monofásica (revenda a alíquota zero)',
	},
	{
		value: '05',
		label: '05 - Operação tributável por substituição tributária',
	},
	{ value: '06', label: '06 - Operação tributável a alíquota zero' },
	{ value: '07', label: '07 - Operação isenta da contribuição' },
	{ value: '08', label: '08 - Operação sem incidência da contribuição' },
	{ value: '09', label: '09 - Operação com suspensão da contribuição' },
	{ value: '49', label: '49 - Outras operações de saída' },
	{ value: '50', label: '50 - Operação com direito a crédito (entrada)' },
	{ value: '99', label: '99 - Outras operações' },
] as const;

export const INDICADOR_CONTRIBUINTE_ICMS = [
	{ value: 'NaoContribuinte', label: 'Não contribuinte' },
	{ value: 'ContribuinteICMS', label: 'Contribuinte ICMS' },
	{ value: 'ContribuinteIsento', label: 'Contribuinte isento' },
] as const;

export const NFE_STATUS_LABELS: Record<
	string,
	{ label: string; color: string }
> = {
	processando: { label: 'Processando', color: 'amber' },
	autorizada: { label: 'Autorizada', color: 'green' },
	cancelada: { label: 'Cancelada', color: 'red' },
	rejeitada: { label: 'Rejeitada', color: 'rose' },
	denegada: { label: 'Denegada', color: 'gray' },
};
