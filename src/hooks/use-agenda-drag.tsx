'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import type { TarefaAgenda } from '@/lib/agenda-types';

// Alvo de soltar no layout de colunas por dia:
//  - dayIso: dia-calendário (YYYY-MM-DD) da coluna alvo
//  - beforeId: id da tarefa antes da qual inserir, ou null = ao final do dia
export type DropTarget = {
	dayIso: string;
	beforeId: string | null;
};

type DragState =
	| { phase: 'idle' }
	| {
			phase: 'pending';
			tarefa: TarefaAgenda;
			pointerId: number;
			startX: number;
			startY: number;
			originRect: DOMRect;
	  }
	| {
			phase: 'dragging';
			tarefa: TarefaAgenda;
			pointerId: number;
			pointerX: number;
			pointerY: number;
			offsetX: number;
			offsetY: number;
			originRect: DOMRect;
			hoveredTarget: DropTarget | null;
	  };

const DRAG_THRESHOLD_PX = 5;

interface UseAgendaDragOptions {
	onDrop: (tarefa: TarefaAgenda, target: DropTarget) => void;
	enabled?: (tarefa: TarefaAgenda) => boolean;
}

export function useAgendaDrag({ onDrop, enabled }: UseAgendaDragOptions) {
	const [dragState, setDragState] = React.useState<DragState>({
		phase: 'idle',
	});
	const stateRef = React.useRef(dragState);
	stateRef.current = dragState;

	const justDraggedRef = React.useRef(false);
	const onDropRef = React.useRef(onDrop);
	onDropRef.current = onDrop;

	const hitTest = React.useCallback(
		(x: number, y: number): DropTarget | null => {
			if (typeof document === 'undefined') return null;
			const el = document.elementFromPoint(x, y) as HTMLElement | null;
			if (!el) return null;
			// 1. Soltar sobre um chip => inserir antes dele.
			const beforeEl = el.closest<HTMLElement>('[data-drop-before-id]');
			if (beforeEl) {
				const dayIso = beforeEl.dataset.dropDay;
				const beforeId = beforeEl.dataset.dropBeforeId;
				if (dayIso) return { dayIso, beforeId: beforeId ?? null };
			}
			// 2. Soltar sobre a coluna do dia (área vazia) => ao final.
			const dayEl = el.closest<HTMLElement>('[data-drop-day]');
			if (dayEl) {
				const dayIso = dayEl.dataset.dropDay;
				if (dayIso) return { dayIso, beforeId: null };
			}
			return null;
		},
		[],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: intencional — reengancha listeners só quando o drag começa/termina
	React.useEffect(() => {
		if (dragState.phase === 'idle') return;
		const activePointerId = dragState.pointerId;

		const onMove = (e: PointerEvent) => {
			if (e.pointerId !== activePointerId) return;
			const current = stateRef.current;

			if (current.phase === 'pending') {
				const dx = e.clientX - current.startX;
				const dy = e.clientY - current.startY;
				if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
				if (typeof document !== 'undefined') {
					document.body.style.userSelect = 'none';
					document.body.style.cursor = 'grabbing';
				}
				setDragState({
					phase: 'dragging',
					tarefa: current.tarefa,
					pointerId: current.pointerId,
					pointerX: e.clientX,
					pointerY: e.clientY,
					offsetX: current.startX - current.originRect.left,
					offsetY: current.startY - current.originRect.top,
					originRect: current.originRect,
					hoveredTarget: hitTest(e.clientX, e.clientY),
				});
				return;
			}

			if (current.phase === 'dragging') {
				setDragState({
					...current,
					pointerX: e.clientX,
					pointerY: e.clientY,
					hoveredTarget: hitTest(e.clientX, e.clientY),
				});
			}
		};

		const cleanupBody = () => {
			if (typeof document !== 'undefined') {
				document.body.style.userSelect = '';
				document.body.style.cursor = '';
			}
		};

		const onUp = (e: PointerEvent) => {
			if (e.pointerId !== activePointerId) return;
			const current = stateRef.current;
			if (current.phase === 'dragging') {
				justDraggedRef.current = true;
				const finalTarget = hitTest(e.clientX, e.clientY);
				if (finalTarget) {
					try {
						onDropRef.current(current.tarefa, finalTarget);
					} catch (err) {
						console.error('useAgendaDrag: onDrop threw', err);
					}
				}
			}
			cleanupBody();
			setDragState({ phase: 'idle' });
		};

		const onCancel = (e: PointerEvent) => {
			if (e.pointerId !== activePointerId) return;
			cleanupBody();
			setDragState({ phase: 'idle' });
		};

		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				cleanupBody();
				setDragState({ phase: 'idle' });
			}
		};

		document.addEventListener('pointermove', onMove, { passive: true });
		document.addEventListener('pointerup', onUp);
		document.addEventListener('pointercancel', onCancel);
		document.addEventListener('keydown', onKey);

		return () => {
			document.removeEventListener('pointermove', onMove);
			document.removeEventListener('pointerup', onUp);
			document.removeEventListener('pointercancel', onCancel);
			document.removeEventListener('keydown', onKey);
		};
	}, [dragState.phase === 'idle' ? null : dragState.pointerId, hitTest]);

	const getCardDragProps = React.useCallback(
		(
			tarefa: TarefaAgenda,
			extra?: { onClick?: (e: React.MouseEvent) => void },
		) => {
			return {
				onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
					if (enabled && !enabled(tarefa)) return;
					if (e.pointerType === 'mouse' && e.button !== 0) return;
					const target = e.target as HTMLElement;
					const currentTarget = e.currentTarget as HTMLElement;
					const interactive = target.closest(
						'button, a, input, textarea, select, [role="button"], [data-no-drag]',
					);
					if (interactive && interactive !== currentTarget) return;

					const rect = currentTarget.getBoundingClientRect();
					setDragState({
						phase: 'pending',
						tarefa,
						pointerId: e.pointerId,
						startX: e.clientX,
						startY: e.clientY,
						originRect: rect,
					});
				},
				onClick: (e: React.MouseEvent) => {
					if (justDraggedRef.current) {
						e.preventDefault();
						e.stopPropagation();
						justDraggedRef.current = false;
						return;
					}
					extra?.onClick?.(e);
				},
			};
		},
		[enabled],
	);

	const DragGhost = React.useCallback((): React.ReactElement | null => {
		if (dragState.phase !== 'dragging') return null;
		if (typeof document === 'undefined') return null;

		const { pointerX, pointerY, offsetX, offsetY, originRect, tarefa } =
			dragState;

		return createPortal(
			<div
				style={{
					position: 'fixed',
					left: pointerX - offsetX,
					top: pointerY - offsetY,
					width: originRect.width,
					height: originRect.height,
					pointerEvents: 'none',
					zIndex: 9999,
					transform: 'rotate(2deg) scale(1.02)',
					opacity: 0.95,
					boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
					borderRadius: 8,
					background: 'white',
					border: `2px solid ${tarefa.cor}`,
					borderLeft: `5px solid ${tarefa.cor}`,
					overflow: 'hidden',
					willChange: 'transform, left, top',
				}}
			>
				<div className="p-2 text-xs">
					<div className="font-semibold text-gray-900 truncate">
						{tarefa.title}
					</div>
					<div className="text-gray-500">
						{tarefa.startTime}
						{tarefa.endTime ? ` - ${tarefa.endTime}` : ''}
					</div>
				</div>
			</div>,
			document.body,
		);
	}, [dragState]);

	const draggedTarefa = dragState.phase !== 'idle' ? dragState.tarefa : null;
	const hoveredTarget =
		dragState.phase === 'dragging' ? dragState.hoveredTarget : null;
	const isDragging = dragState.phase === 'dragging';

	return {
		draggedTarefa,
		hoveredTarget,
		isDragging,
		getCardDragProps,
		DragGhost,
	};
}
