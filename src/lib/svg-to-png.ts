/**
 * Converte File SVG para PNG no browser.
 * Retorna o arquivo original se não for SVG.
 */
export async function convertSvgToPngIfNeeded(file: File): Promise<File> {
	const isSvg =
		file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

	if (!isSvg) {
		return file;
	}

	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const svgText = reader.result as string;
			const img = new Image();
			img.onload = () => {
				URL.revokeObjectURL(objectUrl);
				const maxSize = 1024;
				let width = img.naturalWidth || img.width;
				let height = img.naturalHeight || img.height;

				if (width <= 0 || height <= 0) {
					width = maxSize;
					height = maxSize;
				} else if (width > maxSize || height > maxSize) {
					const ratio = Math.min(maxSize / width, maxSize / height);
					width = Math.round(width * ratio);
					height = Math.round(height * ratio);
				}

				const canvas = document.createElement('canvas');
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext('2d');
				if (!ctx) {
					reject(new Error('Não foi possível obter contexto do canvas'));
					return;
				}
				ctx.fillStyle = 'white';
				ctx.fillRect(0, 0, width, height);
				ctx.drawImage(img, 0, 0, width, height);

				canvas.toBlob(
					(blob) => {
						if (!blob) {
							reject(new Error('Falha ao converter SVG para PNG'));
							return;
						}
						const baseName = file.name.replace(/\.svg$/i, '');
						const pngFile = new File([blob], `${baseName}.png`, {
							type: 'image/png',
						});
						resolve(pngFile);
					},
					'image/png',
					1,
				);
			};
			img.onerror = () =>
				reject(new Error('Falha ao carregar SVG para conversão'));

			const svgBlob = new Blob([svgText], { type: 'image/svg+xml' });
			const objectUrl = URL.createObjectURL(svgBlob);
			img.src = objectUrl;
		};
		reader.onerror = () => reject(new Error('Falha ao ler arquivo SVG'));
		reader.readAsText(file);
	});
}
