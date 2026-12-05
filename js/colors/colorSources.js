export const REPOSITORY_COLOR_SOURCE_ID = "repository";
export const LABEL_COLOR_SOURCE_ID = "label";

/** What the colors of the wheel stand for, the first one being the default. */
export const COLOR_SOURCES = [
	{ id: REPOSITORY_COLOR_SOURCE_ID, label: "Repository" },
	{ id: LABEL_COLOR_SOURCE_ID, label: "Label" },
];

/** The id when it names a color source; the default one otherwise, e.g. a stale saved preference. */
export function resolveColorSourceId(colorSourceId) {
	return COLOR_SOURCES.some(({ id }) => id === colorSourceId) ? colorSourceId : COLOR_SOURCES[0].id;
}
