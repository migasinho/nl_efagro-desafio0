'use client';

import { format } from 'date-fns';
import {
	Check,
	CheckCheck,
	Clock,
	Download,
	ExternalLink,
	FileText,
	Image as ImageIcon,
	Play,
	Volume2,
} from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface OmniMessageItemProps {
	message: {
		id: string;
		messageId?: string | null;
		sender: string;
		content: string | null;
		mediaUrl: string | null;
		mediaType: string | null;
		fileName: string | null;
		caption: string | null;
		status: string;
		isFromMe: boolean;
		timestamp: string | Date;
	};
}

export function OmniMessageItem({ message }: OmniMessageItemProps) {
	const [imageError, setImageError] = useState(false);
	const [_isPlaying, setIsPlaying] = useState(false);
	const [mediaData, setMediaData] = useState<string | null>(null);
	const [loadingMedia, setLoadingMedia] = useState(false);

	// Carregar audios e documentos automaticamente ao montar
	useEffect(() => {
		if (
			(message.mediaType === 'audio' || message.mediaType === 'document') &&
			message.messageId &&
			!mediaData &&
			!loadingMedia
		) {
			loadMedia();
		}
	}, [
		message.mediaType,
		message.messageId,
		loadMedia,
		loadingMedia,
		mediaData,
	]);

	const getStatusIcon = () => {
		if (!message.isFromMe) return null;

		switch (message.status) {
			case 'PENDING':
				return <Clock className="h-3 w-3 opacity-50" />;
			case 'SENT':
			case 'DELIVERED':
				return <Check className="h-3 w-3 opacity-60" />;
			case 'READ':
				return <CheckCheck className="h-3 w-3 text-blue-400" />;
			default:
				return <Check className="h-3 w-3 opacity-60" />;
		}
	};

	// Verificar se a midia ja esta salva localmente
	useEffect(() => {
		if (
			message.mediaUrl &&
			(message.mediaUrl.startsWith('/uploads/omni/') ||
				message.mediaUrl.startsWith('http'))
		) {
			setMediaData(message.mediaUrl);
		}
	}, [message.mediaUrl]);

	// Carregar midia descriptografada da ZAPI (fallback)
	async function loadMedia() {
		if (!message.messageId || loadingMedia || mediaData) return;

		if (
			message.mediaUrl &&
			(message.mediaUrl.startsWith('/uploads/omni/') ||
				message.mediaUrl.startsWith('http'))
		) {
			setMediaData(message.mediaUrl);
			return;
		}

		setLoadingMedia(true);
		try {
			const response = await fetch(`/api/omni/media/${message.messageId}`, {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setMediaData(`data:${data.mediaType};base64,${data.base64}`);
			} else {
				setImageError(true);
			}
		} catch (_error) {
			setImageError(true);
		} finally {
			setLoadingMedia(false);
		}
	}

	const renderMedia = () => {
		switch (message.mediaType) {
			case 'image':
				return (
					<div className="relative w-full max-w-xs md:max-w-sm rounded-xl overflow-hidden mb-1.5">
						{loadingMedia ? (
							<div className="w-full h-44 bg-gray-100 dark:bg-gray-800 flex items-center justify-center rounded-xl">
								<div className="text-center">
									<ImageIcon className="w-7 h-7 text-gray-400 animate-pulse mx-auto mb-1" />
									<p className="text-[10px] text-gray-400">Carregando...</p>
								</div>
							</div>
						) : mediaData ? (
							<Image
								src={mediaData}
								alt={message.caption || 'Imagem'}
								width={400}
								height={400}
								className="w-full h-auto rounded-xl object-cover"
								unoptimized={mediaData.startsWith('data:')}
							/>
						) : imageError ? (
							<div className="w-full p-6 bg-gray-100 dark:bg-gray-800 rounded-xl flex flex-col items-center justify-center">
								<ImageIcon className="w-10 h-10 text-gray-300 mb-1.5" />
								<p className="text-[10px] text-gray-400 mb-2">Indisponível</p>
								<Button
									size="sm"
									variant="outline"
									onClick={loadMedia}
									className="h-7 text-xs rounded-lg"
								>
									Tentar novamente
								</Button>
							</div>
						) : (
							<div
								className="w-full h-44 bg-gray-100 dark:bg-gray-800 flex items-center justify-center cursor-pointer hover:bg-gray-200/80 dark:hover:bg-gray-700/80 transition-colors rounded-xl"
								onClick={loadMedia}
							>
								<div className="text-center">
									<ImageIcon className="w-10 h-10 text-gray-300 mx-auto mb-1" />
									<p className="text-xs text-gray-500 dark:text-gray-400">
										Toque para carregar
									</p>
								</div>
							</div>
						)}
					</div>
				);

			case 'video':
				return (
					<div className="w-full max-w-xs md:max-w-md mb-1.5 rounded-xl overflow-hidden">
						{mediaData ? (
							<video
								src={mediaData}
								controls
								className="w-full rounded-xl bg-black"
								preload="metadata"
							>
								<source src={mediaData} type="video/mp4" />
								Seu navegador não suporta vídeo.
							</video>
						) : (
							<div
								className="w-full h-44 bg-gray-900 flex items-center justify-center cursor-pointer hover:bg-gray-800 transition-colors rounded-xl"
								onClick={loadMedia}
							>
								<div className="text-center text-white">
									<div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-2">
										<Play className="w-6 h-6 ml-0.5" />
									</div>
									<p className="text-xs opacity-80">
										{loadingMedia ? 'Carregando...' : 'Toque para carregar'}
									</p>
								</div>
							</div>
						)}
					</div>
				);

			case 'audio':
				return (
					<div className="w-full max-w-[240px] md:max-w-xs mb-1.5">
						{mediaData ? (
							<div className="flex items-center gap-2.5 p-2.5 bg-gray-50/80 dark:bg-gray-800/50 rounded-xl">
								<div
									className={cn(
										'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
										message.isFromMe
											? 'bg-white/20'
											: 'bg-emerald-100 dark:bg-emerald-900/40',
									)}
								>
									<Volume2
										className={cn(
											'w-4 h-4',
											message.isFromMe
												? 'text-white/80'
												: 'text-emerald-600 dark:text-emerald-400',
										)}
									/>
								</div>
								<audio
									src={mediaData}
									controls
									className="flex-1 h-8"
									preload="metadata"
									onPlay={() => setIsPlaying(true)}
									onPause={() => setIsPlaying(false)}
									onEnded={() => setIsPlaying(false)}
								/>
							</div>
						) : (
							<div
								className="flex items-center gap-2.5 p-2.5 bg-gray-50/80 dark:bg-gray-800/50 rounded-xl cursor-pointer hover:bg-gray-100/80 dark:hover:bg-gray-700/50 transition-colors"
								onClick={loadMedia}
							>
								<div
									className={cn(
										'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
										message.isFromMe
											? 'bg-white/20'
											: 'bg-emerald-100 dark:bg-emerald-900/40',
									)}
								>
									<Volume2
										className={cn(
											'w-4 h-4',
											message.isFromMe
												? 'text-white/80'
												: 'text-emerald-600 dark:text-emerald-400',
										)}
									/>
								</div>
								<p className="text-xs">
									{loadingMedia ? 'Carregando...' : 'Toque para carregar'}
								</p>
							</div>
						)}
					</div>
				);

			case 'document': {
				const isPdf = message.fileName?.toLowerCase().endsWith('.pdf') ?? false;
				const downloadUrl = message.messageId
					? `/api/omni/media/${message.messageId}/download`
					: mediaData;

				return (
					<div className="mb-1.5 max-w-xs md:max-w-md">
						{loadingMedia ? (
							<div className="flex items-center gap-3 p-3 bg-gray-50/80 dark:bg-gray-800/50 rounded-xl">
								<div
									className={cn(
										'p-2.5 rounded-lg shrink-0',
										message.isFromMe
											? 'bg-white/20'
											: 'bg-gray-200 dark:bg-gray-700',
									)}
								>
									<FileText
										className={cn(
											'w-5 h-5',
											message.isFromMe
												? 'text-white/80'
												: 'text-gray-600 dark:text-gray-400',
										)}
									/>
								</div>
								<div className="flex-1 min-w-0">
									<p className="text-sm font-medium truncate">
										{message.fileName || 'Documento'}
									</p>
									<p className="text-[10px] text-gray-400">Baixando...</p>
								</div>
							</div>
						) : mediaData && isPdf ? (
							<div className="rounded-xl overflow-hidden border border-gray-200/50 dark:border-gray-700/50 bg-white dark:bg-gray-900">
								<iframe
									src={mediaData}
									title={message.fileName || 'PDF'}
									className="w-full h-[350px] border-0"
								/>
								<div className="flex items-center justify-between gap-2 p-2 border-t border-gray-200/50 dark:border-gray-700/50 bg-gray-50/80 dark:bg-gray-800/80">
									<p className="text-xs font-medium truncate flex-1 min-w-0">
										{message.fileName || 'Documento'}
									</p>
									<div className="flex gap-1 shrink-0">
										<Button
											size="sm"
											variant="ghost"
											asChild
											className="h-7 rounded-lg"
										>
											<a
												href={mediaData}
												target="_blank"
												rel="noopener noreferrer"
												className="flex items-center gap-1 text-xs"
											>
												<ExternalLink className="w-3.5 h-3.5" />
												Abrir
											</a>
										</Button>
										{downloadUrl && (
											<Button
												size="sm"
												variant="ghost"
												asChild
												className="h-7 rounded-lg"
											>
												<a
													href={downloadUrl}
													download={message.fileName || 'documento'}
													className="flex items-center gap-1 text-xs"
												>
													<Download className="w-3.5 h-3.5" />
												</a>
											</Button>
										)}
									</div>
								</div>
							</div>
						) : (
							<div
								className={cn(
									'flex items-center gap-3 p-3 bg-gray-50/80 dark:bg-gray-800/50 rounded-xl transition-colors',
									!mediaData &&
										'cursor-pointer hover:bg-gray-100/80 dark:hover:bg-gray-700/50',
								)}
								onClick={!mediaData ? loadMedia : undefined}
							>
								<div
									className={cn(
										'p-2.5 rounded-lg shrink-0',
										message.isFromMe
											? 'bg-white/20'
											: 'bg-gray-200 dark:bg-gray-700',
									)}
								>
									<FileText
										className={cn(
											'w-5 h-5',
											message.isFromMe
												? 'text-white/80'
												: 'text-gray-600 dark:text-gray-400',
										)}
									/>
								</div>
								<div className="flex-1 min-w-0">
									<p className="text-sm font-medium truncate">
										{message.fileName || 'Documento'}
									</p>
									<p className="text-[10px] text-gray-400">
										{loadingMedia
											? 'Baixando...'
											: mediaData
												? 'Clique para baixar'
												: 'Toque para carregar'}
									</p>
								</div>
								{downloadUrl && (
									<Button
										size="sm"
										variant="ghost"
										asChild
										className="shrink-0 h-8 w-8 p-0 rounded-lg"
									>
										<a
											href={downloadUrl}
											download={message.fileName || 'documento'}
											onClick={(e) => e.stopPropagation()}
										>
											<Download className="w-4 h-4" />
										</a>
									</Button>
								)}
							</div>
						)}
					</div>
				);
			}

			case 'sticker':
				return (
					<div className="relative w-36 h-36 mb-1.5">
						{loadingMedia ? (
							<div className="w-full h-full flex items-center justify-center">
								<ImageIcon className="w-7 h-7 text-gray-400 animate-pulse" />
							</div>
						) : mediaData ? (
							<Image
								src={mediaData}
								alt="Sticker"
								width={144}
								height={144}
								className="w-full h-full object-contain"
								unoptimized={mediaData.startsWith('data:')}
							/>
						) : (
							<div
								className="w-full h-full bg-gray-100/50 dark:bg-gray-800/50 flex items-center justify-center cursor-pointer hover:bg-gray-200/50 dark:hover:bg-gray-700/50 transition-colors rounded-xl"
								onClick={loadMedia}
							>
								<div className="text-center">
									<ImageIcon className="w-10 h-10 text-gray-300 mx-auto mb-1" />
									<p className="text-[10px] text-gray-400">
										Toque para carregar
									</p>
								</div>
							</div>
						)}
					</div>
				);

			default:
				return null;
		}
	};

	return (
		<div
			className={`flex ${message.isFromMe ? 'justify-end' : 'justify-start'}`}
		>
			<div
				className={cn(
					'max-w-[85%] md:max-w-[70%]',
					message.mediaType ? 'p-1.5' : 'px-3 py-2',
					message.isFromMe
						? 'bg-gradient-to-br from-emerald-600 to-lime-600 text-white rounded-2xl rounded-tr-sm shadow-md shadow-emerald-500/15'
						: 'bg-white dark:bg-gray-800/90 border border-gray-100 dark:border-gray-700/50 rounded-2xl rounded-tl-sm shadow-sm',
				)}
			>
				{!message.isFromMe && message.sender !== 'Agente IA' && (
					<p
						className={cn(
							'text-[10px] font-semibold mb-0.5',
							message.mediaType ? 'px-1.5 pt-1' : '',
							'text-emerald-600 dark:text-emerald-400',
						)}
					>
						{message.sender}
					</p>
				)}

				{renderMedia()}

				{message.content && !message.content.startsWith('[') && (
					<p
						className={cn(
							'text-[13px] leading-relaxed whitespace-pre-wrap break-words',
							message.mediaType ? 'px-1.5 pb-0.5' : '',
						)}
					>
						{message.content}
					</p>
				)}

				<div
					className={cn(
						'flex items-center justify-end gap-1 mt-0.5',
						message.mediaType ? 'px-1.5 pb-0.5' : '',
					)}
				>
					<span
						className={cn(
							'text-[10px]',
							message.isFromMe ? 'opacity-60' : 'text-gray-400',
						)}
					>
						{format(new Date(message.timestamp), 'HH:mm')}
					</span>
					{getStatusIcon()}
				</div>
			</div>
		</div>
	);
}
