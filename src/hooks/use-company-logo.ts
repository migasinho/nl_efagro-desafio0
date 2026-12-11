import { useCallback, useEffect, useState } from 'react';

interface LogoData {
	logoUrl: string | null;
	logoUrlWhite: string | null;
}

let cachedData: LogoData | null = null;
let fetchPromise: Promise<LogoData> | null = null;
const listeners = new Set<(data: LogoData) => void>();

async function fetchLogo(): Promise<LogoData> {
	const res = await fetch('/api/company-logo');
	if (!res.ok) return { logoUrl: null, logoUrlWhite: null };
	return res.json();
}

function loadLogo(): Promise<LogoData> {
	if (cachedData) return Promise.resolve(cachedData);
	if (!fetchPromise) {
		fetchPromise = fetchLogo()
			.then((data) => {
				cachedData = data;
				fetchPromise = null;
				return data;
			})
			.catch(() => {
				fetchPromise = null;
				return { logoUrl: null, logoUrlWhite: null };
			});
	}
	return fetchPromise;
}

export function useCompanyLogo() {
	const [data, setData] = useState<LogoData>(
		cachedData ?? { logoUrl: null, logoUrlWhite: null },
	);
	const [isLoading, setIsLoading] = useState(!cachedData);

	useEffect(() => {
		listeners.add(setData);

		if (!cachedData) {
			loadLogo().then((d) => {
				setData(d);
				setIsLoading(false);
			});
		}

		return () => {
			listeners.delete(setData);
		};
	}, []);

	const refresh = useCallback(async () => {
		cachedData = null;
		fetchPromise = null;
		const fresh = await fetchLogo();
		cachedData = fresh;
		for (const listener of listeners) {
			listener(fresh);
		}
	}, []);

	return {
		logoUrl: data.logoUrl,
		logoUrlWhite: data.logoUrlWhite,
		isLoading,
		refresh,
	};
}
