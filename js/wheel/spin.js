import { TAU } from "./wheelConfig.js";

const SPIN_DURATION_MS = 5600;
const REDUCED_MOTION_DURATION_MS = 1500;
const MIN_EXTRA_TURNS = 5;
const RANDOM_EXTRA_TURNS = 3;

export const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function easeInOutCubic(progress) {
	return progress < 0.5 ? 4 * progress ** 3 : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

/** Animates the wheel angle from startAngle by a random amount, calling onAngle on every frame. Resolves with the final angle. */
export function animateSpin(startAngle, onAngle) {
	const totalRotation = TAU * (MIN_EXTRA_TURNS + Math.random() * RANDOM_EXTRA_TURNS) + Math.random() * TAU;
	const duration = prefersReducedMotion ? REDUCED_MOTION_DURATION_MS : SPIN_DURATION_MS;
	const startTime = performance.now();

	return new Promise((resolve) => {
		function step(now) {
			const progress = Math.min((now - startTime) / duration, 1);
			const angle = startAngle + totalRotation * easeInOutCubic(progress);
			onAngle(angle);
			if (progress < 1) {
				requestAnimationFrame(step);
			} else {
				resolve(angle);
			}
		}
		step(startTime);
	});
}

/** The pointer sits at the top of the wheel (PI / 2); returns the index of the segment under it. */
export function findWinnerIndex(angle, segmentCount) {
	const segmentAngle = TAU / segmentCount;
	const pointerAngle = (((Math.PI / 2 - angle) % TAU) + TAU) % TAU;
	return Math.floor(pointerAngle / segmentAngle) % segmentCount;
}
