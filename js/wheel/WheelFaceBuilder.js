import * as THREE from "three";
import { createSectorShape } from "./sectorShape.js";
import { createLabelTexture } from "./labelTexture.js";
import { computeWheelLayout } from "./wheelLayout.js";
import { WHEEL_RADIUS, HUB_RADIUS, WHEEL_DEPTH, COLOR_BAND_INNER_RADIUS, COLOR_BAND_OUTER_RADIUS } from "./wheelConfig.js";

const BEVEL_THICKNESS = 0.03;
const COLOR_BAND_ELEVATION = 0.035;
const LABEL_ELEVATION = 0.045;
const HEX_WITH_ALPHA = /^(#[0-9a-f]{6})([0-9a-f]{2})$/i;

/** Splits "#rrggbbaa" into its "#rrggbb" and its alpha from 0 to 1, as three.js ignores the alpha digits; any other color is opaque. */
function splitHexAlpha(color) {
	const match = HEX_WITH_ALPHA.exec(color);
	return match ? { rgb: match[1], alpha: parseInt(match[2], 16) / 255 } : { rgb: color, alpha: 1 };
}

/** Builds the 3D face of the wheel (one metal segment, color band and label per item) and disposes of it. */
export class WheelFaceBuilder {
	#metalMaterial = new THREE.MeshStandardMaterial({ color: 0x3d424f, roughness: 0.45, metalness: 0.35 });
	#backMaterial = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6, metalness: 0.1 });
	#colorBandMaterials = new Map();

	/**
	 * Returns the group holding the whole face. Items are `{ label, color }`; without any, the face is a blank metal disc.
	 */
	build(items) {
		const wheelGroup = new THREE.Group();
		if (items.length === 0) {
			wheelGroup.add(this.#createBlankFace());
		} else {
			const layout = computeWheelLayout(items.length, items.some(({ color }) => color !== null));
			wheelGroup.add(...items.map((item, index) => this.#createSegment(item, index * layout.segmentAngle, layout)));
		}
		wheelGroup.add(this.#createBackDisc(), this.#createRim(), this.#createHubCap());
		return wheelGroup;
	}

	/** Frees the GPU resources of a built face; the materials shared between faces are kept. */
	dispose(wheelGroup) {
		wheelGroup.traverse((object) => {
			if (!object.isMesh) {
				return;
			}
			object.geometry.dispose();
			if (object.isInstancedMesh) {
				object.dispose();
			}
			if (object.material.map) {
				object.material.map.dispose();
				object.material.dispose();
			}
		});
	}

	#createSegment(item, startAngle, layout) {
		const group = new THREE.Group();
		group.add(this.#createMetalSector(startAngle, layout));
		if (item.color !== null) {
			group.add(this.#createColorBand(item.color, startAngle, layout));
		}
		group.add(this.#createLabelPlane(item.label, startAngle + layout.segmentAngle / 2, layout));
		return group;
	}

	#createMetalSector(startAngle, layout) {
		const { bevelSize, halfGap, segmentAngle } = layout;
		const shape = createSectorShape(HUB_RADIUS + bevelSize, WHEEL_RADIUS - bevelSize, startAngle, startAngle + segmentAngle, halfGap + bevelSize);
		const geometry = new THREE.ExtrudeGeometry(shape, {
			depth: WHEEL_DEPTH,
			bevelEnabled: true,
			bevelThickness: BEVEL_THICKNESS,
			bevelSize,
			bevelSegments: layout.bevelSegments,
			curveSegments: layout.curveSegments,
		});
		return new THREE.Mesh(geometry, this.#metalMaterial);
	}

	#createColorBand(color, startAngle, layout) {
		const shape = createSectorShape(COLOR_BAND_INNER_RADIUS, COLOR_BAND_OUTER_RADIUS, startAngle, startAngle + layout.segmentAngle, layout.halfGap + layout.bevelSize);
		const band = new THREE.Mesh(new THREE.ShapeGeometry(shape, layout.curveSegments), this.#getColorBandMaterial(color));
		band.position.z = WHEEL_DEPTH + COLOR_BAND_ELEVATION;
		return band;
	}

	#getColorBandMaterial(color) {
		if (!this.#colorBandMaterials.has(color)) {
			const { rgb, alpha } = splitHexAlpha(color);
			this.#colorBandMaterials.set(color, new THREE.MeshStandardMaterial({ color: rgb, opacity: alpha, transparent: alpha < 1, roughness: 0.5, metalness: 0.1 }));
		}
		return this.#colorBandMaterials.get(color);
	}

	#createLabelPlane(label, middleAngle, layout) {
		const planeWidth = layout.labelEndRadius - layout.labelStartRadius;
		const centerRadius = (layout.labelStartRadius + layout.labelEndRadius) / 2;

		const plane = new THREE.Mesh(
			new THREE.PlaneGeometry(planeWidth, layout.labelHeight),
			new THREE.MeshBasicMaterial({ map: createLabelTexture(label, planeWidth, layout.labelHeight), transparent: true }),
		);
		plane.position.set(centerRadius * Math.cos(middleAngle), centerRadius * Math.sin(middleAngle), WHEEL_DEPTH + LABEL_ELEVATION);
		plane.rotation.z = middleAngle;
		return plane;
	}

	#createBackDisc() {
		const disc = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RADIUS - 0.02, WHEEL_RADIUS - 0.02, WHEEL_DEPTH, 64).rotateX(Math.PI / 2), this.#backMaterial);
		disc.position.z = WHEEL_DEPTH / 2;
		return disc;
	}

	#createBlankFace() {
		const face = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RADIUS - 0.02, WHEEL_RADIUS - 0.02, 0.01, 64).rotateX(Math.PI / 2), this.#metalMaterial);
		face.position.z = WHEEL_DEPTH + 0.005;
		return face;
	}

	#createRim() {
		const rim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_RADIUS + 0.02, 0.08, 24, 128), this.#metalMaterial);
		rim.position.z = WHEEL_DEPTH / 2;
		rim.scale.z = 3;
		return rim;
	}

	#createHubCap() {
		const cap = new THREE.Mesh(new THREE.CylinderGeometry(HUB_RADIUS * 0.8, HUB_RADIUS * 0.8, 0.1, 64).rotateX(Math.PI / 2), this.#metalMaterial);
		cap.position.z = WHEEL_DEPTH + 0.04;
		return cap;
	}
}
