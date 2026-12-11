'use client';

import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
	BACKGROUND_IMAGE_ID,
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
} from '@/lib/editor/constants';
import { regionEdit, regionFill } from '@/lib/editor/prompts';
import type { SelectedRegion, Tool } from '@/lib/editor/types';

interface UseCanvasRegionOptions {
	canvasRef: React.RefObject<any>;
	fabricModuleRef: React.RefObject<any>;
	backgroundImageRef: React.MutableRefObject<any>;
	activeTool: Tool;
	spacePressed: boolean;
	backgroundLocked: boolean;
	saveToHistory: () => void;
	setSelectedObject: (obj: any) => void;
	setActiveTool: (tool: Tool) => void;
	setAiLoading: (loading: boolean) => void;
	setIsBusy: (busy: boolean) => void;
	completeTutorialAction?: (action: string) => void;
}

export function useCanvasRegion({
	canvasRef,
	fabricModuleRef,
	backgroundImageRef,
	activeTool,
	spacePressed,
	backgroundLocked,
	saveToHistory,
	setSelectedObject,
	setActiveTool,
	setAiLoading,
	setIsBusy,
	completeTutorialAction,
}: UseCanvasRegionOptions) {
	const [selectedRegion, setSelectedRegion] = useState<SelectedRegion | null>(
		null,
	);
	const [isDrawingRegion, setIsDrawingRegion] = useState(false);
	const [regionAiPrompt, setRegionAiPrompt] = useState('');
	const regionStartRef = useRef<{ x: number; y: number } | null>(null);
	const regionRectRef = useRef<any>(null);

	// Clear region selection
	const clearRegionSelection = useCallback(() => {
		const canvas = canvasRef.current;
		if (regionRectRef.current && canvas) {
			canvas.remove(regionRectRef.current);
			regionRectRef.current = null;
		}
		setSelectedRegion(null);
		setIsDrawingRegion(false);
		regionStartRef.current = null;
	}, [canvasRef]);

	// Create visual selection rectangle
	const createRegionRect = useCallback(
		(x: number, y: number, width: number, height: number) => {
			const canvas = canvasRef.current;
			const fabricModule = fabricModuleRef.current;
			if (!canvas || !fabricModule) return null;

			if (regionRectRef.current) {
				canvas.remove(regionRectRef.current);
			}

			const rect = new fabricModule.Rect({
				left: x,
				top: y,
				width: Math.abs(width),
				height: Math.abs(height),
				fill: 'rgba(139, 92, 246, 0.15)',
				stroke: '#3fa435',
				strokeWidth: 2,
				strokeDashArray: [8, 4],
				selectable: true,
				evented: true,
				hasControls: true,
				hasBorders: true,
				lockRotation: false,
				cornerColor: '#3fa435',
				cornerStyle: 'circle',
				transparentCorners: false,
				cornerSize: 10,
				borderColor: '#3fa435',
				id: 'region-selection',
				originX: 'left',
				originY: 'top',
			});

			canvas.add(rect);
			canvas.bringObjectToFront(rect);
			regionRectRef.current = rect;

			return rect;
		},
		[canvasRef, fabricModuleRef],
	);

	// Mouse down handler for region drawing
	const handleRegionMouseDown = useCallback(
		(e: any) => {
			if (activeTool !== 'region-select') return;
			if (spacePressed) return;

			const canvas = canvasRef.current;
			if (!canvas) return;

			const pointer = e.scenePoint;
			if (!pointer) return;

			// Allow moving/resizing existing rectangle
			if (e.target && e.target.id === 'region-selection') return;

			setIsDrawingRegion(true);
			regionStartRef.current = { x: pointer.x, y: pointer.y };
			createRegionRect(pointer.x, pointer.y, 0, 0);
		},
		[activeTool, createRegionRect, spacePressed, canvasRef],
	);

	// Mouse move handler for region drawing
	const handleRegionMouseMove = useCallback(
		(e: any) => {
			if (
				!isDrawingRegion ||
				activeTool !== 'region-select' ||
				!regionStartRef.current
			)
				return;
			if (spacePressed) return;

			const canvas = canvasRef.current;
			if (!canvas || !regionRectRef.current) return;

			const pointer = e.scenePoint;
			if (!pointer) return;

			const startX = regionStartRef.current.x;
			const startY = regionStartRef.current.y;
			const width = pointer.x - startX;
			const height = pointer.y - startY;

			regionRectRef.current.set({
				left: width > 0 ? startX : pointer.x,
				top: height > 0 ? startY : pointer.y,
				width: Math.abs(width),
				height: Math.abs(height),
			});

			canvas.renderAll();
		},
		[isDrawingRegion, activeTool, spacePressed, canvasRef],
	);

	// Mouse up handler for region drawing
	const handleRegionMouseUp = useCallback(() => {
		if (!isDrawingRegion || activeTool !== 'region-select') return;

		setIsDrawingRegion(false);
		regionStartRef.current = null;

		const rect = regionRectRef.current;
		if (rect && rect.width > 10 && rect.height > 10) {
			setSelectedRegion({
				x: rect.left,
				y: rect.top,
				width: rect.width,
				height: rect.height,
				rect: rect,
			});

			canvasRef.current?.setActiveObject(rect);
			canvasRef.current?.renderAll();

			toast.success('Região selecionada! Ajuste se necessário.');
			completeTutorialAction?.('select-region');
		} else if (rect) {
			clearRegionSelection();
		}
	}, [
		isDrawingRegion,
		activeTool,
		clearRegionSelection,
		canvasRef,
		completeTutorialAction,
	]);

	// Extract image from selected region (respects zoom)
	const extractRegionImage = useCallback((): string | null => {
		const canvas = canvasRef.current;
		const rect = regionRectRef.current;
		if (!canvas || !rect) return null;

		const left = rect.left || 0;
		const top = rect.top || 0;
		const width = (rect.width || 0) * (rect.scaleX || 1);
		const height = (rect.height || 0) * (rect.scaleY || 1);

		const currentVpt = canvas.viewportTransform
			? [...canvas.viewportTransform]
			: null;

		rect.visible = false;
		canvas.discardActiveObject();
		canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
		canvas.renderAll();

		try {
			const dataURL = canvas.toDataURL({
				format: 'png',
				left,
				top,
				width,
				height,
				multiplier: 1,
			});

			if (currentVpt) canvas.setViewportTransform(currentVpt);
			rect.visible = true;
			canvas.renderAll();

			return dataURL;
		} catch (error) {
			console.error('Erro ao extrair região:', error);
			if (currentVpt) canvas.setViewportTransform(currentVpt);
			rect.visible = true;
			canvas.renderAll();
			return null;
		}
	}, [canvasRef]);

	// Create inpainting mask (white = edit, black = keep)
	const createInpaintingMask = useCallback((): string | null => {
		const canvas = canvasRef.current;
		const rect = regionRectRef.current;
		if (!canvas || !rect) return null;

		const left = rect.left || 0;
		const top = rect.top || 0;
		const width = (rect.width || 0) * (rect.scaleX || 1);
		const height = (rect.height || 0) * (rect.scaleY || 1);

		const maskCanvas = document.createElement('canvas');
		maskCanvas.width = CANVAS_WIDTH;
		maskCanvas.height = CANVAS_HEIGHT;
		const maskCtx = maskCanvas.getContext('2d');
		if (!maskCtx) return null;

		maskCtx.fillStyle = '#000000';
		maskCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
		maskCtx.fillStyle = '#ffffff';
		maskCtx.fillRect(left, top, width, height);

		return maskCanvas.toDataURL('image/png');
	}, [canvasRef]);

	// Capture full canvas without region rect and without zoom
	const captureFullCanvas = useCallback((): string | null => {
		const canvas = canvasRef.current;
		const rect = regionRectRef.current;
		if (!canvas) return null;

		const currentVpt = canvas.viewportTransform
			? [...canvas.viewportTransform]
			: null;

		if (rect) rect.visible = false;
		canvas.discardActiveObject();
		canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
		canvas.renderAll();

		const dataURL = canvas.toDataURL({
			format: 'png',
			multiplier: 1,
			width: CANVAS_WIDTH,
			height: CANVAS_HEIGHT,
		});

		if (currentVpt) canvas.setViewportTransform(currentVpt);
		if (rect) rect.visible = true;
		canvas.renderAll();

		return dataURL;
	}, [canvasRef]);

	// Helper: load AI-edited image as new background
	const loadImageAsBackground = useCallback(
		async (imageBase64: string, scale = 0.95) => {
			const canvas = canvasRef.current;
			const fabricModule = fabricModuleRef.current;
			if (!canvas || !fabricModule) throw new Error('Canvas não está pronto.');

			canvas.discardActiveObject();
			canvas.getObjects().forEach((obj: any) => {
				canvas.remove(obj);
			});
			canvas.clear();
			canvas.backgroundColor = '#ffffff';

			const image = await fabricModule.FabricImage.fromURL(imageBase64, {
				crossOrigin: 'anonymous',
			});
			if (!image) throw new Error('Falha ao carregar imagem editada');

			const imgElement = image.getElement?.() || image._element;
			const imgWidth =
				imgElement?.naturalWidth ||
				imgElement?.width ||
				image.width ||
				CANVAS_WIDTH;
			const imgHeight =
				imgElement?.naturalHeight ||
				imgElement?.height ||
				image.height ||
				CANVAS_HEIGHT;

			const imgScale = Math.min(
				(CANVAS_WIDTH * scale) / imgWidth,
				(CANVAS_HEIGHT * scale) / imgHeight,
				1,
			);

			image.set({
				id: BACKGROUND_IMAGE_ID,
				left: CANVAS_WIDTH / 2,
				top: CANVAS_HEIGHT / 2,
				originX: 'center',
				originY: 'center',
				scaleX: imgScale,
				scaleY: imgScale,
				selectable: false,
				evented: false,
				hasControls: false,
				hasBorders: false,
				lockMovementX: true,
				lockMovementY: true,
				lockRotation: true,
				lockScalingX: true,
				lockScalingY: true,
			});

			backgroundImageRef.current = image;
			canvas.add(image);
			canvas.renderAll();
			canvas.requestRenderAll();

			await new Promise((resolve) =>
				requestAnimationFrame(() =>
					requestAnimationFrame(() => {
						canvas.renderAll();
						resolve(null);
					}),
				),
			);
		},
		[canvasRef, fabricModuleRef, backgroundImageRef],
	);

	// AI edit on selected region (inpainting)
	const handleRegionAiEdit = useCallback(
		async (prompt: string) => {
			const canvas = canvasRef.current;
			const rect = regionRectRef.current;

			if (!canvas || !rect) {
				toast.error('Selecione uma região primeiro.');
				return;
			}

			const trimmedPrompt = prompt.trim();
			if (!trimmedPrompt) {
				toast.error('Digite uma instrução para a IA.');
				return;
			}

			setAiLoading(true);

			try {
				const fullImage = captureFullCanvas();
				const mask = createInpaintingMask();

				if (!fullImage || !mask)
					throw new Error('Falha ao capturar imagem ou máscara.');

				const regionInfo = {
					x: Math.round(rect.left),
					y: Math.round(rect.top),
					width: Math.round(rect.width * (rect.scaleX || 1)),
					height: Math.round(rect.height * (rect.scaleY || 1)),
				};

				toast.info('Processando edição da região com IA...');

				const response = await fetch('/api/editor-ai', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						mode: 'edit',
						prompt: regionEdit(trimmedPrompt, regionInfo),
						image: fullImage,
						mask,
						regionInfo,
					}),
				});

				const data = await response.json();
				if (!response.ok) throw new Error(data.error || 'Erro na requisição');
				if (!data.imageBase64 || typeof data.imageBase64 !== 'string') {
					throw new Error('Resposta da IA não contém imagem válida.');
				}

				await loadImageAsBackground(data.imageBase64);
				clearRegionSelection();
				setRegionAiPrompt('');
				saveToHistory();
				toast.success('Região editada com sucesso!');
			} catch (error) {
				console.error('Erro ao editar região:', error);
				toast.error(
					error instanceof Error ? error.message : 'Erro ao editar região.',
				);
			} finally {
				setAiLoading(false);
			}
		},
		[
			canvasRef,
			captureFullCanvas,
			createInpaintingMask,
			clearRegionSelection,
			saveToHistory,
			setAiLoading,
			loadImageAsBackground,
		],
	);

	// Crop to selected region
	const handleCropToRegion = useCallback(async () => {
		const canvas = canvasRef.current;
		const fabricModule = fabricModuleRef.current;
		const rect = regionRectRef.current;

		if (!canvas || !fabricModule || !rect) {
			toast.error('Selecione uma região primeiro.');
			return;
		}

		setIsBusy(true);

		try {
			const regionImage = extractRegionImage();
			if (!regionImage) throw new Error('Falha ao extrair região.');

			canvas.clear();
			canvas.backgroundColor = '#ffffff';

			const image = await fabricModule.FabricImage.fromURL(regionImage, {
				crossOrigin: 'anonymous',
			});
			if (!image) throw new Error('Falha ao carregar imagem recortada');

			const imgElement = image.getElement?.() || image._element;
			const imgWidth =
				imgElement?.naturalWidth || imgElement?.width || image.width || 200;
			const imgHeight =
				imgElement?.naturalHeight || imgElement?.height || image.height || 200;

			const scale = Math.min(
				(CANVAS_WIDTH * 0.9) / imgWidth,
				(CANVAS_HEIGHT * 0.9) / imgHeight,
				1,
			);

			image.set({
				id: BACKGROUND_IMAGE_ID,
				left: CANVAS_WIDTH / 2,
				top: CANVAS_HEIGHT / 2,
				originX: 'center',
				originY: 'center',
				scaleX: scale,
				scaleY: scale,
				selectable: !backgroundLocked,
				evented: !backgroundLocked,
				hasControls: !backgroundLocked,
				hasBorders: !backgroundLocked,
			});

			backgroundImageRef.current = image;
			canvas.add(image);
			canvas.requestRenderAll();

			clearRegionSelection();
			saveToHistory();
			toast.success('Imagem recortada!');
		} catch (error) {
			console.error('Erro ao recortar:', error);
			toast.error('Erro ao recortar região.');
		} finally {
			setIsBusy(false);
		}
	}, [
		canvasRef,
		fabricModuleRef,
		extractRegionImage,
		clearRegionSelection,
		saveToHistory,
		backgroundLocked,
		backgroundImageRef,
		setIsBusy,
	]);

	// Erase region content (fill with color)
	const handleEraseRegion = useCallback(
		async (fillColor: string = '#ffffff') => {
			const canvas = canvasRef.current;
			const fabricModule = fabricModuleRef.current;
			const rect = regionRectRef.current;

			if (!canvas || !fabricModule || !rect) {
				toast.error('Selecione uma região primeiro.');
				return;
			}

			const eraseRect = new fabricModule.Rect({
				left: rect.left,
				top: rect.top,
				width: rect.width * (rect.scaleX || 1),
				height: rect.height * (rect.scaleY || 1),
				fill: fillColor,
				selectable: false,
				evented: false,
			});

			canvas.add(eraseRect);
			canvas.sendObjectToBack(eraseRect);

			if (backgroundImageRef.current) {
				canvas.sendObjectToBack(backgroundImageRef.current);
			}

			clearRegionSelection();
			canvas.requestRenderAll();
			saveToHistory();
			toast.success('Região apagada!');
		},
		[
			canvasRef,
			fabricModuleRef,
			clearRegionSelection,
			saveToHistory,
			backgroundImageRef,
		],
	);

	// Copy region as new layer
	const handleCopyRegionAsLayer = useCallback(async () => {
		const canvas = canvasRef.current;
		const fabricModule = fabricModuleRef.current;
		const rect = regionRectRef.current;

		if (!canvas || !fabricModule || !rect) {
			toast.error('Selecione uma região primeiro.');
			return;
		}

		setIsBusy(true);

		try {
			const regionImage = extractRegionImage();
			if (!regionImage) throw new Error('Falha ao extrair região.');

			const image = await fabricModule.FabricImage.fromURL(regionImage, {
				crossOrigin: 'anonymous',
			});
			if (!image) throw new Error('Falha ao carregar imagem da região');

			image.set({
				left: rect.left + 20,
				top: rect.top + 20,
				selectable: true,
				evented: true,
				hasControls: true,
				hasBorders: true,
			});

			canvas.add(image);
			canvas.setActiveObject(image);
			canvas.requestRenderAll();

			clearRegionSelection();
			setActiveTool('select');
			saveToHistory();
			toast.success('Região copiada como nova camada!');
		} catch (error) {
			console.error('Erro ao copiar região:', error);
			toast.error('Erro ao copiar região.');
		} finally {
			setIsBusy(false);
		}
	}, [
		canvasRef,
		fabricModuleRef,
		extractRegionImage,
		clearRegionSelection,
		saveToHistory,
		setActiveTool,
		setIsBusy,
	]);

	// Extract region, remove background, fill original with AI, add as moveable layer
	const handleExtractAndMove = useCallback(async () => {
		const canvas = canvasRef.current;
		const fabricModule = fabricModuleRef.current;
		const rect = regionRectRef.current;

		if (!canvas || !fabricModule || !rect) {
			toast.error('Selecione uma região primeiro.');
			return;
		}

		const regionWidth = (rect.width || 0) * (rect.scaleX || 1);
		const regionHeight = (rect.height || 0) * (rect.scaleY || 1);

		if (regionWidth < 20 || regionHeight < 20) {
			toast.error('Selecione uma região maior para extrair.');
			return;
		}

		setAiLoading(true);
		setIsBusy(true);

		try {
			const regionLeft = rect.left || 0;
			const regionTop = rect.top || 0;
			const regionAngle = rect.angle || 0;

			// Step 1: Extract region image
			toast.info('Etapa 1/4: Extraindo região selecionada...');
			const regionImage = extractRegionImage();
			if (!regionImage) throw new Error('Falha ao extrair região.');

			// Step 2: Remove background from extracted region
			toast.info('Etapa 2/4: Removendo fundo da região...');
			let extractedImageBase64 = regionImage;

			try {
				const bgResp = await fetch('/api/remove-background', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ image: regionImage }),
				});
				const bgData = await bgResp.json();
				if (bgResp.ok && bgData.imageBase64) {
					extractedImageBase64 = bgData.imageBase64;
				}
			} catch {
				console.warn('Remoção de fundo não disponível, usando imagem original');
			}

			// Step 3: Fill original space with AI (inpainting)
			toast.info('Etapa 3/4: Preenchendo espaço com IA...');
			const fullImage = captureFullCanvas();
			const mask = createInpaintingMask();
			if (!fullImage || !mask)
				throw new Error('Falha ao preparar imagem para preenchimento.');

			const regionInfo = {
				x: Math.round(regionLeft),
				y: Math.round(regionTop),
				width: Math.round(regionWidth),
				height: Math.round(regionHeight),
			};

			const inpaintResp = await fetch('/api/editor-ai', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					mode: 'edit',
					prompt: regionFill(regionInfo),
					image: fullImage,
					mask,
					regionInfo,
				}),
			});

			const inpaintData = await inpaintResp.json();
			if (!inpaintResp.ok)
				throw new Error(inpaintData.error || 'Erro no preenchimento com IA');
			if (!inpaintData.imageBase64)
				throw new Error('Resposta da IA não contém imagem válida.');

			// Step 4: Assemble result
			toast.info('Etapa 4/4: Montando resultado...');
			await loadImageAsBackground(inpaintData.imageBase64);

			// Add extracted region as moveable layer
			const extractedImage = await fabricModule.FabricImage.fromURL(
				extractedImageBase64,
				{
					crossOrigin: 'anonymous',
				},
			);
			if (!extractedImage) throw new Error('Falha ao carregar imagem extraída');

			extractedImage.set({
				left: regionLeft,
				top: regionTop,
				angle: regionAngle,
				originX: 'left',
				originY: 'top',
				selectable: true,
				evented: true,
				hasControls: true,
				hasBorders: true,
			});

			canvas.add(extractedImage);
			canvas.setActiveObject(extractedImage);
			setSelectedObject(extractedImage);
			canvas.renderAll();

			clearRegionSelection();
			setActiveTool('select');
			saveToHistory();
			toast.success('Elemento extraído e movível! Arraste para reposicionar.');
		} catch (error) {
			console.error('Erro ao extrair e mover região:', error);
			toast.error(
				error instanceof Error ? error.message : 'Erro ao extrair região.',
			);
		} finally {
			setAiLoading(false);
			setIsBusy(false);
		}
	}, [
		canvasRef,
		fabricModuleRef,
		extractRegionImage,
		captureFullCanvas,
		createInpaintingMask,
		clearRegionSelection,
		saveToHistory,
		setActiveTool,
		setSelectedObject,
		setAiLoading,
		setIsBusy,
		loadImageAsBackground,
	]);

	// Extract region as duplicate layer (without removing original)
	const handleExtractAndDuplicate = useCallback(async () => {
		const canvas = canvasRef.current;
		const fabricModule = fabricModuleRef.current;
		const rect = regionRectRef.current;

		if (!canvas || !fabricModule || !rect) {
			toast.error('Selecione uma região primeiro.');
			return;
		}

		const regionWidth = (rect.width || 0) * (rect.scaleX || 1);
		const regionHeight = (rect.height || 0) * (rect.scaleY || 1);

		if (regionWidth < 20 || regionHeight < 20) {
			toast.error(
				'Selecione uma região maior para extrair (mínimo 20x20 pixels).',
			);
			return;
		}

		setIsBusy(true);
		toast.info('Iniciando extração...');

		try {
			const regionLeft = rect.left || 0;
			const regionTop = rect.top || 0;
			const regionAngle = rect.angle || 0;

			// Save viewport and hide rect
			const currentVpt = canvas.viewportTransform
				? [...canvas.viewportTransform]
				: null;
			rect.visible = false;
			canvas.discardActiveObject();
			canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
			canvas.renderAll();

			let regionImage: string;
			try {
				regionImage = canvas.toDataURL({
					format: 'png',
					left: regionLeft,
					top: regionTop,
					width: regionWidth,
					height: regionHeight,
					multiplier: 1,
				});
			} catch {
				if (currentVpt) canvas.setViewportTransform(currentVpt);
				rect.visible = true;
				canvas.renderAll();
				throw new Error(
					'Falha ao extrair a região. Tente desenhar uma nova seleção.',
				);
			}

			if (currentVpt) canvas.setViewportTransform(currentVpt);
			rect.visible = true;
			canvas.renderAll();

			if (!regionImage || regionImage.length < 100) {
				throw new Error('Imagem extraída está vazia ou inválida.');
			}

			// Try removing background
			toast.info('Removendo fundo...');
			let extractedImageBase64 = regionImage;

			try {
				const bgResp = await fetch('/api/remove-background', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ image: regionImage }),
				});
				if (bgResp.ok) {
					const bgData = await bgResp.json();
					if (bgData.imageBase64) extractedImageBase64 = bgData.imageBase64;
				}
			} catch {
				console.warn(
					'Erro na remoção de fundo, continuando com imagem original',
				);
			}

			// Create fabric image
			toast.info('Criando camada duplicada...');
			const extractedImage = await fabricModule.FabricImage.fromURL(
				extractedImageBase64,
				{
					crossOrigin: 'anonymous',
				},
			);
			if (!extractedImage)
				throw new Error('Falha ao criar imagem a partir dos dados extraídos.');

			extractedImage.set({
				left: regionLeft + 40,
				top: regionTop + 40,
				angle: regionAngle,
				originX: 'left',
				originY: 'top',
				selectable: true,
				evented: true,
				hasControls: true,
				hasBorders: true,
			});

			// Clean up region selection
			if (regionRectRef.current) {
				canvas.remove(regionRectRef.current);
				regionRectRef.current = null;
			}
			setSelectedRegion(null);
			setIsDrawingRegion(false);
			regionStartRef.current = null;

			canvas.add(extractedImage);
			canvas.setActiveObject(extractedImage);
			setSelectedObject(extractedImage);
			canvas.renderAll();

			setActiveTool('select');
			saveToHistory();
			toast.success('Elemento duplicado! Arraste para posicionar.');
		} catch (error) {
			console.error('Erro ao extrair e duplicar região:', error);
			toast.error(
				error instanceof Error ? error.message : 'Erro ao duplicar região.',
			);

			if (rect) {
				rect.visible = true;
				canvas.renderAll();
			}
		} finally {
			setIsBusy(false);
		}
	}, [
		canvasRef,
		fabricModuleRef,
		saveToHistory,
		setSelectedObject,
		setActiveTool,
		setIsBusy,
	]);

	return {
		selectedRegion,
		setSelectedRegion,
		isDrawingRegion,
		setIsDrawingRegion,
		regionAiPrompt,
		setRegionAiPrompt,
		regionRectRef,
		regionStartRef,
		clearRegionSelection,
		createRegionRect,
		handleRegionMouseDown,
		handleRegionMouseMove,
		handleRegionMouseUp,
		extractRegionImage,
		createInpaintingMask,
		captureFullCanvas,
		handleRegionAiEdit,
		handleCropToRegion,
		handleEraseRegion,
		handleCopyRegionAsLayer,
		handleExtractAndMove,
		handleExtractAndDuplicate,
	};
}
