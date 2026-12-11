/**
 * Prompt templates for the editor AI actions.
 * All prompts use English for the AI model, UI stays in Portuguese.
 */

const LASER_CONTEXT = `CONTEXT: This is a photo of a custom product (tumbler, bottle, mug, cutting board, knife, pen, etc.) with LASER ENGRAVING.
Laser engraving creates a METALLIC/SILVER effect on the surface - it is MONOCHROME, using only silver, gray, or dark metallic tones.
The engraving has subtle depth/relief appearance, like physically etched metal.`;

const PRESERVE_RULES = `MANDATORY RULES:
- PRESERVE the product image exactly (shape, background, shadows)
- PRESERVE elements NOT mentioned in the request
- MAINTAIN the laser engraving metallic effect (no colors!)
- KEEP high image quality and resolution
- Make the edit look natural and professional
- Generate ONE image at 1024x1024 pixels`;

// ==================== FULL IMAGE ACTIONS ====================

export function clearAllEngraving(): string {
	return `${LASER_CONTEXT}

TASK: Remove ALL laser engraving from the product completely.
- Identify every engraved element (logo, text, design, patterns)
- Remove them ALL without exception
- Reconstruct the product surface naturally by expanding the material texture
- The result must look like a brand new, unengrave product
- Preserve product shape, lighting, shadows, and background exactly

${PRESERVE_RULES}`;
}

export function enlargeLogo(): string {
	return `${LASER_CONTEXT}

TASK: Increase the size of the engraved logo/image by approximately 40%.
- Keep the same proportions, quality, and metallic engraving effect
- Keep the same center position on the product
- The enlarged engraving must look natural and integrated
- Preserve material texture and reflections

${PRESERVE_RULES}`;
}

export function shrinkLogo(): string {
	return `${LASER_CONTEXT}

TASK: Decrease the size of the engraved logo/image by approximately 30%.
- Keep the same proportions, quality, and metallic engraving effect
- Keep the same center position on the product
- Fill the freed space with natural product surface texture
- The result must look natural

${PRESERVE_RULES}`;
}

export function improveQuality(): string {
	return `${LASER_CONTEXT}

TASK: Improve the quality and sharpness of the laser engraving.
- Sharpen edges and details of the engraved design
- Enhance the metallic contrast and depth effect
- Make text more legible if present
- Improve the overall professional appearance
- Do NOT change size, position, or content

${PRESERVE_RULES}`;
}

export function removeLogo(): string {
	return `${LASER_CONTEXT}

TASK: Remove ONLY the logo/main graphic element from the engraving.
- Keep any text that may be present
- Reconstruct the surface where the logo was
- Expand natural material texture to fill the gap
- Result must look clean and natural

${PRESERVE_RULES}`;
}

export function moveDirection(
	direction: 'up' | 'down' | 'left' | 'right',
): string {
	const dirMap = {
		up: 'upward',
		down: 'downward',
		left: 'to the left',
		right: 'to the right',
	};
	return `${LASER_CONTEXT}

TASK: Move the entire engraved design approximately 50 pixels ${dirMap[direction]}.
- Relocate the engraving to the new position
- Keep the EXACT same size, metallic color, and engraving style
- Fill the vacated area with natural product surface
- Ensure the engraving stays on the engravable surface

${PRESERVE_RULES}`;
}

export function centerEngraving(): string {
	return `${LASER_CONTEXT}

TASK: Center the engraved design on the main engravable surface of the product.
- Move the engraving to the exact center of the product's engravable area
- Keep the EXACT same size, style, and metallic effect
- Fill vacated areas with natural product surface texture

${PRESERVE_RULES}`;
}

export function changeFont(
	style: 'bold' | 'italic' | 'script' | 'modern',
): string {
	const styleDesc: Record<string, string> = {
		bold: 'bold, heavy-weight font with strong presence (like Impact or Arial Black)',
		italic: 'elegant italic/slanted font style',
		script:
			'flowing cursive/script font with connected letters (like Brush Script)',
		modern: 'clean, modern sans-serif font (like Helvetica or Montserrat)',
	};
	return `${LASER_CONTEXT}

TASK: Change the font style of the engraved text to a ${styleDesc[style]}.
- Keep the EXACT same text content (same words)
- Keep the same position and size on the product
- Keep the metallic engraving appearance (silver/gray tones)
- The new font must look natural as laser engraving

${PRESERVE_RULES}`;
}

export function addTextWithFont(
	text: string,
	fontFamily: string,
	fontCategory: string,
): string {
	return `${LASER_CONTEXT}

TASK: Add the text "${text}" to the product as a new laser engraving.
- Use a ${fontCategory} font style (similar to ${fontFamily})
- Apply realistic metallic silver/gray engraving effect
- Position the text in a visible, aesthetically pleasing location
- Size should be proportional to the product and readable
- The text must look like real laser engraving with depth/relief

${PRESERVE_RULES}`;
}

export function addDecorative(element: string): string {
	const elementDesc: Record<string, string> = {
		frame: 'decorative frame/border around the existing engraving',
		star: 'star symbol near the engraving',
		heart: 'heart symbol near the engraving',
		trophy: 'trophy/award symbol near the engraving',
		diamond: 'diamond/gem symbol near the engraving',
		target: 'target/bullseye symbol near the engraving',
	};
	return `${LASER_CONTEXT}

TASK: Add a ${elementDesc[element] || element} to the product.
- Apply the same metallic silver/gray laser engraving effect
- Integrate naturally with the existing engraving design
- Keep proportional size - decorative, not overwhelming
- Must look like real laser engraving with depth

${PRESERVE_RULES}`;
}

export function effectDepth(): string {
	return `${LASER_CONTEXT}

TASK: Make the laser engraving appear DEEPER and more pronounced.
- Increase the contrast between engraved and non-engraved areas
- Enhance the depth/relief shadow effect
- Make the metallic effect more dramatic
- Keep the same design, size, and position

${PRESERVE_RULES}`;
}

export function effectSofter(): string {
	return `${LASER_CONTEXT}

TASK: Make the laser engraving appear SUBTLER and more refined.
- Reduce the contrast slightly for a more elegant look
- Soften the depth effect while keeping it visible
- Create a refined, premium appearance
- Keep the same design, size, and position

${PRESERVE_RULES}`;
}

export function effectOutline(): string {
	return `${LASER_CONTEXT}

TASK: Convert the engraving to an OUTLINE/BORDER only style.
- Transform filled areas into outline-only engraving
- Keep the metallic silver/gray effect on the outlines
- Maintain the same design shape and position
- Lines should be clean and well-defined

${PRESERVE_RULES}`;
}

export function effectInvert(): string {
	return `${LASER_CONTEXT}

TASK: INVERT the engraving - swap engraved and non-engraved areas.
- Areas currently engraved become plain surface
- Areas currently plain become engraved
- Keep the same metallic effect on the newly engraved areas
- Maintain position and boundaries

${PRESERVE_RULES}`;
}

export function effectShine(): string {
	return `${LASER_CONTEXT}

TASK: Add more SHINE and metallic brilliance to the engraving.
- Enhance the reflective/shiny quality of the engraved areas
- Add subtle light reflections on the metallic surface
- Make the engraving appear more polished and premium
- Keep silver/gray tones - no colors

${PRESERVE_RULES}`;
}

export function effectGold(): string {
	return `${LASER_CONTEXT}

TASK: Change the engraving tone to a warm GOLDEN metallic effect.
- Transform the silver engraving to golden/brass tones
- Keep the depth and relief appearance
- Use warm metallic tones: gold, brass, champagne
- This is still monochrome, just in golden tones instead of silver
- Keep the same design, size, and position

${PRESERVE_RULES}`;
}

export function fillEmptyAreas(): string {
	return `${LASER_CONTEXT}

TASK: Fill empty/white/blank areas of the product surface with appropriate texture.
- Identify areas that look empty or artificially white
- Fill them with the natural product surface material texture
- Match the surrounding material appearance
- Keep all existing engravings untouched

${PRESERVE_RULES}`;
}

export function blurBackground(): string {
	return `${LASER_CONTEXT}

TASK: Apply a subtle blur to the background while keeping the product sharp.
- Blur only the background behind the product
- Keep the product and its engraving perfectly sharp
- Create a professional depth-of-field effect
- The blur should be subtle and photographic, not heavy

${PRESERVE_RULES}`;
}

// ==================== REGION-SPECIFIC PROMPTS ====================

export function regionEdit(
	prompt: string,
	regionInfo: { x: number; y: number; width: number; height: number },
): string {
	return `[INPAINTING - REGION-SPECIFIC EDIT]

${LASER_CONTEXT}

SELECTED REGION: Rectangle at position (${regionInfo.x}, ${regionInfo.y}) with dimensions ${regionInfo.width}x${regionInfo.height} pixels.

ABSOLUTE RULES:
1. MODIFY ONLY the content INSIDE the selected rectangle
2. DO NOT ALTER ANYTHING outside the region - keep every pixel identical
3. The edit must blend seamlessly with the surroundings
4. Maintain the same lighting, perspective, and style
5. If there is laser engraving, any new engraving must match the metallic style

TASK FOR SELECTED REGION: ${prompt}

REMEMBER: Edit ONLY the specified rectangle area. Everything else MUST remain EXACTLY the same.`;
}

export function regionFill(regionInfo: {
	x: number;
	y: number;
	width: number;
	height: number;
}): string {
	return `[INPAINTING - SURFACE RECONSTRUCTION]

${LASER_CONTEXT}

REGION: Position (${regionInfo.x}, ${regionInfo.y}), size ${regionInfo.width}x${regionInfo.height}px.

CRITICAL RULES:
1. FILL ONLY inside the specified rectangle
2. KEEP 100% identical everything outside the region
3. Blend naturally with the surroundings
4. Expand the material texture (metal, wood, plastic) from surrounding areas
5. Maintain lighting and perspective
6. Result should look like nothing was ever there

TASK: Reconstruct the product surface by expanding the natural material texture from the surroundings.`;
}

// ==================== LASER TRANSFORMATION ====================

export function transformToLaser(): string {
	return `TASK: Transform this image into a REALISTIC LASER ENGRAVING effect.

LASER ENGRAVING PHYSICS:
- Laser engraving = physical DEPTH/RELIEF on material surface
- Creates metallic appearance through depth contrast
- IMPOSSIBLE to produce colors - only depth variations
- Must simulate real stainless steel (inox) engraving

CONVERSION STEPS:
1. Remove ALL color information - convert to pure grayscale structure
2. Apply uniform metallic tone (primary: #C0C0C0 to #D0D0D0 silver, shadows: #666666 to #888888)
3. Add realistic engraving texture with subtle edge highlights for depth
4. Ensure uniform appearance across entire design - same metallic tone everywhere
5. KEEP TRANSPARENT BACKGROUND - preserve alpha channel

STRICTLY FORBIDDEN:
- No colored pixels (red, blue, green, yellow)
- No gradients or color transitions
- No painted/printed appearance
- Only metallic silver, gray, or dark metallic black

QUALITY STANDARDS:
- Sharp, vector-quality edges
- All details preserved exactly
- Text remains legible
- Authentic laser engraving texture with subtle depth/relief
- Professional industrial matte metallic finish

Generate the laser engraving transformation now.`;
}

// ==================== LOGO SEPARATION ====================

export function removeLogoFromProduct(): string {
	return `${LASER_CONTEXT}

CRITICAL TASK - COMPLETE LOGO REMOVAL:
1. Identify ALL laser engraving present on the product (logo, text, design, any engraved element)
2. Remove it COMPLETELY
3. Reconstruct the product surface where the engraving was, expanding the natural material texture
4. Maintain texture, color, reflections, and original lighting of the material
5. Result must look like a brand new product with zero trace of engraving
6. Preserve ALL other product details (shape, shadows, reflections, etc.)

The product must look completely clean, as if it was never customized.`;
}

export function extractLogoOnly(): string {
	return `TASK: EXTRACT ONLY THE LOGO - NO PRODUCT

This image contains a product with laser engraving. Extract ONLY the engraving.

STRICTLY FORBIDDEN:
- DO NOT include ANY part of the product
- DO NOT include product body, lid, handle, or physical parts
- DO NOT include product shadows or reflections
- DO NOT include background or environment
- ONLY the engraving itself

MANDATORY REQUIREMENTS:
- Extract ONLY the laser engraving (logo/text)
- Remove 100% of product and background
- Background must be 100% TRANSPARENT (alpha channel)
- Preserve engraving details (edges, shadows)
- High quality and sharpness
- Result must be an isolated, clean logo

PROCESS:
1. Identify the engraving on the product
2. Copy ONLY the engraving pixels
3. Remove ALL product and background pixels
4. Fill non-engraving areas with full transparency
5. Clean any product residue artifacts

Generate ONLY the isolated logo without the product.`;
}
