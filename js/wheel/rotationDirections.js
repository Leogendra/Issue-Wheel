export const ANTICLOCKWISE_ROTATION_ID = "anticlockwise";
export const CLOCKWISE_ROTATION_ID = "clockwise";

/** The ways the wheel can turn, the first one being the default. */
export const ROTATION_DIRECTIONS = [
	{ id: ANTICLOCKWISE_ROTATION_ID, label: "Anticlockwise" },
	{ id: CLOCKWISE_ROTATION_ID, label: "Clockwise" },
];

/** The id when it names a rotation direction; the default one otherwise, e.g. a stale saved preference. */
export function resolveRotationDirectionId(rotationDirectionId) {
	return ROTATION_DIRECTIONS.some(({ id }) => id === rotationDirectionId) ? rotationDirectionId : ROTATION_DIRECTIONS[0].id;
}
