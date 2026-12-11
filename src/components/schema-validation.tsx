'use client';

import {
	AlertTriangle,
	CheckCircle,
	ChevronDown,
	ChevronRight,
	Database,
	Loader2,
	RefreshCw,
	XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';

interface CheckResult {
	id: string;
	category: string;
	name: string;
	status: 'pass' | 'fail' | 'warn';
	message: string;
	details?: unknown;
	duration: number;
}

interface ValidationResult {
	timestamp: string;
	duration: number;
	summary: { passed: number; failed: number; warnings: number };
	checks: CheckResult[];
}

export default function SchemaValidation() {
	const [results, setResults] = useState<ValidationResult | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [expanded, setExpanded] = useState<Set<string>>(new Set());

	async function runValidation() {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch('/api/dev/schema-validation');
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const data: ValidationResult = await res.json();
			setResults(data);
			// Auto-expand failures
			const failedIds = new Set(
				data.checks.filter((c) => c.status === 'fail').map((c) => c.id),
			);
			setExpanded(failedIds);
		} catch (err) {
			setError(
				err instanceof Error ? err.message : 'Erro ao executar validacao',
			);
		} finally {
			setLoading(false);
		}
	}

	function toggleExpand(id: string) {
		setExpanded((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	const statusIcon = (status: CheckResult['status']) => {
		switch (status) {
			case 'pass':
				return <CheckCircle className="h-5 w-5 text-green-500" />;
			case 'fail':
				return <XCircle className="h-5 w-5 text-red-500" />;
			case 'warn':
				return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
		}
	};

	const statusBorder = (status: CheckResult['status']) => {
		switch (status) {
			case 'pass':
				return 'border-l-green-500';
			case 'fail':
				return 'border-l-red-500';
			case 'warn':
				return 'border-l-yellow-500';
		}
	};

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div>
							<CardTitle className="flex items-center gap-2">
								<Database className="h-5 w-5" />
								Validacao do Schema
							</CardTitle>
							<CardDescription>
								Verifica se o banco de dados esta sincronizado com o schema
								Prisma. Apenas disponivel em ambiente de desenvolvimento.
							</CardDescription>
						</div>
						<div className="flex items-center gap-3">
							{results && (
								<div className="flex gap-2">
									<Badge
										variant="outline"
										className="bg-green-50 text-green-700 border-green-200"
									>
										{results.summary.passed} ok
									</Badge>
									{results.summary.failed > 0 && (
										<Badge
											variant="outline"
											className="bg-red-50 text-red-700 border-red-200"
										>
											{results.summary.failed} erro(s)
										</Badge>
									)}
									{results.summary.warnings > 0 && (
										<Badge
											variant="outline"
											className="bg-yellow-50 text-yellow-700 border-yellow-200"
										>
											{results.summary.warnings} aviso(s)
										</Badge>
									)}
								</div>
							)}
							<Button onClick={runValidation} disabled={loading} size="sm">
								{loading ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										Validando...
									</>
								) : (
									<>
										<RefreshCw className="mr-2 h-4 w-4" />
										Executar Validacao
									</>
								)}
							</Button>
						</div>
					</div>
				</CardHeader>
			</Card>

			{error && (
				<Card className="border-red-200 bg-red-50">
					<CardContent className="pt-4">
						<p className="text-red-700 text-sm">Erro: {error}</p>
					</CardContent>
				</Card>
			)}

			{results && (
				<>
					<div className="text-xs text-muted-foreground">
						Executado em {results.duration}ms |{' '}
						{new Date(results.timestamp).toLocaleString('pt-BR')}
					</div>

					<div className="space-y-2">
						{results.checks.map((check) => (
							<Card
								key={check.id}
								className={`border-l-4 ${statusBorder(check.status)} cursor-pointer transition-colors hover:bg-muted/30`}
								onClick={() => check.details && toggleExpand(check.id)}
							>
								<CardContent className="py-3 px-4">
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-3">
											{statusIcon(check.status)}
											<div>
												<div className="flex items-center gap-2">
													<span className="font-medium text-sm">
														{check.name}
													</span>
													<Badge
														variant="secondary"
														className="text-xs px-1.5 py-0"
													>
														{check.category}
													</Badge>
												</div>
												<p className="text-xs text-muted-foreground mt-0.5">
													{check.message}
												</p>
											</div>
										</div>
										<div className="flex items-center gap-2">
											<span className="text-xs text-muted-foreground">
												{check.duration}ms
											</span>
											{!!check.details &&
												(expanded.has(check.id) ? (
													<ChevronDown className="h-4 w-4 text-muted-foreground" />
												) : (
													<ChevronRight className="h-4 w-4 text-muted-foreground" />
												))}
										</div>
									</div>

									{!!check.details && expanded.has(check.id) && (
										<div className="mt-3 pt-3 border-t">
											<pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto max-h-64 overflow-y-auto">
												{JSON.stringify(check.details, null, 2)}
											</pre>
										</div>
									)}
								</CardContent>
							</Card>
						))}
					</div>
				</>
			)}

			{!results && !loading && !error && (
				<Card className="border-dashed">
					<CardContent className="py-12">
						<div className="text-center text-muted-foreground">
							<Database className="h-10 w-10 mx-auto mb-3 opacity-40" />
							<p className="text-sm">
								Clique em "Executar Validacao" para verificar o banco
							</p>
							<p className="text-xs mt-1">
								9 checks serao executados: migrations, tabelas, colunas, enums,
								indexes, FKs, queries, drift e seguranca de migrations
							</p>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
