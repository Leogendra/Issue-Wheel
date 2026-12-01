import * as THREE from "three";
import { WHEEL_RADIUS, WHEEL_DEPTH, TAU } from "./wheelConfig.js";

const PEG_START_RADIUS = WHEEL_RADIUS + 0.05;
const PEG_LENGTH = 0.25;
const PEG_BASE_RADIUS = 0.035;
const PEG_TIP_RADIUS = 0.018;
const PEG_RADIAL_SEGMENTS = 10;

/** One peg on every segment boundary, sticking out of the rim: the flapper is deflected each time one passes it. */
export class PegRing {
	#material = new THREE.MeshStandardMaterial({ color: 0xd7dae4, roughness: 0.3, metalness: 0.7 });

	/** Creates all the pegs as a single instanced mesh, to be added to the wheel group. */
	create(segmentCount) {
		const geometry = new THREE.CylinderGeometry(PEG_TIP_RADIUS, PEG_BASE_RADIUS, PEG_LENGTH, PEG_RADIAL_SEGMENTS)
			.rotateZ(-Math.PI / 2)
			.translate(PEG_START_RADIUS + PEG_LENGTH / 2, 0, 0);
		const pegs = new THREE.InstancedMesh(geometry, this.#material, segmentCount);

		const placement = new THREE.Object3D();
		// At the level of the front face: the wheel is tilted, so pegs set deeper would look shifted from the gaps they sit on.
		placement.position.z = WHEEL_DEPTH;
		for (let index = 0; index < segmentCount; index++) {
			placement.rotation.z = (index * TAU) / segmentCount;
			placement.updateMatrix();
			pegs.setMatrixAt(index, placement.matrix);
		}
		pegs.instanceMatrix.needsUpdate = true;
		// The bounding sphere of an instanced mesh only covers the first instance, which would hide the ring while it turns.
		pegs.frustumCulled = false;
		return pegs;
	}
}
