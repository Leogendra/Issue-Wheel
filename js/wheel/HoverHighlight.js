import * as THREE from "three";
import { createSectorShape } from "./sectorShape.js";
import { computeWheelLayout } from "./wheelLayout.js";
import { HUB_RADIUS, WHEEL_RADIUS, WHEEL_DEPTH } from "./wheelConfig.js";

const MAX_OPACITY = 0.1;
// Between the color bands and the labels, so that it lightens the tile without veiling its text.
const HIGHLIGHT_ELEVATION = 0.04;
// Drawn before the label planes: they write their depth, which would otherwise cut their rectangle out of the veil.
const HIGHLIGHT_RENDER_ORDER = -1;
const FADE_SECONDS = 0.1;

/** A faint white veil over the hovered tile: it fades in when the pointer comes on the wheel and out when it leaves. */
export class HoverHighlight {
	#material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
	#mesh = null;
	#isShown = false;
	#segmentIndex = -1;

	/** Creates the veil as a hidden mesh, to be added to the wheel group. */
	create() {
		this.#mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.#material);
		this.#mesh.position.z = WHEEL_DEPTH + HIGHLIGHT_ELEVATION;
		this.#mesh.renderOrder = HIGHLIGHT_RENDER_ORDER;
		this.#mesh.visible = false;
		this.#material.opacity = 0;
		this.#isShown = false;
		this.#segmentIndex = -1;
		return this.#mesh;
	}

	/** Veils the given segment, out of the segmentCount of the wheel; moving from one tile to the next does not fade again. */
	show(segmentIndex, segmentCount) {
		if (!this.#mesh) {
			return;
		}
		this.#isShown = true;
		if (segmentIndex === this.#segmentIndex) {
			return;
		}
		this.#segmentIndex = segmentIndex;
		this.#mesh.geometry.dispose();
		this.#mesh.geometry = this.#createSectorGeometry(segmentIndex, segmentCount);
	}

	/** Fades the veil out, on the tile it last covered. */
	hide() {
		this.#isShown = false;
	}

	update(deltaSeconds) {
		if (!this.#mesh) {
			return;
		}
		const targetOpacity = this.#isShown ? MAX_OPACITY : 0;
		const step = (deltaSeconds / FADE_SECONDS) * MAX_OPACITY;
		const opacity = this.#material.opacity;
		this.#material.opacity = targetOpacity > opacity ? Math.min(targetOpacity, opacity + step) : Math.max(targetOpacity, opacity - step);
		this.#mesh.visible = this.#material.opacity > 0;
	}

	#createSectorGeometry(segmentIndex, segmentCount) {
		const layout = computeWheelLayout(segmentCount);
		const startAngle = segmentIndex * layout.segmentAngle;
		const sector = createSectorShape(HUB_RADIUS, WHEEL_RADIUS, startAngle, startAngle + layout.segmentAngle, layout.halfGap);
		return new THREE.ShapeGeometry(sector, layout.curveSegments);
	}
}
