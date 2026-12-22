/**
 * The hue (0 to 360), chroma and lightness (0 to 1) of a "#rrggbb" CSS color.
 * The chroma, unlike the HSL saturation, stays low for near-whites such as "#fffffe", so it tells grays apart.
 */
export function colorComponents(hexColor) {
	const [red, green, blue] = [1, 3, 5].map((start) => Number.parseInt(hexColor.slice(start, start + 2), 16) / 255);
	const max = Math.max(red, green, blue);
	const min = Math.min(red, green, blue);
	const chroma = max - min;
	const lightness = (max + min) / 2;
	if (chroma === 0) {
		return { hue: 0, chroma, lightness };
	}
	let sector;
	if (max === red) {
		sector = (green - blue) / chroma;
	} else if (max === green) {
		sector = (blue - red) / chroma + 2;
	} else {
		sector = (red - green) / chroma + 4;
	}
	return { hue: (sector * 60 + 360) % 360, chroma, lightness };
}
