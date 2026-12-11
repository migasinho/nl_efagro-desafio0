export interface TemplateVariation {
	color: string;
	quantity: number;
	custo_materia: number;
}

export interface TemplateProduct {
	name: string;
	category: string;
	basePrice: number;
	provider: string;
	variations: TemplateVariation[];
}

export interface CatalogTemplate {
	segmento: string;
	label: string;
	produtos: TemplateProduct[];
}

const TEMPLATES: Record<string, CatalogTemplate> = {
	chaveiros_laser: {
		segmento: 'chaveiros_laser',
		label: 'Catálogo de Chaveiros e Brindes',
		produtos: [
			{
				name: 'Chaveiro MDF Redondo 5cm',
				category: 'Chaveiros',
				basePrice: 9.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Natural', quantity: 50, custo_materia: 1.2 },
					{ color: 'Preto', quantity: 30, custo_materia: 1.5 },
				],
			},
			{
				name: 'Chaveiro Acrílico Transparente 4cm',
				category: 'Chaveiros',
				basePrice: 12.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 40, custo_materia: 2.0 },
					{ color: 'Azul', quantity: 20, custo_materia: 2.2 },
				],
			},
			{
				name: 'Tag MDF Personalizada',
				category: 'Tags',
				basePrice: 6.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 100, custo_materia: 0.8 }],
			},
			{
				name: 'Medalha MDF 6cm',
				category: 'Homenagens',
				basePrice: 15.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 25, custo_materia: 2.5 }],
			},
			{
				name: 'Pingente Acrílico Personalizado',
				category: 'Chaveiros',
				basePrice: 11.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Espelhado Dourado', quantity: 20, custo_materia: 3.0 },
					{ color: 'Espelhado Prata', quantity: 20, custo_materia: 3.0 },
				],
			},
			{
				name: 'Chaveiro Couro Sintético',
				category: 'Chaveiros',
				basePrice: 14.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Marrom', quantity: 25, custo_materia: 3.5 },
					{ color: 'Preto', quantity: 25, custo_materia: 3.5 },
				],
			},
			{
				name: 'Chaveiro Formato Coração MDF',
				category: 'Chaveiros',
				basePrice: 8.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 60, custo_materia: 1.0 }],
			},
			{
				name: 'Chaveiro Personalizado Metal',
				category: 'Chaveiros',
				basePrice: 18.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Prata', quantity: 30, custo_materia: 5.5 },
					{ color: 'Dourado', quantity: 30, custo_materia: 5.5 },
				],
			},
			{
				name: 'Chaveiro Emborrachado Personalizado',
				category: 'Chaveiros',
				basePrice: 10.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Sortido', quantity: 80, custo_materia: 2.0 }],
			},
			{
				name: 'Porta-Chaves de Parede MDF',
				category: 'Organizadores',
				basePrice: 39.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 10.0 }],
			},
			{
				name: 'Porta-Alianças Personalizado',
				category: 'Presentes',
				basePrice: 34.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 10, custo_materia: 9.0 }],
			},
		],
	},
	canecas_copos: {
		segmento: 'canecas_copos',
		label: 'Catálogo de Canecas e Copos',
		produtos: [
			{
				name: 'Caneca Cerâmica Branca 325ml',
				category: 'Canecas',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Branca', quantity: 50, custo_materia: 8.0 }],
			},
			{
				name: 'Caneca Cerâmica Mágica 325ml',
				category: 'Canecas',
				basePrice: 34.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Preta/Mágica', quantity: 30, custo_materia: 12.0 },
				],
			},
			{
				name: 'Copo Long Drink 340ml',
				category: 'Copos',
				basePrice: 14.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 100, custo_materia: 3.5 },
					{ color: 'Preto', quantity: 50, custo_materia: 4.0 },
				],
			},
			{
				name: 'Garrafa Térmica Inox 500ml',
				category: 'Garrafas',
				basePrice: 59.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Inox', quantity: 20, custo_materia: 22.0 },
					{ color: 'Preto Fosco', quantity: 15, custo_materia: 24.0 },
				],
			},
			{
				name: 'Squeeze Alumínio 500ml',
				category: 'Squeezes',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Branco', quantity: 40, custo_materia: 10.0 },
					{ color: 'Vermelho', quantity: 25, custo_materia: 10.0 },
				],
			},
			{
				name: 'Caneca Porcelana Premium 350ml',
				category: 'Canecas',
				basePrice: 39.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Branca', quantity: 25, custo_materia: 14.0 }],
			},
			{
				name: 'Copo Acrílico Tampa 500ml',
				category: 'Copos',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 40, custo_materia: 7.0 },
					{ color: 'Rosa', quantity: 20, custo_materia: 7.5 },
				],
			},
			{
				name: 'Xícara de Chá Cerâmica 200ml',
				category: 'Xícaras',
				basePrice: 22.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Branca', quantity: 30, custo_materia: 7.5 }],
			},
			{
				name: 'Caneca Moscow Mule Inox 500ml',
				category: 'Canecas',
				basePrice: 69.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Cobre', quantity: 15, custo_materia: 28.0 },
					{ color: 'Inox', quantity: 15, custo_materia: 25.0 },
				],
			},
			{
				name: 'Caneca Chopp Térmica 400ml',
				category: 'Canecas',
				basePrice: 44.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Inox', quantity: 20, custo_materia: 16.0 }],
			},
			{
				name: 'Garrafa Inox Térmica 1L',
				category: 'Garrafas',
				basePrice: 89.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Preto Fosco', quantity: 12, custo_materia: 35.0 },
				],
			},
		],
	},
	brindes_corporativos: {
		segmento: 'brindes_corporativos',
		label: 'Catálogo de Brindes Corporativos',
		produtos: [
			{
				name: 'Kit Escritório Personalizado',
				category: 'Kits',
				basePrice: 79.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Padrão', quantity: 20, custo_materia: 28.0 }],
			},
			{
				name: 'Agenda Executiva Personalizada',
				category: 'Papelaria',
				basePrice: 49.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Preta', quantity: 30, custo_materia: 18.0 },
					{ color: 'Marrom', quantity: 20, custo_materia: 18.0 },
				],
			},
			{
				name: 'Squeeze Alumínio Corporativo',
				category: 'Squeezes',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Branco', quantity: 50, custo_materia: 10.0 }],
			},
			{
				name: 'Chaveiro Corporativo Metal',
				category: 'Chaveiros',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Prata', quantity: 100, custo_materia: 4.5 }],
			},
			{
				name: 'Caneta Executiva Metal',
				category: 'Papelaria',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Prata', quantity: 60, custo_materia: 7.0 },
					{ color: 'Dourada', quantity: 30, custo_materia: 8.0 },
				],
			},
			{
				name: 'Crachá Personalizado Acrílico',
				category: 'Identificação',
				basePrice: 11.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 100, custo_materia: 2.0 },
				],
			},
			{
				name: 'Porta-Retrato Corporativo MDF',
				category: 'Decoração',
				basePrice: 34.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 9.0 }],
			},
			{
				name: 'Calendário de Mesa Personalizado',
				category: 'Papelaria',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 40, custo_materia: 5.0 }],
			},
			{
				name: 'Kit Welcome Day Empresarial',
				category: 'Kits',
				basePrice: 99.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Padrão', quantity: 15, custo_materia: 38.0 }],
			},
			{
				name: 'Placa de Nome Mesa Executiva',
				category: 'Identificação',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Acrílico Preto', quantity: 25, custo_materia: 7.0 },
				],
			},
		],
	},
	decoracao_casa: {
		segmento: 'decoracao_casa',
		label: 'Catálogo de Decoração e Casa',
		produtos: [
			{
				name: 'Quadro Decorativo MDF A4',
				category: 'Quadros',
				basePrice: 39.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 12.0 }],
			},
			{
				name: 'Topo de Bolo Personalizado',
				category: 'Topos',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Dourado Espelhado', quantity: 30, custo_materia: 4.0 },
					{ color: 'Prata Espelhado', quantity: 30, custo_materia: 4.0 },
				],
			},
			{
				name: 'Luminária MDF Personalizada',
				category: 'Luminárias',
				basePrice: 89.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 10, custo_materia: 35.0 }],
			},
			{
				name: 'Placa Decorativa MDF 30cm',
				category: 'Placas',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 25, custo_materia: 8.0 }],
			},
			{
				name: 'Porta-Retrato MDF 20x25',
				category: 'Quadros',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Natural', quantity: 30, custo_materia: 6.0 },
					{ color: 'Branco', quantity: 20, custo_materia: 7.0 },
				],
			},
			{
				name: 'Mandala Decorativa MDF 40cm',
				category: 'Decoração',
				basePrice: 59.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 18.0 }],
			},
			{
				name: 'Relógio de Parede MDF Personalizado',
				category: 'Decoração',
				basePrice: 79.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 12, custo_materia: 28.0 }],
			},
			{
				name: 'Imã de Geladeira Personalizado',
				category: 'Decoração',
				basePrice: 4.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Sortido', quantity: 150, custo_materia: 0.8 }],
			},
			{
				name: 'Quadro Família Personalizado A3',
				category: 'Quadros',
				basePrice: 69.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 22.0 }],
			},
			{
				name: 'Vaso Decorativo MDF Personalizado',
				category: 'Decoração',
				basePrice: 34.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 10.0 }],
			},
		],
	},
	homenagens_placas: {
		segmento: 'homenagens_placas',
		label: 'Catálogo de Homenagens e Placas',
		produtos: [
			{
				name: 'Placa de Homenagem MDF A5',
				category: 'Placas',
				basePrice: 49.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 15.0 }],
			},
			{
				name: 'Troféu Acrílico 20cm',
				category: 'Troféus',
				basePrice: 89.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 15, custo_materia: 30.0 },
				],
			},
			{
				name: 'Medalha MDF com Fita',
				category: 'Medalhas',
				basePrice: 12.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 50, custo_materia: 3.0 }],
			},
			{
				name: 'Certificado Personalizado A4 MDF',
				category: 'Certificados',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 30, custo_materia: 7.0 }],
			},
			{
				name: 'Placa Professor Homenagem',
				category: 'Placas',
				basePrice: 54.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 16.0 }],
			},
			{
				name: 'Troféu MDF 25cm',
				category: 'Troféus',
				basePrice: 49.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 14.0 }],
			},
			{
				name: 'Placa Empresarial Acrílica',
				category: 'Placas',
				basePrice: 79.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Preto', quantity: 15, custo_materia: 25.0 }],
			},
			{
				name: 'Medalha de Corrida Acrílico',
				category: 'Medalhas',
				basePrice: 16.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Dourado', quantity: 50, custo_materia: 4.0 },
					{ color: 'Prata', quantity: 50, custo_materia: 4.0 },
				],
			},
			{
				name: 'Placa Homenagem Padrinhos',
				category: 'Homenagens',
				basePrice: 44.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 25, custo_materia: 12.0 }],
			},
		],
	},
	convites_papelaria: {
		segmento: 'convites_papelaria',
		label: 'Catálogo de Convites e Papelaria',
		produtos: [
			{
				name: 'Convite Casamento Laser',
				category: 'Convites',
				basePrice: 14.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Branco', quantity: 100, custo_materia: 2.5 },
					{ color: 'Pérola', quantity: 50, custo_materia: 3.0 },
				],
			},
			{
				name: 'Tag de Presente Personalizada',
				category: 'Tags',
				basePrice: 2.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Kraft', quantity: 200, custo_materia: 0.4 }],
			},
			{
				name: 'Topper de Bolo em Papel Especial',
				category: 'Toppers',
				basePrice: 9.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Dourado', quantity: 40, custo_materia: 1.5 }],
			},
			{
				name: 'Convite 15 Anos Luxo',
				category: 'Convites',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Rosé Gold', quantity: 80, custo_materia: 4.5 },
					{ color: 'Preto', quantity: 40, custo_materia: 4.0 },
				],
			},
			{
				name: 'Caixa Presente Personalizada',
				category: 'Embalagens',
				basePrice: 12.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Kraft', quantity: 120, custo_materia: 2.8 }],
			},
			{
				name: 'Envelope Laser Dourado',
				category: 'Envelopes',
				basePrice: 3.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Dourado', quantity: 200, custo_materia: 0.6 }],
			},
			{
				name: 'Save the Date Laser',
				category: 'Convites',
				basePrice: 8.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Branco', quantity: 100, custo_materia: 1.8 }],
			},
			{
				name: 'Agendinha Personalizada A6',
				category: 'Papelaria',
				basePrice: 18.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Kraft', quantity: 50, custo_materia: 5.0 }],
			},
			{
				name: 'Marcador de Livro Personalizado',
				category: 'Papelaria',
				basePrice: 5.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Sortido', quantity: 150, custo_materia: 1.0 }],
			},
		],
	},
	joias_bijuterias: {
		segmento: 'joias_bijuterias',
		label: 'Catálogo de Joias e Bijuterias',
		produtos: [
			{
				name: 'Brinco Acrílico Geométrico',
				category: 'Brincos',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Dourado Espelhado', quantity: 20, custo_materia: 5.0 },
					{ color: 'Preto', quantity: 20, custo_materia: 4.5 },
				],
			},
			{
				name: 'Colar MDF Personalizado',
				category: 'Colares',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 25, custo_materia: 6.0 }],
			},
			{
				name: 'Pulseira de Couro Sintético',
				category: 'Pulseiras',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Marrom', quantity: 30, custo_materia: 4.0 },
					{ color: 'Preto', quantity: 30, custo_materia: 4.0 },
				],
			},
			{
				name: 'Brinco Argola MDF',
				category: 'Brincos',
				basePrice: 17.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 40, custo_materia: 3.5 }],
			},
			{
				name: 'Pingente de Memória Acrílico',
				category: 'Pingentes',
				basePrice: 27.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 30, custo_materia: 5.5 },
					{ color: 'Rosa', quantity: 20, custo_materia: 6.0 },
				],
			},
			{
				name: 'Tornozeleira Personalizada',
				category: 'Pulseiras',
				basePrice: 22.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Dourado', quantity: 30, custo_materia: 5.0 }],
			},
			{
				name: 'Choker Acrílico Personalizado',
				category: 'Colares',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Preto Fosco', quantity: 25, custo_materia: 5.5 },
				],
			},
			{
				name: 'Conjunto Brinco + Colar MDF',
				category: 'Kits',
				basePrice: 44.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 9.0 }],
			},
			{
				name: 'Anel Acrílico Personalizado',
				category: 'Anéis',
				basePrice: 14.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Transparente', quantity: 40, custo_materia: 3.0 },
					{ color: 'Preto', quantity: 40, custo_materia: 3.0 },
				],
			},
		],
	},
	pet: {
		segmento: 'pet',
		label: 'Catálogo de Produtos Pet',
		produtos: [
			{
				name: 'Plaquinha Identificação Pet MDF',
				category: 'Identificação',
				basePrice: 14.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 50, custo_materia: 2.5 }],
			},
			{
				name: 'Tag de Coleira Acrílico',
				category: 'Identificação',
				basePrice: 12.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Rosa', quantity: 30, custo_materia: 2.0 },
					{ color: 'Azul', quantity: 30, custo_materia: 2.0 },
				],
			},
			{
				name: 'Comedouro Pet Personalizado',
				category: 'Acessórios',
				basePrice: 29.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 10.0 }],
			},
			{
				name: 'Coleira de Couro Sintético Personalizada',
				category: 'Acessórios',
				basePrice: 34.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Vermelha', quantity: 20, custo_materia: 10.0 },
					{ color: 'Preta', quantity: 20, custo_materia: 10.0 },
				],
			},
			{
				name: 'Porta-Petisco Personalizado',
				category: 'Acessórios',
				basePrice: 19.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 30, custo_materia: 6.0 }],
			},
			{
				name: 'Plaquinha Luto Pet MDF',
				category: 'Homenagens',
				basePrice: 24.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 20, custo_materia: 7.0 }],
			},
			{
				name: 'Caixa Kit Pet Personalizada',
				category: 'Kits',
				basePrice: 59.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 15, custo_materia: 20.0 }],
			},
			{
				name: 'Porta Ração 2kg Personalizado',
				category: 'Organizadores',
				basePrice: 69.9,
				provider: 'Fornecedor Padrão',
				variations: [{ color: 'Natural', quantity: 12, custo_materia: 26.0 }],
			},
			{
				name: 'Bandana Pet Personalizada',
				category: 'Acessórios',
				basePrice: 18.9,
				provider: 'Fornecedor Padrão',
				variations: [
					{ color: 'Xadrez', quantity: 30, custo_materia: 4.0 },
					{ color: 'Floral', quantity: 30, custo_materia: 4.0 },
				],
			},
		],
	},
};

export function getCatalogTemplate(
	segmento: string | null | undefined,
): CatalogTemplate | null {
	if (!segmento) return null;
	return TEMPLATES[segmento] ?? null;
}

export function hasCatalogTemplate(
	segmento: string | null | undefined,
): boolean {
	return getCatalogTemplate(segmento) !== null;
}
