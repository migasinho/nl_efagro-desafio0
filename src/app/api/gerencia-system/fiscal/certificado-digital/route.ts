import { put } from '@vercel/blob';
import { type NextRequest, NextResponse } from 'next/server';
import { requireFiscalAdmin } from '@/lib/fiscal-auth';
import { encrypt, encryptString } from '@/lib/fiscal-crypto';
import {
	getDadosFiscaisEmpresaAny,
	updateDadosFiscaisEmpresa,
} from '@/lib/fiscal-db';

const ENOTAS_BASE = 'https://api.enotasgw.com.br';

async function enotasApi<T>(
	path: string,
	method: 'POST',
	formData: FormData,
): Promise<T> {
	const apiKey = process.env.ENOTASGW_API_KEY;
	if (!apiKey) {
		throw new Error('ENOTASGW_API_KEY não configurada');
	}
	const res = await fetch(`${ENOTAS_BASE}${path}`, {
		method,
		headers: {
			Authorization: `Basic ${apiKey}`,
			Accept: 'application/json',
		},
		body: formData,
	});
	if (!res.ok) {
		const errText = await res.text();
		throw new Error(`eNotas API error ${res.status}: ${errText}`);
	}
	return res.json() as Promise<T>;
}

export async function POST(request: NextRequest) {
	const auth = await requireFiscalAdmin();
	if ('error' in auth) {
		return NextResponse.json({ error: auth.error }, { status: auth.status });
	}
	const { companyId } = auth;
	const formData = await request.formData();
	const senha = formData.get('senha') as string;
	const arquivo = formData.get('arquivo') as File;
	const validadeStr = formData.get('validade') as string | null;

	if (!senha || !arquivo) {
		return NextResponse.json(
			{ error: 'Senha e arquivo são obrigatórios' },
			{ status: 400 },
		);
	}
	const ext = arquivo.name.toLowerCase().split('.').pop();
	if (ext !== 'pfx' && ext !== 'p12') {
		return NextResponse.json(
			{ error: 'Arquivo deve ser .pfx ou .p12' },
			{ status: 400 },
		);
	}
	if (arquivo.size > 5 * 1024 * 1024) {
		return NextResponse.json(
			{ error: 'Arquivo deve ter no máximo 5MB' },
			{ status: 400 },
		);
	}

	const dados = await getDadosFiscaisEmpresaAny(companyId);
	if (!dados?.id_enotas) {
		return NextResponse.json(
			{
				error:
					'Envie os dados da empresa para o eNotas antes de cadastrar o certificado',
			},
			{ status: 400 },
		);
	}

	// O eNotas é a fonte de verdade do certificado: é ele quem guarda o arquivo
	// e a senha para assinar a NF-e. Mantemos também um backup no nosso lado,
	// porém cifrado (AES-256-GCM): o .pfx vai para o Blob como ciphertext (a URL
	// é pública, mas o conteúdo é inútil sem a FISCAL_ENCRYPTION_KEY) e a senha
	// fica no Postgres como base64 cifrado.
	const enotasFormData = new FormData();
	enotasFormData.append('arquivo', arquivo);
	enotasFormData.append('senha', senha);

	try {
		await enotasApi(
			`/v2/empresas/${dados.id_enotas}/certificadoDigital`,
			'POST',
			enotasFormData,
		);
	} catch (err) {
		console.error('Erro ao enviar certificado para eNotas:', err);
		return NextResponse.json(
			{
				error:
					err instanceof Error ? err.message : 'Erro ao comunicar com eNotas',
			},
			{ status: 500 },
		);
	}

	// Backup local cifrado (best-effort): se falhar, o certificado já está no
	// eNotas e a emissão continua funcionando — sinalizamos o backup com falha.
	const validade = validadeStr ? new Date(validadeStr) : null;
	let backupOk = true;
	try {
		const buffer = Buffer.from(await arquivo.arrayBuffer());
		const cipherBlob = encrypt(buffer);
		const blob = await put(
			`fiscal/certificados/${companyId}-${Date.now()}.pfx.enc`,
			cipherBlob,
			{
				access: 'public',
				contentType: 'application/octet-stream',
			},
		);
		await updateDadosFiscaisEmpresa(companyId, {
			certificado_url: blob.url,
			senha_certificado: encryptString(senha),
			tipo_certificado: 'A1',
			validade_certificado: validade,
		});
	} catch (err) {
		backupOk = false;
		console.error('Erro ao gravar backup cifrado do certificado:', err);
	}

	return NextResponse.json({ success: true, backup: backupOk });
}
