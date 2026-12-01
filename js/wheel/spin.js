import { TAU } from "./wheelConfig.js";

const SPIN_DURATION_MS = 5500;
const REDUCED_MOTION_DURATION_MS = 1500;
const MIN_EXTRA_TURNS = 5;
const RANDOM_EXTRA_TURNS = 3;

export const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fastest at the start and slowing down monotonically, so the speed alone tells how close the wheel is to stopping. The quartic curve spends about half of the spin crawling, which leaves time to read the labels and builds the suspense. */
function easeOutQuartic(progress) {
	return 1 - Math.pow(1 - progress, 5);
}

/** Animates the wheel angle from startAngle by a random amount, calling onAngle(angle, progress) on every frame, progress going from 0 to 1. Resolves with the final angle. */
export function animateSpin(startAngle, onAngle) {
	const totalRotation = TAU * (MIN_EXTRA_TURNS + Math.random() * RANDOM_EXTRA_TURNS) + Math.random() * TAU;
	const duration = prefersReducedMotion ? REDUCED_MOTION_DURATION_MS : SPIN_DURATION_MS;
	const startTime = performance.now();

	return new Promise((resolve) => {
		function step(now) {
			const progress = Math.min((now - startTime) / duration, 1);
			const angle = startAngle + totalRotation * easeOutQuartic(progress);
			onAngle(angle, progress);
			if (progress < 1) {
				requestAnimationFrame(step);
			} else {
				resolve(angle);
			}
		}
		step(startTime);
	});
}
