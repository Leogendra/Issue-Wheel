import * as THREE from "three";

/**
 * Builds a wedge from innerRadius to outerRadius whose radial edges are straight lines shifted by halfGap,
 * so the gap between two neighbouring wedges has a constant width of 2 * halfGap.
 */
export function createSectorShape(innerRadius, outerRadius, startAngle, endAngle, halfGap) {
	const shape = new THREE.Shape();
	const edgePoint = (angle, side, distance) => new THREE.Vector2(
		distance * Math.cos(angle) - side * halfGap * Math.sin(angle),
		distance * Math.sin(angle) + side * halfGap * Math.cos(angle),
	);
	const arcAngle = (angle, side, radius) => angle + side * Math.asin(halfGap / radius);
	const innerDistance = Math.sqrt(innerRadius * innerRadius - halfGap * halfGap);
	const outerDistance = Math.sqrt(outerRadius * outerRadius - halfGap * halfGap);

	let point = edgePoint(startAngle, 1, innerDistance);
	shape.moveTo(point.x, point.y);
	point = edgePoint(startAngle, 1, outerDistance);
	shape.lineTo(point.x, point.y);
	shape.absarc(0, 0, outerRadius, arcAngle(startAngle, 1, outerRadius), arcAngle(endAngle, -1, outerRadius), false);
	point = edgePoint(endAngle, -1, innerDistance);
	shape.lineTo(point.x, point.y);
	shape.absarc(0, 0, innerRadius, arcAngle(endAngle, -1, innerRadius), arcAngle(startAngle, 1, innerRadius), true);
	return shape;
}
