import { TAU } from "./wheelConfig.js";

const SPIN_DURATION_MS = 5500;
const REDUCED_MOTION_DURATION_MS = 1500;
const MIN_EXTRA_TURNS = 5;
const RANDOM_EXTRA_TURNS = 3;
const WHIRL_DURATION_MS = 500;
const WHIRL_TURNS = 1;

export const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fastest at the start and slowing down monotonically, so the speed alone tells how close the wheel is to stopping. The quartic curve spends about half of the spin crawling, which leaves time to read the labels and builds the suspense. */
function easeOutQuartic(progress) {
	return 1 - Math.pow(1 - progress, 5);
}

/** Slow at both ends and fastest halfway, where the labels are too blurred to be read. */
function easeInOutCubic(progress) {
	return progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
}

/** The sign of the angle change for a wheel turning that way: its angle grows when it turns anticlockwise. */
function angleSignOf(isClockwise) {
	return isClockwise ? -1 : 1;
}

/** Animates the wheel angle from startAngle by a random amount, calling onAngle(angle, progress) on every frame, progress going from 0 to 1. Resolves with the final angle. */
export function animateSpin(startAngle, isClockwise, onAngle) {
	const totalRotation = TAU * (MIN_EXTRA_TURNS + Math.random() * RANDOM_EXTRA_TURNS) + Math.random() * TAU;
	const duration = prefersReducedMotion ? REDUCED_MOTION_DURATION_MS : SPIN_DURATION_MS;
	return animateRotation(startAngle, totalRotation * angleSignOf(isClockwise), duration, easeOutQuartic, onAngle);
}

/** Animates a short burst of whole turns from startAngle, so that the wheel stops where it started; same callback and result as animateSpin. */
export function animateWhirl(startAngle, isClockwise, onAngle) {
	return animateRotation(startAngle, TAU * WHIRL_TURNS * angleSignOf(isClockwise), WHIRL_DURATION_MS, easeInOutCubic, onAngle);
}

function animateRotation(startAngle, totalRotation, duration, ease, onAngle) {
	const startTime = performance.now();

	return new Promise((resolve) => {
		function step(now) {
			const progress = Math.min((now - startTime) / duration, 1);
			const angle = startAngle + totalRotation * ease(progress);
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
