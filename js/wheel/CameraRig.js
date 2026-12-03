import * as THREE from "three";
import { FLAPPER_TIP_RADIUS } from "./wheelConfig.js";

const CAMERA_HEIGHT = 0;
const CAMERA_DISTANCE = 18;
const OVERVIEW_CENTER_X = 0.3;
const OVERVIEW_WIDTH = 7.6;
const OVERVIEW_HEIGHT = 6.9;
const MIN_CLOSE_UP_FACTOR = 1.4;
const MAX_CLOSE_UP_FACTOR = 4.2;
const SEGMENTS_FOR_MIN_CLOSE_UP = 16;
const SEGMENTS_FOR_MAX_CLOSE_UP = 120;
const TIP_SCREEN_FRACTION = 0.68;
const SMOOTHING_PER_SECOND = 3;

/**
 * Frames the wheel: the whole wheel in overview, or magnified around the flapper in close-up. The more segments the wheel
 * has, the stronger the close-up, since that is what makes their labels readable.
 */
export class CameraRig {
	#camera;
	#segmentCount = 0;
	#closeUpAmount = 0;

	constructor(camera) {
		this.#camera = camera;
		camera.position.set(OVERVIEW_CENTER_X, CAMERA_HEIGHT, CAMERA_DISTANCE);
	}

	/** How far the camera is from the overview (0) to the close-up (1). */
	get closeUpAmount() {
		return this.#closeUpAmount;
	}

	/** Called when the wheel is rebuilt, since the strength of the close-up depends on the number of segments. */
	setSegmentCount(segmentCount) {
		this.#segmentCount = segmentCount;
	}

	/** Puts the camera at an exact point between the overview (0) and the close-up (1), for an animation driven by something else. */
	setCloseUpAmount(closeUpAmount) {
		this.#closeUpAmount = THREE.MathUtils.clamp(closeUpAmount, 0, 1);
	}

	/** Eases the camera towards the close-up (closeUpTarget = 1) or the overview (closeUpTarget = 0). */
	easeCloseUpTowards(closeUpTarget, deltaSeconds) {
		this.#closeUpAmount += (closeUpTarget - this.#closeUpAmount) * (1 - Math.exp(-SMOOTHING_PER_SECOND * deltaSeconds));
	}

	/** Moves the camera to the framing matching the current close-up amount and the current canvas aspect. */
	applyFraming() {
		const unitVisibleHeight = 2 * CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2));
		const unitVisibleWidth = unitVisibleHeight * this.#camera.aspect;
		const overviewScale = Math.min(unitVisibleWidth / OVERVIEW_WIDTH, unitVisibleHeight / OVERVIEW_HEIGHT);
		const scale = overviewScale * Math.pow(this.#computeCloseUpFactor(), this.#closeUpAmount);
		const closeUpCenterX = FLAPPER_TIP_RADIUS - (TIP_SCREEN_FRACTION - 0.5) * (unitVisibleWidth / scale);

		this.#camera.zoom = scale;
		this.#camera.position.x = THREE.MathUtils.lerp(OVERVIEW_CENTER_X, closeUpCenterX, this.#closeUpAmount);
		this.#camera.updateProjectionMatrix();
	}

	#computeCloseUpFactor() {
		const segmentRatio = (this.#segmentCount - SEGMENTS_FOR_MIN_CLOSE_UP) / (SEGMENTS_FOR_MAX_CLOSE_UP - SEGMENTS_FOR_MIN_CLOSE_UP);
		return THREE.MathUtils.lerp(MIN_CLOSE_UP_FACTOR, MAX_CLOSE_UP_FACTOR, THREE.MathUtils.clamp(segmentRatio, 0, 1));
	}
}
