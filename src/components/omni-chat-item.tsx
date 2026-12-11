'use client';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Bot, Pin } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { cn, getLeadStepColor } from '@/lib/utils';

interface OmniChatItemProps {
	chat: {
		id: string;
		lastMessage: string | null;
		lastMessageTime: string | Date | null;
		unreadCount: number;
		assignedTo: string | null;
		isPinned: boolean;
		lead_step?: string | null;
		contact: {
			id: string;
			name: string | null;
			pushName: string | null;
			profilePicUrl: string | null;
		};
		user?: {
			id: string;
			nome: string;
		} | null;
	};
	isSelected: boolean;
	onClick: () => void;
}

export function OmniChatItem({ chat, isSelected, onClick }: OmniChatItemProps) {
	const [imageError, setImageError] = useState(false);
	const displayName = chat.contact.name || chat.contact.pushName || 'Sem nome';
	const phoneNumber = chat.contact.id.split('@')[0];
	const hasUnread = chat.unreadCount > 0;

	const formatDate = (date: string | Date | null) => {
		if (!date) return '';
		const d = new Date(date);
		const now = new Date();
		const diffDays = Math.floor(
			(now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24),
		);

		if (diffDays === 0) return format(d, 'HH:mm');
		if (diffDays === 1) return 'Ontem';
		if (diffDays < 7) return format(d, 'EEEE', { locale: ptBR });
		return format(d, 'dd/MM/yyyy');
	};

	return (
		<div
			className={cn(
				'group relative px-3 py-3 cursor-pointer transition-all duration-200',
				isSelected
					? 'bg-emerald-50/80 dark:bg-emerald-900/15 border-l-[3px] border-emerald-500'
					: 'border-l-[3px] border-transparent hover:bg-gray-50/80 dark:hover:bg-gray-800/50',
			)}
			onClick={onClick}
		>
			<div className="flex items-start gap-3">
				{/* Avatar */}
				<div className="relative shrink-0">
					{chat.contact.profilePicUrl && !imageError ? (
						<Image
							src={chat.contact.profilePicUrl}
							alt={displayName}
							width={44}
							height={44}
							className="w-11 h-11 rounded-full object-cover ring-2 ring-white dark:ring-gray-900"
							onError={() => setImageError(true)}
							unoptimized={chat.contact.profilePicUrl?.includes('whatsapp.net')}
						/>
					) : (
						<div
							className={cn(
								'w-11 h-11 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-gray-900',
								chat.assignedTo === 'Agente IA'
									? 'bg-gradient-to-br from-emerald-500 to-lime-600'
									: 'bg-gradient-to-br from-emerald-400 to-lime-500',
							)}
						>
							{chat.assignedTo === 'Agente IA' ? (
								<Bot className="w-5 h-5 text-white" />
							) : (
								<span className="text-white font-bold text-sm">
									{displayName.charAt(0).toUpperCase()}
								</span>
							)}
						</div>
					)}
				</div>

				{/* Content */}
				<div className="flex-1 min-w-0">
					{/* Nome + Badge + Hora */}
					<div className="flex items-center justify-between gap-1 mb-0.5">
						<div className="flex items-center gap-1.5 min-w-0 flex-1">
							{chat.isPinned && (
								<Pin className="w-3 h-3 text-gray-400 dark:text-gray-500 shrink-0 -rotate-45" />
							)}
							<span
								className={cn(
									'text-sm font-semibold truncate',
									hasUnread
										? 'text-gray-900 dark:text-gray-100'
										: 'text-gray-700 dark:text-gray-300',
								)}
							>
								{displayName}
							</span>
							{chat.assignedTo === 'Agente IA' ? (
								<span className="shrink-0 inline-flex items-center gap-0.5 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[9px] px-1.5 py-0.5 rounded-md font-semibold">
									<Bot className="w-2.5 h-2.5" />
									IA
								</span>
							) : chat.user?.nome || chat.assignedTo ? (
								<span className="shrink-0 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[9px] px-1.5 py-0.5 rounded-md font-medium truncate max-w-[60px]">
									{chat.user?.nome || chat.assignedTo}
								</span>
							) : null}
						</div>
						<span
							className={cn(
								'text-[11px] whitespace-nowrap shrink-0 ml-1',
								hasUnread
									? 'text-emerald-600 dark:text-emerald-400 font-semibold'
									: 'text-gray-400 dark:text-gray-500',
							)}
						>
							{formatDate(chat.lastMessageTime)}
						</span>
					</div>

					{/* Mensagem + Unread badge */}
					<div className="flex items-end justify-between gap-2">
						<div className="flex-1 min-w-0">
							<p
								className={cn(
									'text-xs line-clamp-1',
									hasUnread
										? 'text-gray-700 dark:text-gray-300 font-medium'
										: 'text-gray-500 dark:text-gray-400',
								)}
							>
								{chat.lastMessage || 'Sem mensagens'}
							</p>
							{/* Lead step + phone */}
							<div className="flex items-center gap-1.5 mt-1">
								<span className="text-[10px] text-gray-400 dark:text-gray-500">
									{phoneNumber}
								</span>
								{chat.lead_step && (
									<span
										className={`${getLeadStepColor(chat.lead_step)} text-[9px] px-1 py-0.5 rounded font-medium`}
										title={chat.lead_step}
									>
										{chat.lead_step}
									</span>
								)}
							</div>
						</div>
						{hasUnread && (
							<span className="shrink-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-1.5 text-[10px] font-bold text-white animate-omni-badge-pop shadow-sm shadow-red-500/30">
								{chat.unreadCount > 9 ? '9+' : chat.unreadCount}
							</span>
						)}
					</div>
				</div>
			</div>

			{/* Separador sutil */}
			<div className="absolute bottom-0 left-16 right-3 h-px bg-gray-100 dark:bg-gray-800/60" />
		</div>
	);
}
