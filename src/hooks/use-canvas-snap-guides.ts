'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
	BACKGROUND_IMAGE_ID,
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	SNAP_THRESHOLD,
} from '@/lib/editor/constants';

export function useCanvasSnapGuides(
	canvasRef: React.RefObject<any>,
	fabricModuleRef: React.RefObject<any>,
	isReady: boolean,
	setSelectedObject?: (obj: any) => void,
) {
	const guideLineHRef = useRef<any>(null);
	const guideLineVRef = useRef<any>(null);

	const createGuideLines = useCallback(() => {
		const canvas = canvasRef.current;
		const fabricModule = fabricModuleRef.current;
		if (!canvas || !fabricModule) return;

		if (!guideLineHRef.current) {
			const lineH = new fabricModule.Line(
				[0, CANVAS_HEIGHT / 2, CANVAS_WIDTH, CANVAS_HEIGHT / 2],
				{
					stroke: '#ec4899',
					strokeWidth: 1.5,
					selectable: false,
					evented: false,
					opacity: 0,
					id: 'guide-line-h',
					excludeFromExport: true,
				},
			);
			canvas.add(lineH);
			guideLineHRef.current = lineH;
		}

		if (!guideLineVRef.current) {
			const lineV = new fabricModule.Line(
				[CANVAS_WIDTH / 2, 0, CANVAS_WIDTH / 2, CANVAS_HEIGHT],
				{
					stroke: '#ec4899',
					strokeWidth: 1.5,
					selectable: false,
					evented: false,
					opacity: 0,
					id: 'guide-line-v',
					excludeFromExport: true,
				},
			);
			canvas.add(lineV);
			guideLineVRef.current = lineV;
		}
	}, [canvasRef, fabricModuleRef]);

	const showGuideLineH = useCallback(
		(show: boolean) => {
			const canvas = canvasRef.current;
			if (!guideLineHRef.current || !canvas) return;
			guideLineHRef.current.set({ opacity: show ? 1 : 0 });
			if (show) canvas.bringObjectToFront(guideLineHRef.current);
			canvas.requestRenderAll();
		},
		[canvasRef],
	);

	const showGuideLineV = useCallback(
		(show: boolean) => {
			const canvas = canvasRef.current;
			if (!guideLineVRef.current || !canvas) return;
			guideLineVRef.current.set({ opacity: show ? 1 : 0 });
			if (show) canvas.bringObjectToFront(guideLineVRef.current);
			canvas.requestRenderAll();
		},
		[canvasRef],
	);

	const handleObjectMovingWithSnap = useCallback(
		(e: any) => {
			const obj = e.target;
			const canvas = canvasRef.current;
			if (
				!obj ||
				!canvas ||
				obj.id === BACKGROUND_IMAGE_ID ||
				obj.id === 'guide-line-h' ||
				obj.id === 'guide-line-v' ||
				obj.id === 'region-selection'
			)
				return;

			const centerPoint = obj.getCenterPoint();
			const canvasCenterX = CANVAS_WIDTH / 2;
			const canvasCenterY = CANVAS_HEIGHT / 2;

			if (Math.abs(centerPoint.x - canvasCenterX) < SNAP_THRESHOLD) {
				const deltaX = canvasCenterX - centerPoint.x;
				obj.set({ left: (obj.left || 0) + deltaX });
				obj.setCoords();
				showGuideLineV(true);
			} else {
				showGuideLineV(false);
			}

			if (Math.abs(centerPoint.y - canvasCenterY) < SNAP_THRESHOLD) {
				const deltaY = canvasCenterY - centerPoint.y;
				obj.set({ top: (obj.top || 0) + deltaY });
				obj.setCoords();
				showGuideLineH(true);
			} else {
				showGuideLineH(false);
			}

			if (obj.id !== BACKGROUND_IMAGE_ID && setSelectedObject) {
				setSelectedObject(obj);
			}
		},
		[canvasRef, showGuideLineH, showGuideLineV, setSelectedObject],
	);

	const hideAllGuides = useCallback(() => {
		showGuideLineH(false);
		showGuideLineV(false);
	}, [showGuideLineH, showGuideLineV]);

	// Setup listeners
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || !isReady) return;

		createGuideLines();

		const onMoving = (e: any) => handleObjectMovingWithSnap(e);
		const onModified = () => hideAllGuides();
		const onMouseUp = () => hideAllGuides();

		canvas.on('object:moving', onMoving);
		canvas.on('object:modified', onModified);
		canvas.on('mouse:up', onMouseUp);

		return () => {
			canvas.off('object:moving', onMoving);
			canvas.off('object:modified', onModified);
			canvas.off('mouse:up', onMouseUp);
		};
	}, [
		canvasRef,
		isReady,
		createGuideLines,
		handleObjectMovingWithSnap,
		hideAllGuides,
	]);

	return { hideAllGuides };
}
