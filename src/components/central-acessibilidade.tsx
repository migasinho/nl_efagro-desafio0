'use client';

import {
	Accessibility,
	Bot,
	Calculator,
	Calendar,
	Contrast,
	Download,
	FileText,
	History,
	Image as ImageIcon,
	Loader2,
	Maximize2,
	MessageSquare,
	Minimize2,
	Moon,
	Package,
	Palette,
	Repeat,
	Send,
	Sparkles,
	Sun,
	Type,
	Upload,
	Wallet,
	Wand2,
	X,
	ZoomIn,
	ZoomOut,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useNavigation } from '@/components/navigation-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

interface Agendamento {
	id: string;
	descricao: string;
	favorecido: string;
	valor: number;
	dataVencimento: string;
	status: string;
}

interface Message {
	id: string;
	type: 'user' | 'ai';
	content: string;
	timestamp: Date;
	imageUrl?: string;
}

interface BancoPrevia {
	id: string;
	nome_produto: string;
	imagem: string;
	categoria: string;
	tipo_imagem: string;
}

type IAMode = 'chat' | 'previa' | 'arte';

export function CentralAcessibilidade() {
	const [isOpen, setIsOpen] = useState(false);
	const [isMinimized, setIsMinimized] = useState(false);
	const [fontSize, setFontSize] = useState(100);
	const [highContrast, setHighContrast] = useState(false);
	const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
	const [loadingAgendamentos, setLoadingAgendamentos] = useState(false);
	const [activeTab, setActiveTab] = useState('tools');
	const lastActionRef = useRef<string | null>(null);

	// Estados da Calculadora
	const [calcDisplay, setCalcDisplay] = useState('0');
	const [calcPrevious, setCalcPrevious] = useState<string | null>(null);
	const [calcOperator, setCalcOperator] = useState<string | null>(null);
	const [calcWaitingForOperand, setCalcWaitingForOperand] = useState(false);
	const [calcHistory, setCalcHistory] = useState<string[]>([]);

	// Estados do Chat IA
	const [iaMode, setIaMode] = useState<IAMode>('chat');
	const [messages, setMessages] = useState<Message[]>([]);
	const [chatInput, setChatInput] = useState('');
	const [isGenerating, setIsGenerating] = useState(false);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	// Estados para Geração de Prévia
	const [bancoPrevias, setBancoPrevias] = useState<BancoPrevia[]>([]);
	const [selectedProduct, setSelectedProduct] = useState<string>('');
	const [_uploadedLogo, setUploadedLogo] = useState<File | null>(null);
	const [logoPreview, setLogoPreview] = useState<string>('');
	const [generatedPreviewUrl, setGeneratedPreviewUrl] = useState<string>('');
	const [productSearch, setProductSearch] = useState('');
	const [selectedCategory, setSelectedCategory] = useState<string>('all');
	const [laserSettings, setLaserSettings] = useState({
		tamanho: 'medio',
		posicao: 'central',
		comNome: 'sem',
		nomePersonalizado: '',
	});

	// Estados para Geração de Arte
	const [artePrompt, setArtePrompt] = useState('');
	const [_uploadedArteBase, setUploadedArteBase] = useState<File | null>(null);
	const [arteBasePreview, setArteBasePreview] = useState<string>('');
	const [generatedArteUrl, setGeneratedArteUrl] = useState<string>('');

	// Estados para Conversão Imagem → SVG
	const [vectorizeFile, setVectorizeFile] = useState<File | null>(null);
	const [vectorizePreview, setVectorizePreview] = useState<string>('');
	const [vectorizedSvg, setVectorizedSvg] = useState<string>('');
	const [isVectorizing, setIsVectorizing] = useState(false);
	const [vectorizeDragActive, setVectorizeDragActive] = useState(false);

	const { theme, setTheme } = useTheme();
	const { setActiveComponent } = useNavigation();
	const logoInputRef = useRef<HTMLInputElement>(null);
	const arteInputRef = useRef<HTMLInputElement>(null);
	const vectorizeInputRef = useRef<HTMLInputElement>(null);

	// Carregar dados ao abrir
	useEffect(() => {
		if (isOpen && !isMinimized) {
			loadAgendamentos();
			loadBancoPrevias();
		}
	}, [isOpen, isMinimized, loadAgendamentos, loadBancoPrevias]);

	// Aplicar tamanho da fonte
	useEffect(() => {
		document.documentElement.style.fontSize = `${fontSize}%`;
		return () => {
			document.documentElement.style.fontSize = '100%';
		};
	}, [fontSize]);

	// Aplicar alto contraste
	useEffect(() => {
		if (highContrast) {
			document.documentElement.classList.add('high-contrast');
		} else {
			document.documentElement.classList.remove('high-contrast');
		}
		return () => {
			document.documentElement.classList.remove('high-contrast');
		};
	}, [highContrast]);

	// Scroll mensagens
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, []);

	async function loadAgendamentos() {
		setLoadingAgendamentos(true);
		try {
			const response = await fetch('/api/financeiro/pagamentos/agendar');
			if (response.ok) {
				const data = await response.json();
				const hoje = new Date();
				hoje.setHours(0, 0, 0, 0);
				const agendamentosHoje = data
					.filter((item: Agendamento) => {
						const dataVenc = new Date(item.dataVencimento);
						dataVenc.setHours(0, 0, 0, 0);
						return (
							dataVenc.getTime() === hoje.getTime() &&
							item.status === 'agendado'
						);
					})
					.slice(0, 5);
				setAgendamentos(agendamentosHoje);
			}
		} catch (error) {
			console.error('Erro ao carregar agendamentos:', error);
		} finally {
			setLoadingAgendamentos(false);
		}
	}

	async function loadBancoPrevias() {
		try {
			const response = await fetch('/api/banco-previas');
			if (response.ok) {
				const data = await response.json();
				setBancoPrevias(data);
			}
		} catch (error) {
			console.error('Erro ao carregar banco de prévias:', error);
		}
	}

	const toggleChat = () => {
		setIsOpen(!isOpen);
		if (!isOpen) setIsMinimized(false);
	};

	const toggleMinimize = () => setIsMinimized(!isMinimized);

	// ========== CALCULADORA ==========
	const inputDigit = (digit: string) => {
		if (calcWaitingForOperand) {
			setCalcDisplay(digit);
			setCalcWaitingForOperand(false);
		} else {
			setCalcDisplay(calcDisplay === '0' ? digit : calcDisplay + digit);
		}
	};

	const inputDecimal = () => {
		if (calcWaitingForOperand) {
			setCalcDisplay('0.');
			setCalcWaitingForOperand(false);
			return;
		}
		if (!calcDisplay.includes('.')) setCalcDisplay(`${calcDisplay}.`);
	};

	const clearAll = () => {
		setCalcDisplay('0');
		setCalcPrevious(null);
		setCalcOperator(null);
		setCalcWaitingForOperand(false);
	};

	const toggleSign = () => {
		setCalcDisplay(String(parseFloat(calcDisplay) * -1));
	};

	const inputPercent = () => {
		setCalcDisplay(String(parseFloat(calcDisplay) / 100));
	};

	const performOperation = (nextOperator: string) => {
		const inputValue = parseFloat(calcDisplay);
		if (calcPrevious === null) {
			setCalcPrevious(calcDisplay);
		} else if (calcOperator) {
			const previousValue = parseFloat(calcPrevious);
			let result: number;
			switch (calcOperator) {
				case '+':
					result = previousValue + inputValue;
					break;
				case '-':
					result = previousValue - inputValue;
					break;
				case '*':
					result = previousValue * inputValue;
					break;
				case '/':
					result = inputValue !== 0 ? previousValue / inputValue : 0;
					break;
				default:
					result = inputValue;
			}
			const resultStr = Number.isInteger(result)
				? String(result)
				: result.toFixed(6).replace(/\.?0+$/, '');
			setCalcDisplay(resultStr);
			setCalcPrevious(resultStr);
			const historyEntry = `${previousValue} ${calcOperator} ${inputValue} = ${resultStr}`;
			setCalcHistory((prev) => [historyEntry, ...prev.slice(0, 9)]);
			lastActionRef.current = `Calc: ${historyEntry}`;
		}
		setCalcWaitingForOperand(true);
		setCalcOperator(nextOperator);
	};

	const calculate = () => {
		if (calcOperator && calcPrevious !== null) {
			performOperation('=');
			setCalcOperator(null);
			setCalcPrevious(null);
		}
	};

	const CalcButton = ({
		children,
		onClick,
		variant = 'default',
		className = '',
	}: {
		children: React.ReactNode;
		onClick: () => void;
		variant?: 'default' | 'operator' | 'function' | 'equal';
		className?: string;
	}) => {
		const variants = {
			default: 'bg-muted hover:bg-muted/80 text-foreground',
			operator: 'bg-orange-500 hover:bg-orange-600 text-white',
			function:
				'bg-gray-300 dark:bg-gray-700 hover:bg-gray-400 dark:hover:bg-gray-600',
			equal: 'bg-green-500 hover:bg-green-600 text-white',
		};
		return (
			<Button
				onClick={onClick}
				className={`h-11 w-full text-base font-medium active:scale-95 ${variants[variant]} ${className}`}
			>
				{children}
			</Button>
		);
	};

	// ========== CHAT IA ==========
	const sendMessage = useCallback(async () => {
		if (!chatInput.trim() || isGenerating) return;
		const userMessage: Message = {
			id: Date.now().toString(),
			type: 'user',
			content: chatInput.trim(),
			timestamp: new Date(),
		};
		setMessages((prev) => [...prev, userMessage]);
		setChatInput('');
		setIsGenerating(true);
		try {
			const response = await fetch('/api/chat-ia-previsoes', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					messages: [...messages, userMessage].map((msg) => ({
						type: msg.type,
						content: msg.content,
					})),
				}),
			});
			const data = await response.json();
			const aiMessage: Message = {
				id: (Date.now() + 1).toString(),
				type: 'ai',
				content: response.ok ? data.message : 'Erro ao processar mensagem.',
				timestamp: new Date(),
			};
			setMessages((prev) => [...prev, aiMessage]);
		} catch (_error) {
			setMessages((prev) => [
				...prev,
				{
					id: (Date.now() + 1).toString(),
					type: 'ai',
					content: 'Erro de conexão.',
					timestamp: new Date(),
				},
			]);
		} finally {
			setIsGenerating(false);
		}
	}, [chatInput, isGenerating, messages]);

	// ========== GERAÇÃO DE PRÉVIA ==========
	const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			setUploadedLogo(file);
			const reader = new FileReader();
			reader.onload = (e) => setLogoPreview(e.target?.result as string);
			reader.readAsDataURL(file);
		}
	};

	const handleGeneratePreview = async () => {
		if (!selectedProduct || !logoPreview) {
			toast.error('Selecione um produto e faça upload do logo');
			return;
		}
		setIsGenerating(true);
		setGeneratedPreviewUrl('');
		try {
			const produtoBanco = bancoPrevias.find((p) => p.id === selectedProduct);
			if (produtoBanco && produtoBanco.tipo_imagem === 'normal') {
				const imagemBase = bancoPrevias.find(
					(p) =>
						p.categoria === produtoBanco.categoria && p.tipo_imagem === 'base',
				);
				if (imagemBase) {
					const response = await fetch('/api/gerar-previa-ia', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							imagebase_url: imagemBase.imagem,
							imageproduct_url: produtoBanco.imagem,
							imagelogo_url: logoPreview,
							productName: produtoBanco.nome_produto,
							productColor: produtoBanco.nome_produto,
							laserSettings: {
								...laserSettings,
								intensidade: 'media',
								profundidade: 'superficial',
								rotacao: '0',
								fonteFamilia: 'arial',
								tamanhoNome: 'medio',
								orientacaoLogo: 'horizontal',
								orientacaoNome: 'horizontal',
							},
							customName:
								laserSettings.comNome === 'com'
									? laserSettings.nomePersonalizado
									: null,
						}),
					});
					if (response.ok) {
						const data = await response.json();
						setGeneratedPreviewUrl(data.preview);
						const aiMessage: Message = {
							id: Date.now().toString(),
							type: 'ai',
							content: `✨ Prévia gerada!\nProduto: ${produtoBanco.nome_produto}`,
							timestamp: new Date(),
							imageUrl: data.preview,
						};
						setMessages((prev) => [...prev, aiMessage]);
						toast.success('Prévia gerada!');
					} else {
						toast.error('Erro ao gerar prévia');
					}
				} else {
					toast.error('Imagem base não encontrada');
				}
			}
		} catch (_error) {
			toast.error('Erro ao gerar prévia');
		} finally {
			setIsGenerating(false);
		}
	};

	// ========== GERAÇÃO DE ARTE ==========
	const handleArteBaseUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			setUploadedArteBase(file);
			const reader = new FileReader();
			reader.onload = (e) => setArteBasePreview(e.target?.result as string);
			reader.readAsDataURL(file);
		}
	};

	const handleGenerateArte = async () => {
		if (!artePrompt.trim() || !arteBasePreview) {
			toast.error('Faça upload de uma imagem e descreva a arte');
			return;
		}
		setIsGenerating(true);
		setGeneratedArteUrl('');
		try {
			const response = await fetch('/api/gerar-previa-ia', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					imagebase_url: arteBasePreview,
					imageproduct_url: arteBasePreview,
					imagelogo_url: arteBasePreview,
					productName: 'Arte Personalizada',
					productColor: 'personalizado',
					laserSettings: {
						tamanho: 'grande',
						posicao: 'central',
						rotacao: '0',
						intensidade: 'alta',
						profundidade: 'media',
						comNome: 'sem',
						nomePersonalizado: '',
						fonteFamilia: 'arial',
						tamanhoNome: 'medio',
						orientacaoLogo: 'horizontal',
						orientacaoNome: 'horizontal',
					},
					customName: null,
					instrucoesPersonalizadas: artePrompt,
				}),
			});
			if (response.ok) {
				const data = await response.json();
				setGeneratedArteUrl(data.preview);
				const aiMessage: Message = {
					id: Date.now().toString(),
					type: 'ai',
					content: `🎨 Arte gerada!\nPrompt: "${artePrompt}"`,
					timestamp: new Date(),
					imageUrl: data.preview,
				};
				setMessages((prev) => [...prev, aiMessage]);
				toast.success('Arte gerada!');
			} else {
				toast.error('Erro ao gerar arte');
			}
		} catch (_error) {
			toast.error('Erro ao gerar arte');
		} finally {
			setIsGenerating(false);
		}
	};

	// Download imagem
	const handleDownload = async (imageUrl: string, filename: string) => {
		try {
			if (imageUrl.startsWith('data:image')) {
				const link = document.createElement('a');
				link.href = imageUrl;
				link.download = filename;
				link.click();
			} else {
				const response = await fetch(imageUrl);
				const blob = await response.blob();
				const url = window.URL.createObjectURL(blob);
				const link = document.createElement('a');
				link.href = url;
				link.download = filename;
				link.click();
				window.URL.revokeObjectURL(url);
			}
			toast.success('Download iniciado');
		} catch (_error) {
			toast.error('Erro no download');
		}
	};

	// ========== VETORIZAÇÃO (Imagem → SVG) ==========
	const acceptVectorizeFile = (file: File) => {
		if (!file.type.startsWith('image/')) {
			toast.error('Envie um arquivo de imagem (PNG, JPG, WEBP)');
			return;
		}
		if (file.size > 10 * 1024 * 1024) {
			toast.error('Imagem excede 10MB');
			return;
		}
		setVectorizeFile(file);
		setVectorizedSvg('');
		const reader = new FileReader();
		reader.onload = (e) => setVectorizePreview(e.target?.result as string);
		reader.readAsDataURL(file);
	};

	const handleVectorizeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) acceptVectorizeFile(file);
		e.target.value = '';
	};

	const handleVectorizeDrag = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		if (e.type === 'dragenter' || e.type === 'dragover') {
			setVectorizeDragActive(true);
		} else if (e.type === 'dragleave') {
			setVectorizeDragActive(false);
		}
	};

	const handleVectorizeDrop = (e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		setVectorizeDragActive(false);
		const file = e.dataTransfer.files?.[0];
		if (file) acceptVectorizeFile(file);
	};

	const handleVectorize = async () => {
		if (!vectorizeFile) {
			toast.error('Selecione uma imagem primeiro');
			return;
		}
		setIsVectorizing(true);
		setVectorizedSvg('');
		try {
			const formData = new FormData();
			formData.append('image', vectorizeFile);

			const response = await fetch('/api/vectorize', {
				method: 'POST',
				body: formData,
			});

			if (!response.ok) {
				const errData = await response.json().catch(() => ({}));
				throw new Error(
					(errData as { error?: string })?.error ||
						`Erro ${response.status} ao vetorizar`,
				);
			}

			const data = (await response.json()) as { svgContent: string };
			if (!data.svgContent) throw new Error('Resposta sem conteúdo SVG');

			setVectorizedSvg(data.svgContent);
			toast.success('Imagem vetorizada com sucesso!');
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Erro';
			toast.error(`Erro ao vetorizar: ${message}`);
		} finally {
			setIsVectorizing(false);
		}
	};

	const handleDownloadSvg = () => {
		if (!vectorizedSvg) return;
		const blob = new Blob([vectorizedSvg], { type: 'image/svg+xml' });
		const url = window.URL.createObjectURL(blob);
		const baseName = (vectorizeFile?.name || 'imagem').replace(/\.[^.]+$/, '');
		const link = document.createElement('a');
		link.href = url;
		link.download = `${baseName}.svg`;
		link.click();
		window.URL.revokeObjectURL(url);
		toast.success('SVG baixado!');
	};

	const handleResetVectorize = () => {
		setVectorizeFile(null);
		setVectorizePreview('');
		setVectorizedSvg('');
	};

	// ========== ACESSIBILIDADE ==========
	const increaseFontSize = () =>
		setFontSize((prev) => {
			const n = Math.min(prev + 10, 150);
			toast.success(`Fonte: ${n}%`);
			return n;
		});
	const decreaseFontSize = () =>
		setFontSize((prev) => {
			const n = Math.max(prev - 10, 75);
			toast.success(`Fonte: ${n}%`);
			return n;
		});
	const toggleHighContrast = () => {
		setHighContrast(!highContrast);
		toast.success(`Alto contraste ${!highContrast ? 'ativado' : 'desativado'}`);
	};
	const toggleTheme = () => {
		const t = theme === 'dark' ? 'light' : 'dark';
		setTheme(t);
		toast.success(`Tema ${t === 'dark' ? 'escuro' : 'claro'}`);
	};
	const formatCurrency = (v: number) =>
		new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL',
		}).format(v);

	// Filtrar produtos
	const filteredProducts = bancoPrevias.filter((p) => {
		const matchSearch = p.nome_produto
			.toLowerCase()
			.includes(productSearch.toLowerCase());
		const matchCategory =
			selectedCategory === 'all' || p.categoria === selectedCategory;
		return matchSearch && matchCategory && p.tipo_imagem === 'normal';
	});
	const categories = [...new Set(bancoPrevias.map((p) => p.categoria))];

	// ========== RENDERIZAÇÃO ==========
	const mainContent = (
		<div className="w-[420px] flex flex-col bg-background border border-border rounded-xl shadow-2xl max-h-[85vh]">
			{/* Header */}
			<div className="flex items-center justify-between p-3 border-b border-border bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-950 dark:to-blue-950 rounded-t-xl">
				<div className="flex items-center gap-2">
					<div className="p-1.5 rounded-lg bg-gradient-to-br from-emerald-600 to-lime-600">
						<Accessibility className="h-4 w-4 text-white" />
					</div>
					<div>
						<h3 className="font-semibold text-sm">Central de Acessibilidade</h3>
						<p className="text-[10px] text-muted-foreground">
							Recursos rápidos
						</p>
					</div>
				</div>
				<div className="flex items-center gap-1">
					<Button
						variant="ghost"
						size="sm"
						className="h-7 w-7 p-0"
						onClick={toggleMinimize}
					>
						{isMinimized ? (
							<Maximize2 className="h-3.5 w-3.5" />
						) : (
							<Minimize2 className="h-3.5 w-3.5" />
						)}
					</Button>
					<Button
						variant="ghost"
						size="sm"
						className="h-7 w-7 p-0"
						onClick={toggleChat}
					>
						<X className="h-3.5 w-3.5" />
					</Button>
				</div>
			</div>

			{!isMinimized && (
				<div className="flex-1 overflow-hidden flex flex-col">
					<Tabs
						value={activeTab}
						onValueChange={setActiveTab}
						className="flex-1 flex flex-col"
					>
						<TabsList className="w-full rounded-none border-b grid grid-cols-5 h-9">
							<TabsTrigger
								value="tools"
								className="text-xs"
								title="Calculadora"
							>
								<Calculator className="h-3.5 w-3.5" />
							</TabsTrigger>
							<TabsTrigger value="ai" className="text-xs" title="IA">
								<Bot className="h-3.5 w-3.5" />
							</TabsTrigger>
							<TabsTrigger
								value="access"
								className="text-xs"
								title="Acessibilidade"
							>
								<Type className="h-3.5 w-3.5" />
							</TabsTrigger>
							<TabsTrigger
								value="shortcuts"
								className="text-xs"
								title="Atalhos"
							>
								<Wallet className="h-3.5 w-3.5" />
							</TabsTrigger>
							<TabsTrigger
								value="vectorize"
								className="text-xs"
								title="Vetorizar SVG"
							>
								<Wand2 className="h-3.5 w-3.5" />
							</TabsTrigger>
						</TabsList>

						{/* Aba Calculadora */}
						<TabsContent
							value="tools"
							className="flex-1 p-3 m-0 overflow-y-auto"
						>
							<div className="space-y-2">
								<div className="bg-gray-900 dark:bg-gray-950 rounded-lg p-3">
									{calcPrevious && calcOperator && (
										<div className="text-right text-gray-400 text-xs mb-1">
											{calcPrevious} {calcOperator}
										</div>
									)}
									<div className="text-right text-white text-3xl font-light overflow-x-auto">
										{calcDisplay}
									</div>
								</div>
								<div className="grid grid-cols-4 gap-1.5">
									<CalcButton onClick={clearAll} variant="function">
										AC
									</CalcButton>
									<CalcButton onClick={toggleSign} variant="function">
										±
									</CalcButton>
									<CalcButton onClick={inputPercent} variant="function">
										%
									</CalcButton>
									<CalcButton
										onClick={() => performOperation('/')}
										variant="operator"
									>
										÷
									</CalcButton>
									<CalcButton onClick={() => inputDigit('7')}>7</CalcButton>
									<CalcButton onClick={() => inputDigit('8')}>8</CalcButton>
									<CalcButton onClick={() => inputDigit('9')}>9</CalcButton>
									<CalcButton
										onClick={() => performOperation('*')}
										variant="operator"
									>
										×
									</CalcButton>
									<CalcButton onClick={() => inputDigit('4')}>4</CalcButton>
									<CalcButton onClick={() => inputDigit('5')}>5</CalcButton>
									<CalcButton onClick={() => inputDigit('6')}>6</CalcButton>
									<CalcButton
										onClick={() => performOperation('-')}
										variant="operator"
									>
										−
									</CalcButton>
									<CalcButton onClick={() => inputDigit('1')}>1</CalcButton>
									<CalcButton onClick={() => inputDigit('2')}>2</CalcButton>
									<CalcButton onClick={() => inputDigit('3')}>3</CalcButton>
									<CalcButton
										onClick={() => performOperation('+')}
										variant="operator"
									>
										+
									</CalcButton>
									<CalcButton onClick={() => inputDigit('00')}>00</CalcButton>
									<CalcButton onClick={() => inputDigit('0')}>0</CalcButton>
									<CalcButton onClick={inputDecimal}>.</CalcButton>
									<CalcButton onClick={calculate} variant="equal">
										=
									</CalcButton>
								</div>
								<div className="mt-2">
									<div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
										<span className="flex items-center gap-1">
											<History className="h-3 w-3" />
											Histórico
										</span>
										{calcHistory.length > 0 && (
											<button
												onClick={() => setCalcHistory([])}
												className="text-[10px] hover:text-foreground"
											>
												Limpar
											</button>
										)}
									</div>
									<div className="bg-muted rounded-lg p-2 h-14 overflow-y-auto">
										{calcHistory.length === 0 ? (
											<div className="text-[10px] text-muted-foreground text-center py-1.5">
												Nenhum cálculo
											</div>
										) : (
											<div className="space-y-0.5">
												{calcHistory.map((e, i) => (
													<div
														// biome-ignore lint/suspicious/noArrayIndexKey: histórico só cresce (append) ou é limpo por inteiro, nunca reordena
														key={i}
														className="text-[10px] text-muted-foreground font-mono truncate"
													>
														{e}
													</div>
												))}
											</div>
										)}
									</div>
								</div>
							</div>
						</TabsContent>

						{/* Aba IA */}
						<TabsContent
							value="ai"
							className="flex-1 flex flex-col m-0 overflow-hidden"
						>
							{/* Sub-tabs para Chat/Prévia/Arte */}
							<div className="flex border-b bg-muted/30">
								<button
									onClick={() => setIaMode('chat')}
									className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1.5 ${iaMode === 'chat' ? 'bg-background border-b-2 border-emerald-600 text-emerald-600' : 'text-muted-foreground hover:text-foreground'}`}
								>
									<MessageSquare className="h-3.5 w-3.5" />
									Chat
								</button>
								<button
									onClick={() => setIaMode('previa')}
									className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1.5 ${iaMode === 'previa' ? 'bg-background border-b-2 border-emerald-600 text-emerald-600' : 'text-muted-foreground hover:text-foreground'}`}
								>
									<Package className="h-3.5 w-3.5" />
									Prévia
								</button>
								<button
									onClick={() => setIaMode('arte')}
									className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1.5 ${iaMode === 'arte' ? 'bg-background border-b-2 border-emerald-600 text-emerald-600' : 'text-muted-foreground hover:text-foreground'}`}
								>
									<Palette className="h-3.5 w-3.5" />
									Arte
								</button>
							</div>

							{/* Chat */}
							{iaMode === 'chat' && (
								<div className="flex-1 flex flex-col overflow-hidden">
									<div className="flex-1 overflow-y-auto p-3 space-y-2">
										{messages.length === 0 ? (
											<div className="flex flex-col items-center justify-center h-full text-center py-6">
												<Sparkles className="h-8 w-8 text-emerald-400 mb-2" />
												<p className="text-xs text-muted-foreground">
													Faça perguntas sobre o sistema
												</p>
											</div>
										) : (
											messages.map((msg) => (
												<div
													key={msg.id}
													className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
												>
													<div
														className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${msg.type === 'user' ? 'bg-emerald-600 text-white' : 'bg-muted'}`}
													>
														{msg.content}
														{msg.imageUrl && (
															<div className="mt-2">
																{/* biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image */}
																<img
																	src={msg.imageUrl}
																	alt="Gerado"
																	className="rounded max-w-full max-h-32 object-contain"
																/>
																<Button
																	size="sm"
																	variant="ghost"
																	className="mt-1 h-6 text-[10px]"
																	onClick={() =>
																		handleDownload(
																			// biome-ignore lint/style/noNonNullAssertion: já dentro do guard `msg.imageUrl && (...)` acima
																			msg.imageUrl!,
																			`imagem-${msg.id}.png`,
																		)
																	}
																>
																	<Download className="h-3 w-3 mr-1" />
																	Download
																</Button>
															</div>
														)}
													</div>
												</div>
											))
										)}
										{isGenerating && (
											<div className="flex justify-start">
												<div className="bg-muted rounded-lg px-3 py-2 flex gap-1">
													<span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
													<span
														className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
														style={{ animationDelay: '150ms' }}
													/>
													<span
														className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
														style={{ animationDelay: '300ms' }}
													/>
												</div>
											</div>
										)}
										<div ref={messagesEndRef} />
									</div>
									<div className="p-3 border-t">
										<div className="flex gap-2">
											<Input
												value={chatInput}
												onChange={(e) => setChatInput(e.target.value)}
												placeholder="Digite sua mensagem..."
												className="flex-1 text-xs h-9"
												onKeyDown={(e) => {
													if (e.key === 'Enter') sendMessage();
												}}
											/>
											<Button
												onClick={sendMessage}
												disabled={isGenerating}
												size="sm"
												className="bg-emerald-600 hover:bg-emerald-700 h-9 w-9 p-0"
											>
												<Send className="h-4 w-4" />
											</Button>
										</div>
									</div>
								</div>
							)}

							{/* Prévia */}
							{iaMode === 'previa' && (
								<div className="flex-1 overflow-y-auto p-3 space-y-3">
									{/* Seleção de Produto */}
									<div className="space-y-2">
										<Label className="text-xs font-medium">Produto</Label>
										<div className="flex gap-2">
											<Input
												placeholder="Buscar..."
												value={productSearch}
												onChange={(e) => setProductSearch(e.target.value)}
												className="flex-1 h-8 text-xs"
											/>
											<Select
												value={selectedCategory}
												onValueChange={setSelectedCategory}
											>
												<SelectTrigger className="w-24 h-8 text-xs">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="all">Todas</SelectItem>
													{categories.map((c) => (
														<SelectItem key={c} value={c}>
															{c}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
										<div className="grid grid-cols-4 gap-1.5 max-h-24 overflow-y-auto">
											{filteredProducts.slice(0, 12).map((p) => (
												<button
													key={p.id}
													onClick={() => setSelectedProduct(p.id)}
													className={`p-1 rounded border ${selectedProduct === p.id ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950' : 'border-border hover:border-emerald-400'}`}
												>
													{/* biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image */}
													<img
														src={p.imagem}
														alt={p.nome_produto}
														className="w-full h-12 object-contain"
													/>
												</button>
											))}
										</div>
									</div>

									{/* Upload Logo */}
									<div className="space-y-2">
										<Label className="text-xs font-medium">Logo</Label>
										<input
											type="file"
											ref={logoInputRef}
											accept="image/*"
											onChange={handleLogoUpload}
											className="hidden"
										/>
										<Button
											variant="outline"
											size="sm"
											className="w-full h-8 text-xs"
											onClick={() => logoInputRef.current?.click()}
										>
											<Upload className="h-3.5 w-3.5 mr-1.5" />
											{logoPreview ? 'Trocar Logo' : 'Upload Logo'}
										</Button>
										{logoPreview && (
											// * biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image *
											<img
												src={logoPreview}
												alt="Logo"
												className="h-12 mx-auto object-contain rounded border"
											/>
										)}
									</div>

									{/* Configurações */}
									<div className="grid grid-cols-2 gap-2">
										<div>
											<Label className="text-[10px]">Tamanho</Label>
											<Select
												value={laserSettings.tamanho}
												onValueChange={(v) =>
													setLaserSettings({ ...laserSettings, tamanho: v })
												}
											>
												<SelectTrigger className="h-7 text-xs">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="pequeno">Pequeno</SelectItem>
													<SelectItem value="medio">Médio</SelectItem>
													<SelectItem value="grande">Grande</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div>
											<Label className="text-[10px]">Posição</Label>
											<Select
												value={laserSettings.posicao}
												onValueChange={(v) =>
													setLaserSettings({ ...laserSettings, posicao: v })
												}
											>
												<SelectTrigger className="h-7 text-xs">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="central">Central</SelectItem>
													<SelectItem value="superior">Superior</SelectItem>
													<SelectItem value="inferior">Inferior</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>

									{/* Nome Personalizado */}
									<div className="flex items-center gap-2">
										<Switch
											checked={laserSettings.comNome === 'com'}
											onCheckedChange={(c) =>
												setLaserSettings({
													...laserSettings,
													comNome: c ? 'com' : 'sem',
												})
											}
										/>
										<Label className="text-xs">Adicionar nome</Label>
									</div>
									{laserSettings.comNome === 'com' && (
										<Input
											placeholder="Nome personalizado"
											value={laserSettings.nomePersonalizado}
											onChange={(e) =>
												setLaserSettings({
													...laserSettings,
													nomePersonalizado: e.target.value,
												})
											}
											className="h-8 text-xs"
										/>
									)}

									{/* Botão Gerar */}
									<Button
										onClick={handleGeneratePreview}
										disabled={isGenerating || !selectedProduct || !logoPreview}
										className="w-full bg-gradient-to-r from-emerald-600 to-lime-600 h-9"
									>
										{isGenerating ? (
											<>
												<Loader2 className="h-4 w-4 mr-2 animate-spin" />
												Gerando...
											</>
										) : (
											<>
												<Wand2 className="h-4 w-4 mr-2" />
												Gerar Prévia
											</>
										)}
									</Button>

									{/* Resultado */}
									{generatedPreviewUrl && (
										<div className="space-y-2 p-2 bg-muted rounded-lg">
											{/* biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image */}
											<img
												src={generatedPreviewUrl}
												alt="Prévia"
												className="w-full rounded"
											/>
											<Button
												variant="outline"
												size="sm"
												className="w-full h-7 text-xs"
												onClick={() =>
													handleDownload(generatedPreviewUrl, 'previa.png')
												}
											>
												<Download className="h-3.5 w-3.5 mr-1.5" />
												Download
											</Button>
										</div>
									)}
								</div>
							)}

							{/* Arte */}
							{iaMode === 'arte' && (
								<div className="flex-1 overflow-y-auto p-3 space-y-3">
									{/* Upload Imagem Base */}
									<div className="space-y-2">
										<Label className="text-xs font-medium">Imagem Base</Label>
										<input
											type="file"
											ref={arteInputRef}
											accept="image/*"
											onChange={handleArteBaseUpload}
											className="hidden"
										/>
										<Button
											variant="outline"
											size="sm"
											className="w-full h-8 text-xs"
											onClick={() => arteInputRef.current?.click()}
										>
											<ImageIcon className="h-3.5 w-3.5 mr-1.5" />
											{arteBasePreview ? 'Trocar Imagem' : 'Upload Imagem'}
										</Button>
										{arteBasePreview && (
											// * biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image *
											<img
												src={arteBasePreview}
												alt="Base"
												className="h-24 mx-auto object-contain rounded border"
											/>
										)}
									</div>

									{/* Prompt */}
									<div className="space-y-2">
										<Label className="text-xs font-medium">
											Descrição da Arte
										</Label>
										<Textarea
											placeholder="Descreva como quer a arte... Ex: Logo centralizado com efeito metálico dourado"
											value={artePrompt}
											onChange={(e) => setArtePrompt(e.target.value)}
											className="text-xs resize-none h-20"
										/>
									</div>

									{/* Botão Gerar */}
									<Button
										onClick={handleGenerateArte}
										disabled={
											isGenerating || !arteBasePreview || !artePrompt.trim()
										}
										className="w-full bg-gradient-to-r from-pink-600 to-emerald-600 h-9"
									>
										{isGenerating ? (
											<>
												<Loader2 className="h-4 w-4 mr-2 animate-spin" />
												Gerando...
											</>
										) : (
											<>
												<Sparkles className="h-4 w-4 mr-2" />
												Gerar Arte
											</>
										)}
									</Button>

									{/* Resultado */}
									{generatedArteUrl && (
										<div className="space-y-2 p-2 bg-muted rounded-lg">
											{/* biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image */}
											<img
												src={generatedArteUrl}
												alt="Arte"
												className="w-full rounded"
											/>
											<Button
												variant="outline"
												size="sm"
												className="w-full h-7 text-xs"
												onClick={() =>
													handleDownload(generatedArteUrl, 'arte.png')
												}
											>
												<Download className="h-3.5 w-3.5 mr-1.5" />
												Download
											</Button>
										</div>
									)}
								</div>
							)}
						</TabsContent>

						{/* Aba Acessibilidade */}
						<TabsContent
							value="access"
							className="flex-1 p-3 m-0 overflow-y-auto"
						>
							<div className="space-y-4">
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<span className="text-sm font-medium flex items-center gap-2">
											<Type className="h-4 w-4" />
											Fonte
										</span>
										<Badge variant="secondary" className="text-xs">
											{fontSize}%
										</Badge>
									</div>
									<div className="flex items-center gap-2">
										<Button
											variant="outline"
											size="sm"
											onClick={decreaseFontSize}
											disabled={fontSize <= 75}
										>
											<ZoomOut className="h-4 w-4" />
										</Button>
										<Slider
											value={[fontSize]}
											onValueChange={([v]) => setFontSize(v)}
											min={75}
											max={150}
											step={5}
											className="flex-1"
										/>
										<Button
											variant="outline"
											size="sm"
											onClick={increaseFontSize}
											disabled={fontSize >= 150}
										>
											<ZoomIn className="h-4 w-4" />
										</Button>
									</div>
								</div>
								<Separator />
								<div className="flex items-center justify-between">
									<span className="text-sm font-medium flex items-center gap-2">
										<Contrast className="h-4 w-4" />
										Alto Contraste
									</span>
									<Switch
										checked={highContrast}
										onCheckedChange={toggleHighContrast}
									/>
								</div>
								<Separator />
								<div className="flex items-center justify-between">
									<span className="text-sm font-medium flex items-center gap-2">
										{theme === 'dark' ? (
											<Moon className="h-4 w-4" />
										) : (
											<Sun className="h-4 w-4" />
										)}
										Tema
									</span>
									<Button variant="outline" size="sm" onClick={toggleTheme}>
										{theme === 'dark' ? 'Claro' : 'Escuro'}
									</Button>
								</div>
								<Separator />
								<Button
									variant="outline"
									className="w-full justify-start"
									onClick={() =>
										lastActionRef.current
											? toast.info(lastActionRef.current)
											: toast.error('Nenhuma ação')
									}
								>
									<Repeat className="h-4 w-4 mr-2" />
									Repetir Última Ação
								</Button>
							</div>
						</TabsContent>

						{/* Aba Atalhos */}
						<TabsContent
							value="shortcuts"
							className="flex-1 p-3 m-0 overflow-y-auto"
						>
							<div className="space-y-3">
								<div className="space-y-2">
									<span className="text-xs font-medium text-muted-foreground uppercase">
										Navegação
									</span>
									<div className="grid grid-cols-2 gap-2">
										<Button
											variant="outline"
											size="sm"
											className="justify-start text-xs"
											onClick={() => {
												setActiveComponent('financeiro');
												toast.success('Financeiro');
											}}
										>
											<Wallet className="h-3.5 w-3.5 mr-1.5" />
											Financeiro
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="justify-start text-xs"
											onClick={() => {
												setActiveComponent('vendas');
												toast.success('Vendas');
											}}
										>
											<FileText className="h-3.5 w-3.5 mr-1.5" />
											Vendas
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="justify-start text-xs"
											onClick={() => {
												setActiveComponent('dashboard');
												toast.success('Dashboard');
											}}
										>
											<Calendar className="h-3.5 w-3.5 mr-1.5" />
											Dashboard
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="justify-start text-xs"
											onClick={() => {
												setActiveComponent('estoque');
												toast.success('Estoque');
											}}
										>
											<Package className="h-3.5 w-3.5 mr-1.5" />
											Estoque
										</Button>
									</div>
								</div>
								<Separator />
								<div className="space-y-2">
									<div className="flex items-center justify-between">
										<span className="text-xs font-medium text-muted-foreground uppercase flex items-center gap-1">
											<Calendar className="h-3 w-3" />
											Agendamentos Hoje
										</span>
										<Button
											variant="ghost"
											size="sm"
											className="h-6 px-2 text-xs"
											onClick={loadAgendamentos}
										>
											Atualizar
										</Button>
									</div>
									{loadingAgendamentos ? (
										<div className="text-xs text-muted-foreground text-center py-3">
											Carregando...
										</div>
									) : agendamentos.length === 0 ? (
										<div className="text-xs text-muted-foreground text-center py-3 bg-muted rounded-lg">
											Nenhum agendamento
										</div>
									) : (
										<div className="space-y-1.5 max-h-32 overflow-y-auto">
											{agendamentos.map((item) => (
												<div
													key={item.id}
													className="p-2 bg-muted rounded-lg text-xs"
												>
													<div className="font-medium truncate">
														{item.descricao}
													</div>
													<div className="text-muted-foreground flex justify-between mt-0.5">
														<span className="truncate">{item.favorecido}</span>
														<span className="font-medium text-green-600 dark:text-green-400">
															{formatCurrency(Number(item.valor))}
														</span>
													</div>
												</div>
											))}
										</div>
									)}
								</div>
							</div>
						</TabsContent>

						{/* Aba Converter Imagem → SVG */}
						<TabsContent
							value="vectorize"
							className="flex-1 p-3 m-0 overflow-y-auto"
						>
							<div className="space-y-3">
								<div>
									<h3 className="text-sm font-semibold flex items-center gap-1.5">
										<Wand2 className="h-4 w-4 text-emerald-500" />
										Vetorizar SVG
									</h3>
									<p className="text-[11px] text-muted-foreground mt-0.5">
										Vetoriza a imagem com IA e gera um SVG editável para
										download.
									</p>
								</div>

								<input
									type="file"
									ref={vectorizeInputRef}
									accept="image/png,image/jpeg,image/webp,image/*"
									onChange={handleVectorizeUpload}
									className="hidden"
								/>

								{!vectorizePreview ? (
									<button
										type="button"
										onClick={() => vectorizeInputRef.current?.click()}
										onDragEnter={handleVectorizeDrag}
										onDragLeave={handleVectorizeDrag}
										onDragOver={handleVectorizeDrag}
										onDrop={handleVectorizeDrop}
										className={`w-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-10 px-3 transition-all ${
											vectorizeDragActive
												? 'border-emerald-500 bg-emerald-500/10'
												: 'border-border hover:border-emerald-400 hover:bg-muted/50'
										}`}
									>
										<Upload className="h-7 w-7 text-muted-foreground mb-2" />
										<p className="text-xs font-medium text-foreground">
											Clique ou arraste uma imagem
										</p>
										<p className="text-[10px] text-muted-foreground mt-1">
											PNG, JPG, WEBP • até 10MB
										</p>
									</button>
								) : (
									<div className="space-y-2">
										<div className="relative rounded-lg border bg-muted/30 overflow-hidden">
											<div className="absolute top-1.5 left-2 text-[10px] font-medium bg-background/80 backdrop-blur px-1.5 py-0.5 rounded">
												Original
											</div>
											<button
												type="button"
												onClick={handleResetVectorize}
												className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md bg-background/80 backdrop-blur hover:bg-destructive/20 flex items-center justify-center transition-colors"
												title="Remover imagem"
											>
												<X className="h-3.5 w-3.5" />
											</button>
											{/* biome-ignore lint/performance/noImgElement: preview dinâmico/gerado sem dimensão fixa, sem domínio configurado para next/image */}
											<img
												src={vectorizePreview}
												alt="Preview"
												className="w-full h-36 object-contain"
											/>
										</div>
										<p className="text-[10px] text-muted-foreground truncate">
											{vectorizeFile?.name}
										</p>

										{!vectorizedSvg ? (
											<Button
												type="button"
												size="sm"
												onClick={handleVectorize}
												disabled={isVectorizing}
												className="w-full bg-gradient-to-r from-emerald-500 to-lime-500 hover:from-emerald-600 hover:to-lime-600 text-white"
											>
												{isVectorizing ? (
													<>
														<Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
														Vetorizando...
													</>
												) : (
													<>
														<Sparkles className="h-3.5 w-3.5 mr-1.5" />
														Vetorizar
													</>
												)}
											</Button>
										) : (
											<>
												<div className="relative rounded-lg border bg-[linear-gradient(45deg,#f0f0f0_25%,transparent_25%),linear-gradient(-45deg,#f0f0f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f0f0f0_75%),linear-gradient(-45deg,transparent_75%,#f0f0f0_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] dark:bg-[linear-gradient(45deg,#2a2a2a_25%,transparent_25%),linear-gradient(-45deg,#2a2a2a_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#2a2a2a_75%),linear-gradient(-45deg,transparent_75%,#2a2a2a_75%)] overflow-hidden">
													<div className="absolute top-1.5 left-2 text-[10px] font-medium bg-background/80 backdrop-blur px-1.5 py-0.5 rounded z-10">
														SVG
													</div>
													<div
														className="w-full h-36 flex items-center justify-center p-2 [&>svg]:max-h-full [&>svg]:max-w-full"
														// biome-ignore lint/security/noDangerouslySetInnerHtml: SVG gerado pela API própria de vetorização
														dangerouslySetInnerHTML={{ __html: vectorizedSvg }}
													/>
												</div>
												<div className="grid grid-cols-2 gap-1.5">
													<Button
														type="button"
														size="sm"
														variant="outline"
														onClick={handleVectorize}
														disabled={isVectorizing}
													>
														{isVectorizing ? (
															<Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
														) : (
															<Repeat className="h-3.5 w-3.5 mr-1.5" />
														)}
														Refazer
													</Button>
													<Button
														type="button"
														size="sm"
														onClick={handleDownloadSvg}
														className="bg-green-600 hover:bg-green-700 text-white"
													>
														<Download className="h-3.5 w-3.5 mr-1.5" />
														Baixar SVG
													</Button>
												</div>
											</>
										)}
									</div>
								)}
							</div>
						</TabsContent>
					</Tabs>
				</div>
			)}
		</div>
	);

	return (
		<>
			{!isOpen && (
				<div className="fixed bottom-6 left-4 z-50 transition-all duration-200 ease-linear">
					<Button
						onClick={toggleChat}
						size="icon"
						className="h-11 w-11 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-lime-600/50 via-emerald-500/50 to-pink-500/50 hover:from-lime-600/70 hover:via-emerald-600/70 hover:to-pink-600/70 border-0 backdrop-blur-sm"
						title="Central de Acessibilidade"
					>
						<Accessibility className="h-5 w-5 text-white" />
					</Button>
				</div>
			)}
			{isOpen && (
				<div className="fixed bottom-6 left-4 z-[100] transition-all duration-200 ease-linear">
					{mainContent}
				</div>
			)}
		</>
	);
}
