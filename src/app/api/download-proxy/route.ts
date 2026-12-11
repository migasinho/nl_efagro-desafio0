import { type NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
	const auth = await requireApiSession();
	if (auth instanceof NextResponse) return auth;

	const url = req.nextUrl.searchParams.get('url');
	const name = req.nextUrl.searchParams.get('name') ?? 'download';

	if (!url) {
		return NextResponse.json({ error: 'Missing url param' }, { status: 400 });
	}

	try {
		const res = await fetch(url);
		if (!res.ok) {
			return NextResponse.json(
				{ error: 'Failed to fetch file' },
				{ status: res.status },
			);
		}

		const blob = await res.blob();
		const headers = new Headers();
		headers.set(
			'Content-Type',
			res.headers.get('Content-Type') ?? 'application/octet-stream',
		);
		headers.set(
			'Content-Disposition',
			`attachment; filename="${encodeURIComponent(name)}"`,
		);

		return new NextResponse(blob, { headers });
	} catch {
		return NextResponse.json(
			{ error: 'Failed to download file' },
			{ status: 500 },
		);
	}
}
