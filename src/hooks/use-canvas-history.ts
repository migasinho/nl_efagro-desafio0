'use client';

import { useCallback, useRef, useState } from 'react';
import { BACKGROUND_IMAGE_ID } from '@/lib/editor/constants';
import type { HistoryState } from '@/lib/editor/types';

export function useCanvasHistory(canvasRef: React.RefObject<any>) {
	const historyRef = useRef<HistoryState[]>([]);
	const historyIndexRef = useRef(-1);
	const isUndoRedoing = useRef(false);

	const [canUndo, setCanUndo] = useState(false);
	const [canRedo, setCanRedo] = useState(false);

	const updateHistoryUI = useCallback(() => {
		setCanUndo(historyIndexRef.current > 0);
		setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
	}, []);

	const restoreObjectsAfterLoad = useCallback(
		(canvas: any, backgroundImageRef?: React.MutableRefObject<any>) => {
			canvas.getObjects().forEach((obj: any) => {
				if (obj.id === BACKGROUND_IMAGE_ID) {
					if (backgroundImageRef) {
						backgroundImageRef.current = obj;
					}
					obj.selectable = false;
					obj.evented = false;
					obj.hasControls = false;
					obj.hasBorders = false;
					obj.lockMovementX = true;
					obj.lockMovementY = true;
					obj.lockRotation = true;
					obj.lockScalingX = true;
					obj.lockScalingY = true;
					obj.hoverCursor = 'default';
				} else {
					obj.selectable = true;
					obj.evented = true;
					obj.hasControls = true;
					obj.hasBorders = true;
					obj.lockMovementX = false;
					obj.lockMovementY = false;
				}
			});

			canvas.discardActiveObject();
			canvas.requestRenderAll();
		},
		[],
	);

	const saveToHistory = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas || isUndoRedoing.current) return;

		try {
			const json = JSON.stringify(canvas.toJSON());
			if (!json) return;

			const currentHistory = historyRef.current;
			const currentIndex = historyIndexRef.current;

			const newHistory = currentHistory.slice(0, currentIndex + 1);
			newHistory.push({ json });

			if (newHistory.length > 30) {
				newHistory.shift();
			}

			historyRef.current = newHistory;
			historyIndexRef.current = newHistory.length - 1;
			updateHistoryUI();
		} catch (error) {
			console.error('Erro ao salvar historico:', error);
		}
	}, [canvasRef, updateHistoryUI]);

	const initHistory = useCallback(
		(canvas: any) => {
			const initialJson = JSON.stringify(canvas.toJSON());
			historyRef.current = [{ json: initialJson }];
			historyIndexRef.current = 0;
			updateHistoryUI();
		},
		[updateHistoryUI],
	);

	const handleUndo = useCallback(
		async (
			backgroundImageRef?: React.MutableRefObject<any>,
			setSelectedObject?: (obj: any) => void,
		) => {
			const canvas = canvasRef.current;
			const currentIndex = historyIndexRef.current;
			const history = historyRef.current;

			if (!canvas || currentIndex <= 0 || history.length === 0) return;

			const newIndex = currentIndex - 1;
			const state = history[newIndex];
			if (!state?.json) return;

			isUndoRedoing.current = true;

			try {
				canvas.discardActiveObject();
				await canvas.loadFromJSON(state.json);
				restoreObjectsAfterLoad(canvas, backgroundImageRef);
				historyIndexRef.current = newIndex;
				updateHistoryUI();
				setSelectedObject?.(null);
			} catch (error) {
				console.error('Erro ao desfazer:', error);
			} finally {
				isUndoRedoing.current = false;
			}
		},
		[canvasRef, restoreObjectsAfterLoad, updateHistoryUI],
	);

	const handleRedo = useCallback(
		async (
			backgroundImageRef?: React.MutableRefObject<any>,
			setSelectedObject?: (obj: any) => void,
		) => {
			const canvas = canvasRef.current;
			const currentIndex = historyIndexRef.current;
			const history = historyRef.current;

			if (!canvas || currentIndex >= history.length - 1 || history.length === 0)
				return;

			const newIndex = currentIndex + 1;
			const state = history[newIndex];
			if (!state?.json) return;

			isUndoRedoing.current = true;

			try {
				canvas.discardActiveObject();
				await canvas.loadFromJSON(state.json);
				restoreObjectsAfterLoad(canvas, backgroundImageRef);
				historyIndexRef.current = newIndex;
				updateHistoryUI();
				setSelectedObject?.(null);
			} catch (error) {
				console.error('Erro ao refazer:', error);
			} finally {
				isUndoRedoing.current = false;
			}
		},
		[canvasRef, restoreObjectsAfterLoad, updateHistoryUI],
	);

	return {
		canUndo,
		canRedo,
		saveToHistory,
		initHistory,
		handleUndo,
		handleRedo,
		isUndoRedoing,
	};
}
