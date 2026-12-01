import * as THREE from "three";
import { createSectorShape } from "./sectorShape.js";
import { createLabelTexture } from "./labelTexture.js";
import { createPointer } from "./pointer.js";
import { animateSpin, findWinnerIndex, prefersReducedMotion } from "./spin.js";
import { WHEEL_RADIUS, HUB_RADIUS, WHEEL_DEPTH, WHEEL_TILT, SEGMENT_GAP, WINNER_LIFT, TAU } from "./wheelConfig.js";

const MAX_CANVAS_WIDTH = 560;
const CANVAS_HEIGHT_RATIO = 1.1;
const NO_WINNER = -1;
const BEVEL = { depth: WHEEL_DEPTH, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 };

/** A 3D wheel that only knows a list of labels: it renders them and spins to pick one at random. */
export class Wheel {
	#holderElement;
	#renderer;
	#scene = new THREE.Scene();
	#camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
	#tiltGroup = new THREE.Group();
	#metalMaterial = new THREE.MeshStandardMaterial({ color: 0x3d424f, roughness: 0.45, metalness: 0.35 });
	#backMaterial = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6, metalness: 0.1 });
	#wheelGroup = null;
	#segmentGroups = [];
	#items = [];
	#angle = 0;
	#winnerIndex = NO_WINNER;
	#isSpinning = false;

	constructor(holderElement) {
		this.#holderElement = holderElement;
		this.#renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		this.#renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
		holderElement.appendChild(this.#renderer.domElement);

		this.#setUpScene();
		this.#fitToHolder();
		addEventListener("resize", () => this.#fitToHolder());
		requestAnimationFrame((now) => this.#renderFrame(now));
	}

	get isSpinning() {
		return this.#isSpinning;
	}

	/** Replaces the displayed labels and rebuilds the wheel. */
	setItems(items) {
		this.#items = [...items];
		this.#winnerIndex = NO_WINNER;
		this.#buildWheel();
	}

	/** Spins the wheel and resolves with the picked label, or null when there is nothing to pick. */
	async spin() {
		if (this.#isSpinning || this.#items.length === 0) {
			return null;
		}
		this.#isSpinning = true;
		this.#winnerIndex = NO_WINNER;
		this.#angle = await animateSpin(this.#angle, (angle) => { this.#angle = angle; });
		this.#winnerIndex = findWinnerIndex(this.#angle, this.#items.length);
		this.#isSpinning = false;
		return this.#items[this.#winnerIndex];
	}

	#setUpScene() {
		this.#camera.position.set(0, 0.35, 18);
		this.#scene.add(new THREE.HemisphereLight(0xffffff, 0x8d96b3, 0.85));
		const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
		keyLight.position.set(-5, 7, 12);
		const fillLight = new THREE.DirectionalLight(0xb7c4ff, 0.3);
		fillLight.position.set(7, -4, 5);
		this.#scene.add(keyLight, fillLight);

		this.#tiltGroup.rotation.x = -WHEEL_TILT;
		this.#tiltGroup.add(createPointer());
		this.#scene.add(this.#tiltGroup);
	}

	#buildWheel() {
		if (this.#wheelGroup) {
			this.#tiltGroup.remove(this.#wheelGroup);
			this.#wheelGroup = null;
		}
		this.#segmentGroups = [];
		if (this.#items.length === 0) {
			return;
		}

		this.#wheelGroup = new THREE.Group();
		const segmentAngle = TAU / this.#items.length;
		this.#items.forEach((label, index) => {
			const segmentGroup = this.#createSegment(label, index * segmentAngle, segmentAngle);
			this.#wheelGroup.add(segmentGroup);
			this.#segmentGroups.push(segmentGroup);
		});
		this.#wheelGroup.add(this.#createBackDisc(), this.#createRim(), this.#createHubCap());
		this.#tiltGroup.add(this.#wheelGroup);
	}

	#createSegment(label, startAngle, segmentAngle) {
		const group = new THREE.Group();
		const bevelSize = BEVEL.bevelSize;
		const shape = createSectorShape(HUB_RADIUS + bevelSize, WHEEL_RADIUS - bevelSize, startAngle, startAngle + segmentAngle, SEGMENT_GAP + bevelSize);
		group.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, BEVEL), this.#metalMaterial));
		group.add(this.#createLabelPlane(label, startAngle + segmentAngle / 2, segmentAngle));
		return group;
	}

	#createLabelPlane(label, middleAngle, segmentAngle) {
		const labelStart = HUB_RADIUS + 0.4;
		const labelEnd = WHEEL_RADIUS - 0.12;
		const centerRadius = (labelStart + labelEnd) / 2;
		const planeWidth = labelEnd - labelStart;
		const planeHeight = Math.min(0.55, segmentAngle * centerRadius * 0.6);

		const plane = new THREE.Mesh(
			new THREE.PlaneGeometry(planeWidth, planeHeight),
			new THREE.MeshBasicMaterial({ map: createLabelTexture(label, planeWidth, planeHeight), transparent: true }),
		);
		plane.position.set(centerRadius * Math.cos(middleAngle), centerRadius * Math.sin(middleAngle), WHEEL_DEPTH + 0.045);
		plane.rotation.z = middleAngle;
		return plane;
	}

	#createBackDisc() {
		const disc = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_RADIUS - 0.02, WHEEL_RADIUS - 0.02, WHEEL_DEPTH, 64).rotateX(Math.PI / 2), this.#backMaterial);
		disc.position.z = WHEEL_DEPTH / 2;
		return disc;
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

	#fitToHolder() {
		const width = Math.min(this.#holderElement.clientWidth, MAX_CANVAS_WIDTH);
		const height = Math.round(width * CANVAS_HEIGHT_RATIO);
		this.#renderer.setSize(width, height);
		this.#camera.aspect = width / height;
		this.#camera.updateProjectionMatrix();
	}

	#renderFrame(now) {
		this.#tiltGroup.position.y = prefersReducedMotion ? 0 : Math.sin(now / 900) * 0.05;
		if (this.#wheelGroup) {
			this.#wheelGroup.rotation.z = this.#angle;
		}
		this.#segmentGroups.forEach((group, index) => {
			const targetLift = index === this.#winnerIndex ? WINNER_LIFT : 0;
			group.position.z += (targetLift - group.position.z) * 0.12;
		});
		this.#renderer.render(this.#scene, this.#camera);
		requestAnimationFrame((time) => this.#renderFrame(time));
	}
}
