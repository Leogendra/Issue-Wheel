import { colorComponents } from "../colors/colorComponents.js";
import { isPriorityLabel, labelColor, primaryLabel } from "./primaryLabel.js";

// Below this chroma a label reads as gray, and its hue is meaningless.
const GRAY_CHROMA = 0.1;

/** Returns a copy of `items` in a random order (Fisher–Yates), every order being equally likely. */
function shuffled(items) {
	const copy = [...items];
	for (let index = copy.length - 1; index > 0; index--) {
		const otherIndex = Math.floor(Math.random() * (index + 1));
		[copy[index], copy[otherIndex]] = [copy[otherIndex], copy[index]];
	}
	return copy;
}

/** Colors by hue, from red round to magenta, then the grays from dark to light; same hue, darker first. */
function compareColors(firstColor, secondColor) {
	const first = colorComponents(firstColor);
	const second = colorComponents(secondColor);
	const firstIsGray = first.chroma < GRAY_CHROMA;
	const secondIsGray = second.chroma < GRAY_CHROMA;
	if (firstIsGray !== secondIsGray) {
		return Number(firstIsGray) - Number(secondIsGray);
	}
	if (firstIsGray) {
		return first.lightness - second.lightness;
	}
	return first.hue - second.hue || first.lightness - second.lightness;
}

/** Issues without a label come last, the "bug" label first, the others by color, then by name so that two labels of one color stay apart. */
function compareByPrimaryLabel(first, second) {
	const firstLabel = primaryLabel(first);
	const secondLabel = primaryLabel(second);
	if (firstLabel === null || secondLabel === null) {
		return Number(firstLabel === null) - Number(secondLabel === null);
	}
	if (isPriorityLabel(firstLabel) || isPriorityLabel(secondLabel)) {
		return Number(isPriorityLabel(secondLabel)) - Number(isPriorityLabel(firstLabel));
	}
	return compareColors(labelColor(firstLabel), labelColor(secondLabel)) || firstLabel.name.localeCompare(secondLabel.name);
}

/** Repositories A to Z; inside one, by issue number, or by title when the entries have none (e.g. the "Repositories" route). */
function compareByRepository(first, second) {
	const byRepository = first.repositoryName.localeCompare(second.repositoryName);
	if (byRepository !== 0) {
		return byRepository;
	}
	if (first.number === null || second.number === null) {
		return first.title.localeCompare(second.title);
	}
	return first.number - second.number;
}

/**
 * @typedef {Object} IssueOrder
 * @property {string} id
 * @property {string} label what the order list shows
 * @property {(issues: import("../github/sources/IssueSource.js").Issue[]) => boolean} appliesTo false when the issues lack what the order needs, e.g. the entries of the "Repositories" route have no number
 * @property {(issues: import("../github/sources/IssueSource.js").Issue[]) => import("../github/sources/IssueSource.js").Issue[]} sort returns a new array; the sort is stable, so ties keep their previous order
 */

/** @type {IssueOrder} */
export const RANDOM_ORDER = { id: "random", label: "Random", appliesTo: () => true, sort: shuffled };

/** The orders offered in the order list, the first one being the default. Add an entry to add an order. */
export const ISSUE_ORDERS = [
	RANDOM_ORDER,
	{
		id: "title",
		label: "Alphabetical",
		appliesTo: () => true,
		sort: (issues) => issues.toSorted((first, second) => first.title.localeCompare(second.title)),
	},
	{
		id: "number",
		label: "Issue number",
		appliesTo: (issues) => issues.every(({ number }) => number !== null),
		sort: (issues) => issues.toSorted((first, second) => first.number - second.number),
	},
	{
		id: "created",
		label: "Date created",
		appliesTo: (issues) => issues.every(({ createdAt }) => createdAt !== null),
		sort: (issues) => issues.toSorted((first, second) => first.createdAt - second.createdAt),
	},
	{
		id: "repository",
		label: "Repository",
		appliesTo: () => true,
		sort: (issues) => issues.toSorted(compareByRepository),
	},
	{
		id: "label",
		label: "Label",
		appliesTo: (issues) => issues.some(({ labels }) => labels.length > 0),
		sort: (issues) => issues.toSorted(compareByPrimaryLabel),
	},
];

/** The order of that id; Random when the id is unknown, e.g. a stale saved preference. */
export function findIssueOrder(orderId) {
	return ISSUE_ORDERS.find(({ id }) => id === orderId) ?? RANDOM_ORDER;
}
