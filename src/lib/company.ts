/**
 * Nome da empresa exibido na UI quando não há um registro `Company` carregado
 * (ex.: tela de login, que roda antes da sessão existir).
 *
 * Vem de NEXT_PUBLIC_COMPANY_SYSTEM. O `.env` é lido pelo dotenv, que remove
 * aspas ao redor do valor — a UI da Vercel não faz isso, então um valor
 * colado como `"Fraga Legumes"` chegaria aqui com as aspas. Removemos elas
 * para o mesmo valor funcionar nos dois lugares.
 */
const raw = process.env.NEXT_PUBLIC_COMPANY_SYSTEM ?? '';

export const COMPANY_NAME =
	raw.replace(/^["']|["']$/g, '').trim() || 'Fraga Legumes';
