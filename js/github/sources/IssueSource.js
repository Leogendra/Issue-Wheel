/**
 * @typedef {Object} Issue
 * @property {number} number
 * @property {string} title
 * @property {string} repositoryName
 * @property {string} url
 */

/**
 * Contract of an issue "route": each implementation decides which GitHub issues it returns
 * (created by me, assigned to me, ...). Add a new subclass to add a new route, the rest of the app does not change.
 */
export class IssueSource {
	/** @returns {Promise<Issue[]>} */
	async fetchIssues() {
		throw new Error(`${this.constructor.name} must implement fetchIssues()`);
	}
}
