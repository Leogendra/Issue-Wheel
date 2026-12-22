import * as THREE from "three";
import { WheelFaceBuilder } from "./WheelFaceBuilder.js";
import { PegRing } from "./PegRing.js";
import { Flapper } from "./Flapper.js";
import { WinnerOutline } from "./WinnerOutline.js";
import { HoverHighlight } from "./HoverHighlight.js";
import { CameraRig } from "./CameraRig.js";
import { SegmentPicker } from "./SegmentPicker.js";
import { findSegmentAtPointer } from "./pointer.js";
import { animateSpin, animateWhirl, prefersReducedMotion } from "./spin.js";
import { DEFAULT_WHEEL_TILT } from "./wheelConfig.js";

const NO_SEGMENT = -1;
const ON_SEGMENT_CLASS = "is-on-segment";
const MAX_FRAME_SECONDS = 0.05;
// Share of the spin spent in overview, then travelling to the close-up; the rest of the spin stays in close-up.
const ZOOM_START_PROGRESS = 0.2;
const ZOOM_END_PROGRESS = 0.4;
// The ease-out leaves the wheel visually stopped well before the end of the spin: the outline appears from this progress on.
const OUTLINE_START_PROGRESS = 0.8;
// The whirl is fastest halfway, which is when its new items replace the old ones.
const WHIRL_SWAP_PROGRESS = 0.05;

/** @typedef {{ label: string, color: string | null }} WheelItem The text of a segment and the CSS color of its band; without a color, the segment has no band. */

/** A 3D wheel that only knows a list of items: it renders them and spins to pick one at random. */
export class Wheel {
	#holderElement;
	#frameElement;
	#renderer;
	#scene = new THREE.Scene();
	#camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
	#cameraRig = new CameraRig(this.#camera);
	#tiltGroup = new THREE.Group();
	#faceBuilder = new WheelFaceBuilder();
	#pegRing = new PegRing();
	#flapper = new Flapper();
	#winnerOutline = new WinnerOutline();
	#hoverHighlight = new HoverHighlight();
	#wheelGroup = null;
	#items = [];
	#angle = 0;
	#winnerIndex = NO_SEGMENT;
	#pointedIndex = NO_SEGMENT;
	#hoveredIndex = NO_SEGMENT;
	#hoveredIndexBeforePress = NO_SEGMENT;
	#pressPointerType = null;
	#isSpinning = false;
	#isClockwise = false;
	#segmentPicker;
	#segmentChangedHandlers = [];
	#segmentHoveredHandlers = [];
	#segmentClickedHandlers = [];
	#lastFrameTime = null;
	#spinStartCloseUp = 0;
	#restCloseUpTarget = 0;

	/**
	 * The canvas fills holderElement, typically the whole viewport, so that a zoomed wheel is never cropped; the wheel is framed
	 * as if the canvas were frameElement, the area of the page that is reserved for it.
	 */
	constructor(holderElement, frameElement) {
		this.#holderElement = holderElement;
		this.#frameElement = frameElement;
		this.#renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		this.#renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
		holderElement.appendChild(this.#renderer.domElement);
		this.#segmentPicker = new SegmentPicker(this.#camera, this.#renderer.domElement);

		this.#setUpScene();
		this.#buildWheel();
		this.#listenToPointer();
		this.#resizeCanvas();
		new ResizeObserver(() => this.#resizeCanvas()).observe(holderElement);
		requestAnimationFrame((now) => this.#renderFrame(now));
	}

	get isSpinning() {
		return this.#isSpinning;
	}

	/** True when the camera is, or is heading, to the close-up around the flapper. */
	get isZoomed() {
		return this.#restCloseUpTarget === 1;
	}

	/** Replaces the displayed items and rebuilds the wheel, in overview and with no winner. */
	setItems(items) {
		this.#items = [...items];
		this.#winnerIndex = NO_SEGMENT;
		this.#clearHover();
		this.#winnerOutline.hide();
		this.#cameraRig.setSegmentCount(this.#items.length);
		this.#restCloseUpTarget = 0;
		this.#cameraRig.setCloseUpAmount(0);
		this.#buildWheel();
	}

	/**
	 * Redraws the same items with new labels or colors, e.g. when the colors are turned off: the zoom and the winner are kept.
	 * The items must be as many, and in the same order, as the displayed ones.
	 */
	restyleItems(items) {
		this.#items = [...items];
		this.#buildWheel();
		if (this.#winnerIndex !== NO_SEGMENT) {
			this.#winnerOutline.show(this.#winnerIndex, this.#items.length);
		}
		this.#showHoverHighlight();
	}

	/** Moves the camera to the close-up around the flapper, or back to the overview of the whole wheel; ignored while spinning. */
	setZoomed(isZoomed) {
		if (!this.#isSpinning) {
			this.#restCloseUpTarget = isZoomed ? 1 : 0;
		}
	}

	/** Leans the top of the wheel away from the viewer by `tilt` radians; it takes effect on the next frame, even while spinning. */
	setTilt(tilt) {
		this.#tiltGroup.rotation.x = -tilt;
	}

	/** Makes the wheel turn clockwise or anticlockwise, when it spins and when it whirls; the flapper follows. Ignored while spinning. */
	setClockwise(isClockwise) {
		if (!this.#isSpinning) {
			this.#isClockwise = isClockwise;
		}
	}

	/** Registers a handler called with the index of the segment under the pointer each time it changes while spinning. */
	onSegmentChanged(handler) {
		this.#segmentChangedHandlers.push(handler);
	}

	/**
	 * Registers a handler called with the index of the segment under the mouse or the finger each time it changes, and with null
	 * when it leaves the wheel. A touch stays on its segment until the next touch. Ignored while the wheel moves.
	 */
	onSegmentHovered(handler) {
		this.#segmentHoveredHandlers.push(handler);
	}

	/**
	 * Registers a handler called with the index of a clicked segment. A first touch only hovers the segment; touching it again
	 * clicks it, as does a single touch on the winner. Ignored while the wheel moves.
	 */
	onSegmentClicked(handler) {
		this.#segmentClickedHandlers.push(handler);
	}

	/** Spins the wheel and resolves with the index of the picked item, or null when there is nothing to pick. */
	async spin() {
		if (this.#isSpinning || this.#items.length === 0) {
			return null;
		}
		this.#isSpinning = true;
		this.#winnerIndex = NO_SEGMENT;
		this.#clearHover();
		this.#winnerOutline.hide();
		this.#pointedIndex = findSegmentAtPointer(this.#angle, this.#items.length);
		this.#spinStartCloseUp = this.#cameraRig.closeUpAmount;

		this.#angle = await animateSpin(this.#angle, this.#isClockwise, (angle, progress) => this.#applySpinFrame(angle, progress));
		this.#winnerIndex = findSegmentAtPointer(this.#angle, this.#items.length);
		this.#winnerOutline.show(this.#winnerIndex, this.#items.length);
		this.#restCloseUpTarget = 1;
		this.#isSpinning = false;
		return this.#winnerIndex;
	}

	/**
	 * Whirls the wheel through a few whole turns and swaps in `items` halfway, when the labels are blurred; it stops where it
	 * started, with no winner and the zoom kept. The items must be as many as the displayed ones, e.g. the same in another order.
	 */
	async whirl(items) {
		if (this.#isSpinning) {
			return;
		}
		this.#winnerIndex = NO_SEGMENT;
		this.#clearHover();
		this.#winnerOutline.hide();
		if (prefersReducedMotion) {
			this.restyleItems(items);
			return;
		}
		this.#isSpinning = true;
		let isSwapped = false;
		this.#angle = await animateWhirl(this.#angle, this.#isClockwise, (angle, progress) => {
			this.#angle = angle;
			if (!isSwapped && progress >= WHIRL_SWAP_PROGRESS) {
				isSwapped = true;
				this.restyleItems(items);
			}
		});
		this.#isSpinning = false;
	}

	#setUpScene() {
		this.#scene.add(new THREE.HemisphereLight(0xffffff, 0x8d96b3, 0.85));
		const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
		keyLight.position.set(-5, 7, 12);
		const fillLight = new THREE.DirectionalLight(0xb7c4ff, 0.3);
		fillLight.position.set(7, -4, 5);
		this.#scene.add(keyLight, fillLight);

		this.setTilt(DEFAULT_WHEEL_TILT);
		this.#tiltGroup.add(this.#flapper.object3D);
		this.#scene.add(this.#tiltGroup);
	}

	/** The canvas lets pointer events through, so they are listened to on the frame, the part of the page the wheel is drawn over. */
	#listenToPointer() {
		this.#frameElement.addEventListener("pointermove", (event) => this.#hoverAt(event));
		this.#frameElement.addEventListener("pointerdown", (event) => {
			this.#pressPointerType = event.pointerType;
			this.#hoveredIndexBeforePress = this.#hoveredIndex;
			this.#hoverAt(event);
		});
		this.#frameElement.addEventListener("click", (event) => this.#clickAt(event));
		this.#frameElement.addEventListener("pointerleave", (event) => {
			this.#frameElement.classList.remove(ON_SEGMENT_CLASS);
			// A finger always leaves the frame when it is lifted: its segment has to stay shown.
			if (event.pointerType === "mouse") {
				this.#setHoveredIndex(NO_SEGMENT);
			}
		});
	}

	/** The index of the segment under the screen point, or NO_SEGMENT when it is off the wheel or the wheel moves. */
	#pickAt(clientX, clientY) {
		if (this.#isSpinning || this.#items.length === 0) {
			return NO_SEGMENT;
		}
		return this.#segmentPicker.pick(clientX, clientY, this.#wheelGroup, this.#items.length) ?? NO_SEGMENT;
	}

	#hoverAt({ clientX, clientY }) {
		const index = this.#pickAt(clientX, clientY);
		this.#frameElement.classList.toggle(ON_SEGMENT_CLASS, index !== NO_SEGMENT);
		if (!this.#isSpinning) {
			this.#setHoveredIndex(index);
		}
	}

	/** A touch clicks only the segment the caption already names: the one touched before, or the winner. */
	#clickAt({ clientX, clientY }) {
		const index = this.#pickAt(clientX, clientY);
		if (index === NO_SEGMENT) {
			return;
		}
		const isAlreadyNamed = index === this.#hoveredIndexBeforePress || index === this.#winnerIndex;
		if (this.#pressPointerType !== "touch" || isAlreadyNamed) {
			this.#segmentClickedHandlers.forEach((handler) => handler(index));
		}
	}

	#setHoveredIndex(index) {
		if (index === this.#hoveredIndex) {
			return;
		}
		this.#hoveredIndex = index;
		this.#showHoverHighlight();
		this.#segmentHoveredHandlers.forEach((handler) => handler(index === NO_SEGMENT ? null : index));
	}

	/** Forgets the hovered segment without telling the handlers, because the wheel is about to move or be rebuilt. */
	#clearHover() {
		this.#hoveredIndex = NO_SEGMENT;
		this.#showHoverHighlight();
	}

	#showHoverHighlight() {
		if (this.#hoveredIndex === NO_SEGMENT) {
			this.#hoverHighlight.hide();
		} else {
			this.#hoverHighlight.show(this.#hoveredIndex, this.#items.length);
		}
	}

	#buildWheel() {
		if (this.#wheelGroup) {
			this.#tiltGroup.remove(this.#wheelGroup);
			this.#faceBuilder.dispose(this.#wheelGroup);
			this.#wheelGroup = null;
		}

		const wheelGroup = this.#faceBuilder.build(this.#items);
		if (this.#items.length > 0) {
			wheelGroup.add(this.#pegRing.create(this.#items.length), this.#winnerOutline.create(), this.#hoverHighlight.create());
		}
		this.#wheelGroup = wheelGroup;
		this.#tiltGroup.add(wheelGroup);
	}

	/** The zoom follows the progress of the spin and not its speed, so that it is in place well before the wheel slows down. */
	#applySpinFrame(angle, progress) {
		const zoomProgress = THREE.MathUtils.smoothstep(progress, ZOOM_START_PROGRESS, ZOOM_END_PROGRESS);
		this.#cameraRig.setCloseUpAmount(THREE.MathUtils.lerp(this.#spinStartCloseUp, 1, zoomProgress));

		this.#angle = angle;
		const pointedIndex = findSegmentAtPointer(angle, this.#items.length);
		if (pointedIndex !== this.#pointedIndex) {
			this.#pointedIndex = pointedIndex;
			this.#segmentChangedHandlers.forEach((handler) => handler(pointedIndex));
		}
		if (progress >= OUTLINE_START_PROGRESS) {
			this.#winnerOutline.show(pointedIndex, this.#items.length);
		}
	}

	#resizeCanvas() {
		// The canvas is sized by the stylesheet, so that it never makes its holder grow.
		this.#renderer.setSize(Math.max(this.#holderElement.clientWidth, 1), Math.max(this.#holderElement.clientHeight, 1), false);
	}

	/** Frames the wheel in the frame element wherever it is on the canvas, since the page may have scrolled or been resized. */
	#fitCameraToFrame() {
		const holderBounds = this.#holderElement.getBoundingClientRect();
		const frameBounds = this.#frameElement.getBoundingClientRect();
		const frameWidth = Math.max(frameBounds.width, 1);
		const frameHeight = Math.max(frameBounds.height, 1);

		this.#camera.aspect = frameWidth / frameHeight;
		this.#camera.setViewOffset(
			frameWidth,
			frameHeight,
			holderBounds.left - frameBounds.left,
			holderBounds.top - frameBounds.top,
			Math.max(holderBounds.width, 1),
			Math.max(holderBounds.height, 1),
		);
	}

	/** Returns the seconds since the previous frame, capped so that a background tab does not make the animations jump. */
	#measureFrameSeconds(now) {
		const seconds = this.#lastFrameTime === null ? 0 : Math.min((now - this.#lastFrameTime) / 1000, MAX_FRAME_SECONDS);
		this.#lastFrameTime = now;
		return seconds;
	}

	#renderFrame(now) {
		const deltaSeconds = this.#measureFrameSeconds(now);

		this.#tiltGroup.position.y = prefersReducedMotion ? 0 : Math.sin(now / 900) * 0.05;
		if (this.#wheelGroup) {
			this.#wheelGroup.rotation.z = this.#angle;
		}
		this.#flapper.update(deltaSeconds, this.#angle, this.#items.length, this.#isClockwise);
		this.#winnerOutline.update(deltaSeconds);
		this.#hoverHighlight.update(deltaSeconds);
		if (!this.#isSpinning) {
			this.#cameraRig.easeCloseUpTowards(this.#restCloseUpTarget, deltaSeconds);
		}
		this.#fitCameraToFrame();
		this.#cameraRig.applyFraming();

		this.#renderer.render(this.#scene, this.#camera);
		requestAnimationFrame((time) => this.#renderFrame(time));
	}
}
