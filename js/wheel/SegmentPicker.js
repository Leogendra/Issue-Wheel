import * as THREE from "three";
import { findSegmentAtAngle } from "./pointer.js";
import { WHEEL_RADIUS, WHEEL_FACE_HEIGHT } from "./wheelConfig.js";

/** Finds the segment of the wheel that is under a point of the screen, whatever the tilt, the zoom and the rotation of the wheel. */
export class SegmentPicker {
	#camera;
	#canvas;
	#raycaster = new THREE.Raycaster();
	#normalizedPoint = new THREE.Vector2();
	#facePlane = new THREE.Plane();
	#faceNormal = new THREE.Vector3();
	#faceOrigin = new THREE.Vector3();
	#hitPoint = new THREE.Vector3();

	constructor(camera, canvas) {
		this.#camera = camera;
		this.#canvas = canvas;
	}

	/**
	 * Returns the index of the segment under the screen point, or null when the point is off the wheel. The wheel's transform
	 * is the one of the last rendered frame.
	 */
	pick(clientX, clientY, wheelGroup, segmentCount) {
		const bounds = this.#canvas.getBoundingClientRect();
		this.#normalizedPoint.set(((clientX - bounds.left) / bounds.width) * 2 - 1, -((clientY - bounds.top) / bounds.height) * 2 + 1);
		this.#raycaster.setFromCamera(this.#normalizedPoint, this.#camera);

		this.#faceNormal.set(0, 0, 1).transformDirection(wheelGroup.matrixWorld);
		this.#faceOrigin.set(0, 0, WHEEL_FACE_HEIGHT).applyMatrix4(wheelGroup.matrixWorld);
		this.#facePlane.setFromNormalAndCoplanarPoint(this.#faceNormal, this.#faceOrigin);
		if (this.#raycaster.ray.intersectPlane(this.#facePlane, this.#hitPoint) === null) {
			return null;
		}

		const { x, y } = wheelGroup.worldToLocal(this.#hitPoint);
		if (Math.hypot(x, y) > WHEEL_RADIUS) {
			return null;
		}
		return findSegmentAtAngle(Math.atan2(y, x), segmentCount);
	}
}
