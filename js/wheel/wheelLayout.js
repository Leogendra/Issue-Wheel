import * as THREE from "three";
import { HUB_RADIUS, WHEEL_RADIUS, SEGMENT_GAP, COLOR_BAND_INNER_RADIUS, TAU } from "./wheelConfig.js";

const BASE_BEVEL_SIZE = 0.002;
const MIN_CURVE_SEGMENTS = 2;
const MAX_CURVE_SEGMENTS = 20;
const CURVE_SEGMENT_ANGLE = 0.02;
const LABEL_END_MARGIN = 0.08;
const LABEL_HUB_MARGIN = 0.4;
const MIN_LABEL_LENGTH = 1;
const READABLE_LABEL_HEIGHT = 0.045;
const MAX_LABEL_HEIGHT = 0.55;
const LABEL_HEIGHT_RATIO = 0.6;

/**
 * Sizes every detail of the wheel face from the number of segments: with many segments the gaps, bevels and curve
 * subdivisions shrink and the labels move outwards, where a segment is wide enough to hold a readable line of text.
 * Without color bands, the labels run up to the edge of the wheel instead of stopping at the bands.
 */
export function computeWheelLayout(segmentCount, hasColorBands = true) {
	const segmentAngle = TAU / segmentCount;
	const innerArcLength = segmentAngle * HUB_RADIUS;
	const bevelSize = Math.min(BASE_BEVEL_SIZE, innerArcLength * 0.25);
	const halfGap = Math.min(SEGMENT_GAP, innerArcLength * 0.2);
	const labelEndRadius = (hasColorBands ? COLOR_BAND_INNER_RADIUS : WHEEL_RADIUS) - LABEL_END_MARGIN;
	const labelStartRadius = THREE.MathUtils.clamp(READABLE_LABEL_HEIGHT / segmentAngle, HUB_RADIUS + LABEL_HUB_MARGIN, labelEndRadius - MIN_LABEL_LENGTH);
	const labelCenterRadius = (labelStartRadius + labelEndRadius) / 2;

	return {
		segmentAngle,
		bevelSize,
		halfGap,
		bevelSegments: bevelSize < BASE_BEVEL_SIZE / 2 ? 1 : 3,
		curveSegments: THREE.MathUtils.clamp(Math.ceil(segmentAngle / CURVE_SEGMENT_ANGLE), MIN_CURVE_SEGMENTS, MAX_CURVE_SEGMENTS),
		labelStartRadius,
		labelEndRadius,
		labelHeight: Math.min(MAX_LABEL_HEIGHT, segmentAngle * labelCenterRadius * LABEL_HEIGHT_RATIO),
	};
}
