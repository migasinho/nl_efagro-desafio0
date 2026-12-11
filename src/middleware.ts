import { type NextRequest, NextResponse } from 'next/server';
import { decrypt } from '@/lib/auth';

// Prefixos de páginas públicas — qualquer rota FORA dessa lista exige sessão.
// Fail-closed: na dúvida, protege.
const PUBLIC_PREFIXES = [
	'/login',
	'/orcamento',
	'/shop',
	'/produto',
	'/carrinho',
	'/obrigado',
	'/cancelado',
	'/retorno',
	'/contrato-publico',
	'/promo-link',
	'/global-promo-link',
	'/payment-link',
	'/ecommerce/connected',
];

// Rota raiz tem comportamento especial: é a loja para não-logados e
// redireciona logados para /dashboard.
function isPublicPath(path: string): boolean {
	if (path === '/') return true;
	return PUBLIC_PREFIXES.some(
		(prefix) => path === prefix || path.startsWith(`${prefix}/`),
	);
}

// === MODO COURSE-ONLY ===
// Quando NEXT_PUBLIC_TENANT_MODE=course_only, o tenant não tem DB local
// (só acessa Profissão Laser pela rota /curso). Bloqueia todo o resto.
const COURSE_ONLY_ALLOWED_REGEX = [
	/^\/curso(\/.*)?$/,
	/^\/_next\//,
	/^\/favicon\.ico$/,
	/^\/images\//,
	/^\/manifest\.json$/,
];

// === PERFIL CONTADOR ===
// O contador só usa a área /contador e um conjunto fechado de APIs fiscais.
// As rotas /api/* não passam por sessão no middleware para os demais cargos;
// aqui só agimos quando o cookie é de um contador.
const CONTADOR_API_ALLOWED = [
	/^\/api\/contador(\/.*)?$/,
	/^\/api\/gerencia-system\/fiscal\/(nfes-emitidas|dados-empresa|configuracao|padroes|empresas-enotas|contador|exportar)(\/.*)?$/,
	/^\/api\/auth\/logout$/,
	/^\/api\/session\/check$/,
	/^\/api\/users\/change-password$/,
	/^\/api\/company-logo$/,
];

function isContadorCargo(cargo: string | undefined | null): boolean {
	return (cargo ?? '').toLowerCase() === 'contador';
}

function isCourseOnly(): boolean {
	return process.env.NEXT_PUBLIC_TENANT_MODE === 'course_only';
}

export default async function middleware(req: NextRequest) {
	const path = req.nextUrl.pathname;

	// APIs: só o perfil contador é restringido aqui (cada rota ainda se protege).
	if (path.startsWith('/api/')) {
		const apiCookie = req.cookies.get('session')?.value;
		if (!apiCookie || isCourseOnly()) return NextResponse.next();
		const apiSession = await decrypt(apiCookie);
		if (
			isContadorCargo(apiSession?.cargo) &&
			!CONTADOR_API_ALLOWED.some((re) => re.test(path))
		) {
			return NextResponse.json({ error: 'Acesso negado' }, { status: 403 });
		}
		return NextResponse.next();
	}

	// Em modo course_only: tudo que não é /curso/* vai pra /curso (login do curso)
	if (isCourseOnly()) {
		if (COURSE_ONLY_ALLOWED_REGEX.some((re) => re.test(path))) {
			return NextResponse.next();
		}
		return NextResponse.redirect(new URL('/curso', req.nextUrl));
	}

	// === modo full (legado, inalterado) ===
	const cookie = req.cookies.get('session')?.value;
	const session = await decrypt(cookie);
	const isLoggedIn = !!session?.userId;

	const contador = isLoggedIn && isContadorCargo(session?.cargo);

	// Usuários logados acessando login ou raiz vão para a sua área
	if (isLoggedIn && (path === '/login' || path === '/')) {
		return NextResponse.redirect(
			new URL(contador ? '/contador' : '/dashboard', req.nextUrl),
		);
	}

	// Contador fica confinado a /contador; os demais não entram nela
	if (contador && !isPublicPath(path) && !path.startsWith('/contador')) {
		return NextResponse.redirect(new URL('/contador', req.nextUrl));
	}
	if (isLoggedIn && !contador && path.startsWith('/contador')) {
		return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
	}

	// Rotas públicas (incluindo raiz) liberadas para anônimos
	if (isPublicPath(path)) {
		return NextResponse.next();
	}

	// Tudo mais exige sessão válida
	if (!isLoggedIn) {
		const loginUrl = new URL('/login', req.nextUrl);
		loginUrl.searchParams.set('redirect', path);
		return NextResponse.redirect(loginUrl);
	}

	return NextResponse.next();
}

export const config = {
	matcher: [
		'/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)',
	],
};
