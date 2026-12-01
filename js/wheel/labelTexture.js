import * as THREE from "three";

const TEXTURE_WIDTH = 512;
const MIN_TEXTURE_HEIGHT = 40;
const MIN_FONT_SIZE = 12;

function fontFor(size) {
	return "700 " + size + "px system-ui,Arial,sans-serif";
}

/** Renders a right-aligned label on a canvas, shrinking the font until the text fits. */
export function createLabelTexture(text, planeWidth, planeHeight) {
	const canvas = document.createElement("canvas");
	canvas.width = TEXTURE_WIDTH;
	canvas.height = Math.max(MIN_TEXTURE_HEIGHT, Math.round(TEXTURE_WIDTH * planeHeight / planeWidth));
	const context = canvas.getContext("2d");
	context.fillStyle = "#f1f2f6";
	context.textAlign = "right";
	context.textBaseline = "middle";

	let fontSize = canvas.height * 0.55;
	context.font = fontFor(fontSize);
	while (context.measureText(text).width > TEXTURE_WIDTH * 0.98 && fontSize > MIN_FONT_SIZE) {
		fontSize -= 2;
		context.font = fontFor(fontSize);
	}
	context.fillText(text, TEXTURE_WIDTH * 0.99, canvas.height / 2);

	const texture = new THREE.CanvasTexture(canvas);
	texture.anisotropy = 4;
	return texture;
}
