import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	// Suas outras configurações permanecem.
	experimental: {
		// ...
	},
	// Pacotes que usam módulos nativos Node.js
	serverExternalPackages: ['sharp', 'jimp'],
	// DANFE: a logo composta com os dados da empresa lê a fonte e a logo do
	// disco em runtime — sem isto ficam fora do bundle da função na Vercel.
	outputFileTracingIncludes: {
		'/api/faturas/**/*': [
			'./src/assets/fonts/**/*',
			'./public/images/fraga-legumes-icon.png',
		],
		'/api/gerencia-system/fiscal/**/*': [
			'./src/assets/fonts/**/*',
			'./public/images/fraga-legumes-icon.png',
		],
	},
	images: {
		remotePatterns: [
			{
				protocol: 'https',
				hostname: '*.public.blob.vercel-storage.com',
				port: '',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: 'pps.whatsapp.net',
			},
			{
				protocol: 'https',
				hostname: '*.whatsapp.net',
			},
			{
				protocol: 'https',
				hostname: 'mmg.whatsapp.net',
			},
			{
				protocol: 'http',
				hostname: 'localhost',
			},
			{
				protocol: 'https',
				hostname: '*.backblazeb2.com',
				port: '',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: '*.supabase.co',
				port: '',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: 'iframe.mediadelivery.net',
				port: '',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: '*.mediadelivery.net',
				port: '',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: '*.mlstatic.com',
				port: '',
				pathname: '/**',
			},
		],
		// Desabilitar otimização para imagens externas para evitar timeout
		unoptimized: false,
		// Aumentar timeout para imagens
		minimumCacheTTL: 60,
	},
};

export default nextConfig;
