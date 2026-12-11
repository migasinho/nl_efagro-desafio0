import {
	CheckCircle2,
	GraduationCap,
	Image as ImageIcon,
	Keyboard,
	Layers,
	MousePointer2,
	Palette,
	Save,
	Square,
	Type,
	Wand2,
	ZoomIn,
} from 'lucide-react';
import type { TutorialStep } from './types';

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 1024;
export const BACKGROUND_IMAGE_ID = 'background-image';
export const SNAP_THRESHOLD = 10;

// Fontes organizadas por categoria
export const FONT_CATEGORIES: Record<string, string[]> = {
	'Sans-Serif': [
		'Arial',
		'Helvetica',
		'Roboto',
		'Open Sans',
		'Montserrat',
		'Lato',
		'Poppins',
		'Raleway',
		'Nunito',
		'Inter',
		'Work Sans',
		'Ubuntu',
		'Segoe UI',
		'Verdana',
	],
	Serifadas: [
		'Times New Roman',
		'Georgia',
		'Palatino',
		'Garamond',
		'Merriweather',
		'Playfair Display',
		'Lora',
		'Crimson Text',
		'Libre Baskerville',
		'Cormorant Garamond',
		'Cinzel',
		'Prata',
	],
	'Script/Cursiva': [
		'Dancing Script',
		'Pacifico',
		'Lobster',
		'Great Vibes',
		'Satisfy',
		'Allura',
		'Sacramento',
		'Parisienne',
		'Alex Brush',
		'Style Script',
	],
	Display: [
		'Impact',
		'Arial Black',
		'Oswald',
		'Bebas Neue',
		'Anton',
		'Russo One',
		'Righteous',
		'Fredoka One',
		'Staatliches',
		'Orbitron',
	],
	Monospace: [
		'Courier New',
		'Fira Code',
		'Source Code Pro',
		'Roboto Mono',
		'Consolas',
	],
	Manuscrita: [
		'Kalam',
		'Indie Flower',
		'Caveat',
		'Permanent Marker',
		'Patrick Hand',
		'Amatic SC',
		'Shadows Into Light',
		'Comic Sans MS',
	],
};

// Lista plana de todas as fontes (para compatibilidade)
export const FONT_OPTIONS: string[] = Object.values(FONT_CATEGORIES).flat();

// Fontes populares para gravacao a laser (exibidas primeiro)
export const QUICK_FONTS = [
	'Arial',
	'Montserrat',
	'Playfair Display',
	'Dancing Script',
	'Oswald',
	'Roboto Mono',
];

// Retorna a familia CSS com fallbacks
export const getFontFamilyCSS = (fontName: string): string => {
	return `"${fontName}", ${getFontFallback(fontName)}`;
};

// Retorna fallback baseado no tipo de fonte
export const getFontFallback = (fontName: string): string => {
	const scriptFonts = [
		'Dancing Script',
		'Pacifico',
		'Lobster',
		'Great Vibes',
		'Satisfy',
		'Allura',
		'Sacramento',
		'Parisienne',
		'Alex Brush',
		'Style Script',
	];
	const handwritingFonts = [
		'Comic Sans MS',
		'Kalam',
		'Handlee',
		'Architects Daughter',
		'Permanent Marker',
		'Rock Salt',
		'Patrick Hand',
		'Indie Flower',
		'Caveat',
		'Shadows Into Light',
		'Amatic SC',
	];
	const monoFonts = [
		'Courier New',
		'Monaco',
		'Consolas',
		'Menlo',
		'Fira Code',
		'Source Code Pro',
		'Roboto Mono',
	];
	const serifFonts = [
		'Times New Roman',
		'Georgia',
		'Palatino',
		'Garamond',
		'Merriweather',
		'Playfair Display',
		'Lora',
		'Crimson Text',
		'Libre Baskerville',
		'Cormorant Garamond',
		'Cinzel',
		'Prata',
		'Lusitana',
	];

	if (scriptFonts.includes(fontName) || fontName.includes('Script'))
		return 'cursive';
	if (handwritingFonts.includes(fontName)) return 'cursive';
	if (
		monoFonts.includes(fontName) ||
		fontName.includes('Code') ||
		fontName.includes('Mono')
	)
		return 'monospace';
	if (serifFonts.includes(fontName)) return 'serif';
	return 'sans-serif';
};

// Retorna categoria da fonte para contexto de IA
export const getFontCategory = (fontName: string): string => {
	for (const [category, fonts] of Object.entries(FONT_CATEGORIES)) {
		if (fonts.includes(fontName)) {
			switch (category) {
				case 'Sans-Serif':
					return 'sans-serif moderna e clean';
				case 'Serifadas':
					return 'serifada classica e elegante';
				case 'Script/Cursiva':
					return 'cursiva/script elegante com tracos fluidos';
				case 'Display':
					return 'display/decorativa impactante e marcante';
				case 'Monospace':
					return 'monospace/tecnica com caracteres de largura fixa';
				case 'Manuscrita':
					return 'manuscrita/handwriting casual e informal';
			}
		}
	}
	return 'sans-serif moderna e clean';
};

// Tutorial steps
export const TUTORIAL_STEPS: TutorialStep[] = [
	{
		id: 'welcome',
		title: 'Bem-vindo ao Editor de Prévia!',
		description:
			'Este editor permite criar prévias profissionais de gravação a laser em produtos. Vamos te guiar passo a passo por todas as ferramentas — é interativo, então você vai praticar cada uma!',
		icon: GraduationCap,
		position: 'center',
		requiredAction: 'none',
		tips: [
			'🎯 Tutorial interativo — aprenda fazendo, use a ferramenta indicada para avançar',
			'⏭️ Pode pular qualquer passo ou sair a qualquer momento',
			'🔄 Acesse novamente clicando no ícone 🎓 no topo',
		],
	},
	{
		id: 'upload-bg',
		title: 'Passo 1 — Carregar Foto do Produto',
		description:
			'Primeiro, carregue a foto do produto que receberá a gravação. Clique no ícone de imagem (📷) na barra lateral esquerda e selecione um arquivo do seu computador.',
		icon: ImageIcon,
		highlight: 'upload-bg-tool',
		position: 'right',
		requiredAction: 'upload-bg',
		tips: [
			'📷 Clique no ícone de imagem na barra esquerda',
			'📁 Selecione uma foto JPG ou PNG do produto',
			'💡 Use fotos com boa iluminação e fundo limpo para melhor resultado',
			'📐 A imagem será ajustada automaticamente ao canvas 1024×1024',
		],
	},
	{
		id: 'upload-layer',
		title: 'Passo 2 — Adicionar Logo ou Arte',
		description:
			'Agora adicione o logo, arte ou imagem que será "gravada" no produto. Clique no ícone de camadas (📑) na barra lateral e selecione o arquivo.',
		icon: Layers,
		highlight: 'upload-layer-tool',
		position: 'right',
		requiredAction: 'upload-layer',
		tips: [
			'📑 Clique no ícone de camadas na barra esquerda',
			'🖼️ Adicione logos, artes vetoriais ou imagens PNG',
			'✨ PNGs com fundo transparente funcionam melhor',
			'🔄 Você pode adicionar várias camadas — uma sobre a outra',
		],
	},
	{
		id: 'select-tool',
		title: 'Passo 3 — Mover e Redimensionar',
		description:
			'Com a ferramenta de seleção (V), clique em qualquer objeto no canvas para selecioná-lo. Depois arraste para mover, ou use as alças dos cantos para redimensionar. O painel direito mostra opções adicionais como rotação, escala e camadas.',
		icon: MousePointer2,
		position: 'left',
		requiredAction: 'none',
		tips: [
			'🖱️ Clique em um objeto para selecionar — alças azuis aparecem nos cantos',
			'↔️ Arraste as alças dos cantos para redimensionar mantendo proporção',
			'🔄 Use o controle circular acima do objeto para rotacionar',
			'📋 O painel direito mostra: camadas, rotação, escala, remover fundo e aplicar cor',
		],
	},
	{
		id: 'image-tools',
		title: 'Passo 4 — Ferramentas de Imagem',
		description:
			'Com uma imagem selecionada, o painel direito revela ferramentas poderosas. Você pode remover o fundo com IA, transformar em estilo laser metálico, ou aplicar uma cor monocromática — essencial para simular gravação realista.',
		icon: Palette,
		position: 'left',
		requiredAction: 'none',
		tips: [
			'🪄 Remover Fundo — IA remove o fundo da imagem automaticamente',
			'⚡ Logo Laser — transforma em visual metálico/prateado de gravação',
			'🎨 Aplicar Cor — converte para tom monocromático (prata, ouro, cobre...)',
			'✂️ Separar Logo — separa logo do produto usando IA',
		],
	},
	{
		id: 'region-select',
		title: 'Passo 5 — Seleção por Região',
		description:
			'A ferramenta de região (R) permite selecionar uma área retangular do canvas. Dentro dessa área, você pode cortar, copiar, apagar ou usar IA para editar apenas aquele trecho — como um "recorte inteligente".',
		icon: Square,
		highlight: 'region-select-tool',
		position: 'right',
		requiredAction: 'select-region',
		tips: [
			'🔲 Clique no ícone de quadrado (R) na barra esquerda',
			'✏️ Clique e arraste no canvas para desenhar a região',
			'🪄 Use "Editar com IA" para alterar apenas a área selecionada',
			'✂️ Cortar, copiar como camada, ou apagar a região selecionada',
		],
	},
	{
		id: 'text-tool',
		title: 'Passo 6 — Adicionar Texto',
		description:
			'A ferramenta de texto (T) abre o painel de fontes no lado direito. Escolha uma fonte, ajuste o tamanho e a cor, depois clique em "Inserir Texto". O texto aparece no canvas e pode ser editado com duplo-clique.',
		icon: Type,
		highlight: 'text-tool',
		position: 'right',
		requiredAction: 'add-text',
		tips: [
			'🔤 Clique no ícone T na barra esquerda para abrir o painel',
			'🔍 Use a busca para encontrar fontes — temos 80+ opções por categoria',
			'📏 Ajuste tamanho (slider) e cor (paleta) antes de inserir',
			'✏️ Duplo-clique no texto para editar o conteúdo direto no canvas',
		],
	},
	{
		id: 'ai-tools',
		title: 'Passo 7 — Ferramentas de IA',
		description:
			'A varinha mágica (✨) abre o painel de IA com dezenas de opções automáticas: melhorar qualidade, adicionar efeitos de profundidade, brilho, contorno, mover elementos, trocar estilos e muito mais — tudo com um clique!',
		icon: Wand2,
		highlight: 'ai-tool',
		position: 'right',
		requiredAction: 'use-ai',
		tips: [
			'✨ Clique na varinha mágica na barra esquerda',
			'🏷️ As ferramentas são organizadas em seções: Logo, Texto, Posição, Efeitos',
			'💬 Use "Prompt Personalizado" para pedir qualquer alteração por texto',
			'🎨 "Gerar Nova" cria uma imagem do zero com IA baseada na sua descrição',
		],
	},
	{
		id: 'zoom-pan',
		title: 'Passo 8 — Zoom e Navegação',
		description:
			'Navegue pelo canvas com facilidade! Use a roda do mouse para zoom, ou segure Espaço e arraste para mover a vista. Os controles de zoom no topo oferecem ajustes rápidos.',
		icon: ZoomIn,
		position: 'center',
		requiredAction: 'none',
		tips: [
			'🔍 Roda do mouse = zoom in/out (centralizado no cursor)',
			'🖐️ Segure Espaço + arraste = mover a vista (pan)',
			'📊 Clique na % no topo para resetar o zoom para 100%',
			'⌨️ Ctrl+0 = ajustar ao canvas | Ctrl+1 = zoom 100%',
		],
	},
	{
		id: 'shortcuts',
		title: 'Passo 9 — Atalhos de Teclado',
		description:
			'Domine os atalhos para trabalhar muito mais rápido. Cada ferramenta tem uma tecla — e os atalhos de edição são os mesmos que você já conhece!',
		icon: Keyboard,
		position: 'center',
		requiredAction: 'none',
		tips: [
			'🔧 V = Selecionar | R = Região | T = Texto | B = Pincel',
			'↩️ Ctrl+Z = Desfazer | Ctrl+Y ou Ctrl+Shift+Z = Refazer',
			'🗑️ Delete ou Backspace = Remover objeto selecionado',
			'🖐️ Espaço (segurar) = Modo pan | Scroll = Zoom',
		],
	},
	{
		id: 'save-export',
		title: 'Passo 10 — Salvar e Exportar',
		description:
			'Quando terminar, use "Salvar" para guardar o progresso ou "Exportar" para baixar a imagem final em alta resolução. A exportação sempre usa o tamanho original 1024×1024, independente do zoom.',
		icon: Save,
		position: 'center',
		requiredAction: 'none',
		tips: [
			'💾 Salvar — guarda o trabalho para continuar depois',
			'📥 Exportar — baixa a imagem final em PNG 1024×1024',
			'🔍 Importante: exporte sem zoom para qualidade máxima',
			'🎯 O botão "?" no topo mostra todos os atalhos a qualquer momento',
		],
	},
	{
		id: 'complete',
		title: '🎉 Tutorial Completo!',
		description:
			'Parabéns! Você conhece todas as ferramentas do editor. Agora é hora de criar prévias incríveis de gravação a laser. Lembre-se: você pode acessar este tutorial novamente clicando no ícone 🎓 no topo.',
		icon: CheckCircle2,
		position: 'center',
		requiredAction: 'none',
		tips: [
			'🚀 Experimente combinar várias ferramentas para resultados profissionais',
			'🤖 A IA é sua aliada — use prompts personalizados para ajustes finos',
			'💡 Dica pro: trabalhe com PNGs transparentes para logos mais limpos',
			'🎓 Clique no ícone de tutorial no topo para rever a qualquer momento',
		],
	},
];

// Cores pre-definidas para tinta metalica
export const METALLIC_COLOR_PRESETS = [
	{ label: 'Prata', value: '#C0C0C0' },
	{ label: 'Ouro', value: '#DAA520' },
	{ label: 'Cobre', value: '#B87333' },
	{ label: 'Bronze', value: '#CD7F32' },
	{ label: 'Preto', value: '#2D2D2D' },
	{ label: 'Branco', value: '#F5F5F5' },
] as const;
