import * as THREE from "three";
import { createSectorShape } from "./sectorShape.js";
import { computeWheelLayout } from "./wheelLayout.js";
import { HUB_RADIUS, WHEEL_RADIUS, WHEEL_DEPTH, TAU } from "./wheelConfig.js";

const MAX_OUTLINE_WIDTH = 0.035;
const OUTLINE_WIDTH_PER_INNER_ARC = 0.15;
// Above the label planes, which are the highest thing on the face.
const OUTLINE_ELEVATION = 0.06;
const FADE_IN_SECONDS = 0.15;

/** A white outline running along the edge of the picked tile: it fades in once the wheel has stopped. */
export class WinnerOutline {
	#material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
	#mesh = null;
	#fadeProgress = 0;
	#isShown = false;
	#segmentIndex = -1;

	/** Creates the outline as a hidden mesh, to be added to the wheel group. */
	create() {
		this.#mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.#material);
		this.#mesh.position.z = WHEEL_DEPTH + OUTLINE_ELEVATION;
		this.#mesh.visible = false;
		this.#isShown = false;
		this.#fadeProgress = 0;
		return this.#mesh;
	}

	/** Outlines the given segment, out of the segmentCount of the wheel. */
	show(segmentIndex, segmentCount) {
		if (!this.#mesh || (this.#isShown && this.#segmentIndex === segmentIndex)) {
			return;
		}
		this.#segmentIndex = segmentIndex;
		this.#mesh.geometry.dispose();
		this.#mesh.geometry = this.#createRingGeometry(segmentIndex, segmentCount);
		this.#fadeProgress = 0;
		this.#isShown = true;
	}

	hide() {
		this.#isShown = false;
		this.#fadeProgress = 0;
		if (this.#mesh) {
			this.#mesh.visible = false;
		}
	}

	update(deltaSeconds) {
		if (!this.#mesh || !this.#isShown) {
			return;
		}
		this.#fadeProgress = Math.min(1, this.#fadeProgress + deltaSeconds / FADE_IN_SECONDS);
		this.#material.opacity = this.#fadeProgress;
		this.#mesh.visible = true;
	}

	/** A sector-shaped ring: the outline of the tile, with the same sector inset by the outline width cut out of it. */
	#createRingGeometry(segmentIndex, segmentCount) {
		const layout = computeWheelLayout(segmentCount);
		const width = Math.min(MAX_OUTLINE_WIDTH, layout.segmentAngle * HUB_RADIUS * OUTLINE_WIDTH_PER_INNER_ARC);
		const startAngle = segmentIndex * layout.segmentAngle;
		const endAngle = startAngle + layout.segmentAngle;

		const ring = createSectorShape(HUB_RADIUS, WHEEL_RADIUS, startAngle, endAngle, layout.halfGap);
		ring.holes.push(createSectorShape(HUB_RADIUS + width, WHEEL_RADIUS - width, startAngle, endAngle, layout.halfGap + width));
		return new THREE.ShapeGeometry(ring, layout.curveSegments);
	}
}
