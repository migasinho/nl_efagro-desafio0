// Zera o estoque de todos os produtos via movimentos AJUSTE (ledger preservado)
// e encerra os lotes. Não apaga produtos, lotes nem pagamentos.
// Uso:  npx tsx scripts/zerar-estoque.ts           (dry-run)
//       npx tsx scripts/zerar-estoque.ts --apply   (executa)
import {
	registrarMovimento,
	saldoPorProdutoELote,
} from '../src/lib/estoque-ledger';
import prisma from '../src/lib/prisma';

const APPLY = process.argv.includes('--apply');

async function main() {
	const companies = await prisma.company.findMany({ select: { id: true, name: true } });
	for (const c of companies) {
		const saldos = (await saldoPorProdutoELote(c.id)).filter(
			(s) => Math.abs(s.saldo) > 0.0005,
		);
		const produtos = await prisma.produtoAgro.findMany({
			where: { companyId: c.id },
			select: { id: true, nome: true, unidadeCompra: true, unidadeVenda: true },
		});
		const prod = new Map(produtos.map((p) => [p.id, p]));
		const abertos = await prisma.lote.count({
			where: { companyId: c.id, status: { not: 'ENCERRADO' } },
		});

		console.log(`\n== ${c.name} (${c.id}) ==`);
		for (const s of saldos) {
			const p = prod.get(s.produtoId);
			console.log(
				`  ${p?.nome ?? s.produtoId} | ${s.camada} | lote ${s.loteId ?? 'avulso'} | saldo ${s.saldo}`,
			);
		}
		console.log(`  ${saldos.length} saldos a zerar, ${abertos} lotes a encerrar`);
		if (!APPLY) continue;

		await prisma.$transaction(
			async (tx) => {
				for (const s of saldos) {
					const p = prod.get(s.produtoId);
					await registrarMovimento(tx, {
						companyId: c.id,
						produtoId: s.produtoId,
						loteId: s.loteId,
						camada: s.camada,
						tipo: 'AJUSTE',
						quantidade: -s.saldo,
						unidade:
							s.camada === 'BRUTO'
								? (p?.unidadeCompra ?? 'caixa')
								: (p?.unidadeVenda ?? 'kg'),
						origemTipo: 'ajuste',
						observacao: 'Zeragem de estoque',
					});
				}
				await tx.lote.updateMany({
					where: { companyId: c.id, status: { not: 'ENCERRADO' } },
					data: { status: 'ENCERRADO' },
				});
			},
			{ timeout: 120000 },
		);
		console.log('  ✅ aplicado');
	}
	if (!APPLY) console.log('\n(dry-run) use --apply para executar');
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(() => prisma.$disconnect());
