import * as THREE from "three";
import { getPointerAngleInWheel } from "./pointer.js";
import { WHEEL_DEPTH, FLAPPER_TIP_RADIUS, TAU } from "./wheelConfig.js";

const FLAPPER_LENGTH = 0.5;
const PIVOT_RADIUS = FLAPPER_TIP_RADIUS + FLAPPER_LENGTH;
const FLAPPER_COLOR = 0xe4483b;
const MAX_TIP_DEFLECTION = 0.12;
const MAX_DEFLECTION_PER_SPACING = 0.9;
// The distance at which a peg touches the tip: half the peg width plus half the tip width at the tip radius, so the flapper never moves before contact.
const PUSH_LENGTH = 0.05;
const MAX_PUSH_LENGTH_PER_SPACING = 0.85;
// Stiff enough for the tip to stay against the peg at spinning speed, with the same damping ratio as before.
const SPRING_STIFFNESS = 3200;
const SPRING_DAMPING = 42;
const MAX_SUBSTEP_SECONDS = 1 / 240;

/** A spring-loaded flapper at 3 o'clock whose tip is lifted by each passing peg, then snaps back. Purely visual: it never decides the winner. */
export class Flapper {
	#pivotGroup = new THREE.Group();
	#armGroup = new THREE.Group();
	#deflection = 0;
	#velocity = 0;
	#previousWheelAngle = 0;

	constructor() {
		this.#armGroup.add(this.#createArm());
		this.#pivotGroup.add(this.#armGroup, this.#createPivotCap());
		this.#pivotGroup.position.set(PIVOT_RADIUS, 0, WHEEL_DEPTH);
	}

	get object3D() {
		return this.#pivotGroup;
	}

	/** Advances the spring for the given frame, with the wheel at wheelAngle and segmentCount pegs on its rim. */
	update(deltaSeconds, wheelAngle, segmentCount) {
		const targetDeflection = segmentCount === 0 ? 0 : this.#computeTargetDeflection(wheelAngle, segmentCount);
		this.#integrateSpring(deltaSeconds, targetDeflection);
		this.#armGroup.rotation.z = -Math.asin(THREE.MathUtils.clamp(this.#deflection / FLAPPER_LENGTH, -1, 1));
		this.#previousWheelAngle = wheelAngle;
	}

	/**
	 * The peg just below the tip pushes it up as it approaches, then slips past: a sawtooth in the distance to that peg.
	 * When several pegs pass within one frame the sampled position is meaningless, so the average push is used instead.
	 */
	#computeTargetDeflection(wheelAngle, segmentCount) {
		const segmentAngle = TAU / segmentCount;
		const spacing = segmentAngle * FLAPPER_TIP_RADIUS;
		const maxDeflection = Math.min(MAX_TIP_DEFLECTION, spacing * MAX_DEFLECTION_PER_SPACING);
		const pushLength = Math.min(PUSH_LENGTH, spacing * MAX_PUSH_LENGTH_PER_SPACING);

		const distanceFromPeg = (getPointerAngleInWheel(wheelAngle) % segmentAngle) * FLAPPER_TIP_RADIUS;
		const sampledPush = Math.max(0, 1 - distanceFromPeg / pushLength);
		const averagePush = pushLength / (2 * spacing);
		const segmentsPerFrame = Math.abs(wheelAngle - this.#previousWheelAngle) / segmentAngle;
		const averagingWeight = THREE.MathUtils.clamp((segmentsPerFrame - 0.5) / 0.5, 0, 1);

		return maxDeflection * THREE.MathUtils.lerp(sampledPush, averagePush, averagingWeight);
	}

	#integrateSpring(deltaSeconds, targetDeflection) {
		const stepCount = Math.max(1, Math.ceil(deltaSeconds / MAX_SUBSTEP_SECONDS));
		const stepSeconds = deltaSeconds / stepCount;
		for (let step = 0; step < stepCount; step++) {
			const acceleration = SPRING_STIFFNESS * (targetDeflection - this.#deflection) - SPRING_DAMPING * this.#velocity;
			this.#velocity += acceleration * stepSeconds;
			this.#deflection += this.#velocity * stepSeconds;
		}
	}

	/** A tapered blade pointing at the wheel centre, its base at the pivot and its tip at local (-FLAPPER_LENGTH, 0). */
	#createArm() {
		const outline = new THREE.Shape();
		outline.moveTo(0, -0.1);
		outline.lineTo(-FLAPPER_LENGTH, -0.025);
		outline.lineTo(-FLAPPER_LENGTH, 0.025);
		outline.lineTo(0, 0.1);
		outline.closePath();
		const geometry = new THREE.ExtrudeGeometry(outline, { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05);
		return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: FLAPPER_COLOR, roughness: 0.4, metalness: 0.1 }));
	}

	#createPivotCap() {
		const geometry = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 32).rotateX(Math.PI / 2);
		return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
	}
}
