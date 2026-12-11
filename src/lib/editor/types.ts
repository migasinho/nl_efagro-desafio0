export type Tool = 'select' | 'region-select' | 'text' | 'brush' | 'ai';

export interface SelectedRegion {
	x: number;
	y: number;
	width: number;
	height: number;
	rect?: any;
}

export interface EditorCanvaProps {
	initialImageUrl?: string;
	onClose?: () => void;
	onSave?: (imageData: string) => void;
}

export interface HistoryState {
	json: string;
}

export interface TutorialStep {
	id: string;
	title: string;
	description: string;
	icon: any;
	highlight?: string;
	position: 'center' | 'left' | 'right' | 'top' | 'bottom';
	tips?: string[];
	requiredAction?:
		| 'upload-bg'
		| 'upload-layer'
		| 'select-region'
		| 'add-text'
		| 'use-ai'
		| 'none';
}

export interface TextSettings {
	content: string;
	fontFamily: string;
	fontSize: number;
	fill: string;
}
