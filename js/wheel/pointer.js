import * as THREE from "three";
import { WHEEL_RADIUS, WHEEL_DEPTH } from "./wheelConfig.js";

function createArrowTexture() {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 128;
	const context = canvas.getContext("2d");
	context.strokeStyle = "#14151a";
	context.lineWidth = 14;
	context.lineCap = "round";
	context.lineJoin = "round";
	context.beginPath();
	context.moveTo(64, 28);
	context.lineTo(64, 100);
	context.moveTo(34, 70);
	context.lineTo(64, 100);
	context.lineTo(94, 70);
	context.stroke();
	return new THREE.CanvasTexture(canvas);
}

/** Round white marker with a down arrow, placed above the wheel to show the winning segment. */
export function createPointer() {
	const base = new THREE.Mesh(
		new THREE.CylinderGeometry(0.34, 0.34, 0.2, 48).rotateX(Math.PI / 2),
		new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
	);
	const arrow = new THREE.Mesh(
		new THREE.PlaneGeometry(0.4, 0.4),
		new THREE.MeshBasicMaterial({ map: createArrowTexture(), transparent: true }),
	);
	arrow.position.z = 0.105;

	const pointer = new THREE.Group();
	pointer.add(base, arrow);
	pointer.position.set(0, WHEEL_RADIUS + 0.55, WHEEL_DEPTH + 0.3);
	return pointer;
}
