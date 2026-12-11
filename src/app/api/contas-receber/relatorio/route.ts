import { type NextRequest, NextResponse } from 'next/server';
import { GET as listarContasReceber } from '../route';

/**
 * GET /api/contas-receber/relatorio
 *
 * Fonte de dados para os extratos imprimíveis por cliente ou gerais. Aceita os
 * mesmos filtros da listagem (clienteId, status, dataInicio, dataFim e
 * referenciaData) para que impressão e tela apresentem exatamente os mesmos
 * recebimentos, abatimentos e saldos.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
	return listarContasReceber(request);
}
