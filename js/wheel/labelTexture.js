import * as THREE from "three";

const MAX_PIXELS_PER_UNIT = 640;
const MAX_TEXTURE_WIDTH = 1024;
const MIN_TEXTURE_HEIGHT = 16;
const FONT_HEIGHT_RATIO = 0.7;
// With few segments the labels are tall but still only as wide as the wheel's radius, so the font is also capped by the width.
const MAX_FONT_WIDTH_RATIO = 0.08;
const MIN_SHRINK_RATIO = 0.6;
const ELLIPSIS = "…";

function fontFor(size) {
	return "700 " + size + "px system-ui,Arial,sans-serif";
}

/** Shrinks the font while the text is too wide, down to a readable minimum. */
function shrinkFontToFit(context, text, maxWidth, baseFontSize) {
	let fontSize = baseFontSize;
	context.font = fontFor(fontSize);
	while (context.measureText(text).width > maxWidth && fontSize > baseFontSize * MIN_SHRINK_RATIO) {
		fontSize -= 1;
		context.font = fontFor(fontSize);
	}
}

/** Cuts the text and appends an ellipsis until it fits, using the current font of the context. */
function truncateToWidth(context, text, maxWidth) {
	if (context.measureText(text).width <= maxWidth) {
		return text;
	}
	let truncated = text;
	while (truncated.length > 1 && context.measureText(truncated + ELLIPSIS).width > maxWidth) {
		truncated = truncated.slice(0, -1);
	}
	return truncated.trimEnd() + ELLIPSIS;
}

/** Renders a right-aligned label on a canvas with the aspect ratio of its plane, shrinking then truncating the text to fit. */
export function createLabelTexture(text, planeWidth, planeHeight) {
	const pixelsPerUnit = Math.min(MAX_PIXELS_PER_UNIT, MAX_TEXTURE_WIDTH / planeWidth);
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(planeWidth * pixelsPerUnit);
	canvas.height = Math.max(MIN_TEXTURE_HEIGHT, Math.round(planeHeight * pixelsPerUnit));
	const context = canvas.getContext("2d");
	context.fillStyle = "#ffffff";
	context.textAlign = "right";
	context.textBaseline = "middle";

	const maxWidth = canvas.width * 0.95;
    const truncatedText = truncateToWidth(context, text, maxWidth);
	shrinkFontToFit(context, text, maxWidth, Math.min(canvas.height * FONT_HEIGHT_RATIO, canvas.width * MAX_FONT_WIDTH_RATIO));
	context.fillText(truncatedText, canvas.width, canvas.height / 2);

	const texture = new THREE.CanvasTexture(canvas);
	texture.anisotropy = 4;
	return texture;
}
