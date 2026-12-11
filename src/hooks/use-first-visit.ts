'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'porteira:visited-modules';

function getVisitedModules(): Set<string> {
	if (typeof window === 'undefined') return new Set();
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return stored ? new Set(JSON.parse(stored)) : new Set();
	} catch {
		return new Set();
	}
}

function saveVisitedModules(modules: Set<string>) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify([...modules]));
}

export function useFirstVisit(moduleId: string) {
	const [isFirstVisit, setIsFirstVisit] = useState(false);

	useEffect(() => {
		const visited = getVisitedModules();
		if (!visited.has(moduleId)) {
			setIsFirstVisit(true);
		}
	}, [moduleId]);

	const markVisited = useCallback(() => {
		const visited = getVisitedModules();
		visited.add(moduleId);
		saveVisitedModules(visited);
		setIsFirstVisit(false);
	}, [moduleId]);

	return { isFirstVisit, markVisited };
}
