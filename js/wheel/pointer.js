import { TAU } from "./wheelConfig.js";

/** The pointer (flapper) sits at 3 o'clock, which is angle 0 in the plane of the wheel. */
export const POINTER_ANGLE = 0;

/** The angle of the pointer in the wheel's own frame: segment `i` covers [i, i + 1] * segmentAngle. */
export function getPointerAngleInWheel(wheelAngle) {
	return (((POINTER_ANGLE - wheelAngle) % TAU) + TAU) % TAU;
}

/** Returns the index of the segment under the pointer. */
export function findSegmentAtPointer(wheelAngle, segmentCount) {
	const segmentAngle = TAU / segmentCount;
	return Math.floor(getPointerAngleInWheel(wheelAngle) / segmentAngle) % segmentCount;
}
