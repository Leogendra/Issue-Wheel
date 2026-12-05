/**
 * @typedef {Object} Issue
 * @property {number | null} number null when the entry is not an issue, e.g. a repository
 * @property {string} title
 * @property {string} repositoryName
 * @property {string} url
 * @property {number | null} createdAt milliseconds since the epoch; null when the entry is not an issue
 * @property {{ name: string, color: string }[]} labels `color` is a CSS color, e.g. "#d73a4a"
 */

/**
 * @typedef {Object} Messages what the UI says about the entries of a route
 * @property {string} winner shown above the picked entry
 * @property {(count: number) => string} count
 * @property {string} none
 * @property {string} prompt shown under the wheel until the first spin
 */

/** @type {Messages} */
const ISSUE_MESSAGES = {
	winner: "Your next issue:",
	count: (count) => `${count} open issue${count > 1 ? "s" : ""}`,
	none: "No open issue found.",
	prompt: "Pick your next issue...",
};

/**
 * Contract of an issue "route": each implementation decides which GitHub issues it returns
 * (created by me, assigned to me, ...). Add a new subclass to add a new route, the rest of the app does not change.
 */
export class IssueSource {
	/** @returns {Promise<Issue[]>} */
	async fetchIssues() {
		throw new Error(`${this.constructor.name} must implement fetchIssues()`);
	}

	/** The `{ id, label }` entries of the second list the user picks from before the issues are fetched; null when the route has none. */
	async fetchChoices() {
		return null;
	}

	/** @returns {Messages} */
	get messages() {
		return ISSUE_MESSAGES;
	}
}
