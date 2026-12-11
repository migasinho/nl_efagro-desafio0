'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@/lib/editor/constants';
import type { Tool } from '@/lib/editor/types';

export function useCanvasZoomPan(
	canvasRef: React.RefObject<any>,
	fabricModuleRef: React.RefObject<any>,
	containerRef: React.RefObject<HTMLDivElement | null>,
	activeTool: Tool,
	isDrawingRegion: boolean,
) {
	const [zoom, setZoom] = useState(100);
	const [isPanning, setIsPanning] = useState(false);
	const [spacePressed, setSpacePressed] = useState(false);
	const lastPanPositionRef = useRef<{ x: number; y: number } | null>(null);

	const handleZoom = useCallback(
		(delta: number, point?: { x: number; y: number }) => {
			const canvas = canvasRef.current;
			const fabricModule = fabricModuleRef.current;
			if (!canvas || !fabricModule) return;

			const newZoom = Math.max(10, Math.min(500, zoom + delta));
			setZoom(newZoom);

			if (point) {
				canvas.zoomToPoint(
					new fabricModule.Point(point.x, point.y),
					newZoom / 100,
				);
			} else {
				const center = canvas.getCenter();
				canvas.zoomToPoint(
					new fabricModule.Point(center.left, center.top),
					newZoom / 100,
				);
			}
			canvas.requestRenderAll();
		},
		[canvasRef, fabricModuleRef, zoom],
	);

	const handleWheelZoom = useCallback(
		(event: WheelEvent) => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			event.preventDefault();
			event.stopPropagation();
			const delta = event.deltaY > 0 ? -5 : 5;
			const pointer = canvas.getViewportPoint(event);
			handleZoom(delta, { x: pointer.x, y: pointer.y });
		},
		[canvasRef, handleZoom],
	);

	const handleResetView = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		setZoom(100);
		canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
		canvas.requestRenderAll();
	}, [canvasRef]);

	const handleFitToScreen = useCallback(() => {
		const canvas = canvasRef.current;
		const container = containerRef.current?.parentElement;
		if (!canvas || !container) return;

		const containerWidth = container.clientWidth - 80;
		const containerHeight = container.clientHeight - 80;
		const scaleX = containerWidth / CANVAS_WIDTH;
		const scaleY = containerHeight / CANVAS_HEIGHT;
		const fitZoom = Math.min(scaleX, scaleY, 1) * 100;
		const roundedZoom = Math.round(fitZoom / 5) * 5;
		const newZoom = Math.max(10, Math.min(100, roundedZoom));

		setZoom(newZoom);
		canvas.setViewportTransform([newZoom / 100, 0, 0, newZoom / 100, 0, 0]);
		canvas.requestRenderAll();
	}, [canvasRef, containerRef]);

	const handleZoomTo = useCallback(
		(targetZoom: number) => {
			const canvas = canvasRef.current;
			const fabricModule = fabricModuleRef.current;
			if (!canvas || !fabricModule) return;
			const newZoom = Math.max(10, Math.min(500, targetZoom));
			setZoom(newZoom);
			const center = canvas.getCenter();
			canvas.zoomToPoint(
				new fabricModule.Point(center.left, center.top),
				newZoom / 100,
			);
			canvas.requestRenderAll();
		},
		[canvasRef, fabricModuleRef],
	);

	// Pan handlers
	const handlePanStart = useCallback(
		(event: any) => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			if (activeTool === 'region-select' && !spacePressed) return;
			if (!spacePressed && event.e?.button !== 1) return;

			setIsPanning(true);
			lastPanPositionRef.current = { x: event.e.clientX, y: event.e.clientY };
			canvas.selection = false;
			canvas.defaultCursor = 'grabbing';
			canvas.hoverCursor = 'grabbing';
		},
		[canvasRef, spacePressed, activeTool],
	);

	const handlePanMove = useCallback(
		(event: any) => {
			const canvas = canvasRef.current;
			if (!canvas || !isPanning || !lastPanPositionRef.current) return;
			if (isDrawingRegion) return;

			const vpt = canvas.viewportTransform;
			if (!vpt) return;

			const deltaX = event.e.clientX - lastPanPositionRef.current.x;
			const deltaY = event.e.clientY - lastPanPositionRef.current.y;

			vpt[4] += deltaX;
			vpt[5] += deltaY;

			canvas.setViewportTransform(vpt);
			lastPanPositionRef.current = { x: event.e.clientX, y: event.e.clientY };
			canvas.requestRenderAll();
		},
		[canvasRef, isPanning, isDrawingRegion],
	);

	const handlePanEnd = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas || isDrawingRegion) return;

		setIsPanning(false);
		lastPanPositionRef.current = null;

		if (!spacePressed) {
			canvas.selection = activeTool === 'select';
			canvas.defaultCursor = activeTool === 'select' ? 'default' : 'crosshair';
			canvas.hoverCursor = activeTool === 'select' ? 'move' : 'crosshair';
		}
	}, [canvasRef, spacePressed, activeTool, isDrawingRegion]);

	// Wheel zoom listener
	useEffect(() => {
		const container = containerRef.current?.parentElement;
		if (!container) return;

		const onWheel = (e: WheelEvent) => {
			if (container.contains(e.target as Node)) {
				handleWheelZoom(e);
			}
		};

		container.addEventListener('wheel', onWheel, { passive: false });
		return () => container.removeEventListener('wheel', onWheel);
	}, [containerRef, handleWheelZoom]);

	// Pan listeners
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		canvas.on('mouse:down', handlePanStart);
		canvas.on('mouse:move', handlePanMove);
		canvas.on('mouse:up', handlePanEnd);

		return () => {
			canvas.off('mouse:down', handlePanStart);
			canvas.off('mouse:move', handlePanMove);
			canvas.off('mouse:up', handlePanEnd);
		};
	}, [canvasRef, handlePanStart, handlePanMove, handlePanEnd]);

	// Space key for pan mode
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.code === 'Space' && !e.repeat) {
				const target = e.target as HTMLElement;
				if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
				e.preventDefault();
				setSpacePressed(true);
				const canvas = canvasRef.current;
				if (canvas) {
					canvas.defaultCursor = 'grab';
					canvas.hoverCursor = 'grab';
					canvas.selection = false;
					canvas.discardActiveObject();
					canvas.requestRenderAll();
				}
			}
		};

		const handleKeyUp = (e: KeyboardEvent) => {
			if (e.code === 'Space') {
				setSpacePressed(false);
				setIsPanning(false);
				lastPanPositionRef.current = null;
				const canvas = canvasRef.current;
				if (canvas) {
					if (activeTool === 'select') {
						canvas.defaultCursor = 'default';
						canvas.hoverCursor = 'move';
						canvas.selection = true;
					} else if (activeTool === 'region-select') {
						canvas.defaultCursor = 'crosshair';
						canvas.hoverCursor = 'crosshair';
						canvas.selection = false;
					} else if (activeTool === 'text') {
						canvas.defaultCursor = 'text';
						canvas.hoverCursor = 'text';
						canvas.selection = true;
					} else if (activeTool === 'brush') {
						canvas.defaultCursor = 'crosshair';
						canvas.selection = false;
					}
					canvas.requestRenderAll();
				}
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		window.addEventListener('keyup', handleKeyUp);

		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			window.removeEventListener('keyup', handleKeyUp);
		};
	}, [canvasRef, activeTool]);

	return {
		zoom,
		setZoom,
		isPanning,
		spacePressed,
		handleZoom,
		handleZoomTo,
		handleResetView,
		handleFitToScreen,
		handleWheelZoom,
	};
}
