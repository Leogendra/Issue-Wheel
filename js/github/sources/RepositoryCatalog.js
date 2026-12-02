import { fetchOpenIssues } from "./fetchOpenIssues.js";

/** @typedef {{ name: string, issues: import("./IssueSource.js").Issue[] }} Repository */

/** The repositories that have open issues, fetched once and shared by the routes that need them. */
export class RepositoryCatalog {
	#client;
	#repositories = null;

	constructor(client) {
		this.#client = client;
	}

	/** @returns {Promise<Repository[]>} sorted by name; a failed fetch is not kept, so the next call tries again. */
	load() {
		this.#repositories ??= this.#fetch().catch((error) => {
			this.#repositories = null;
			throw error;
		});
		return this.#repositories;
	}

	async #fetch() {
		const issues = await fetchOpenIssues(this.#client, "all");
		const issuesByRepository = Map.groupBy(issues, (issue) => issue.repositoryName);
		return [...issuesByRepository]
			.map(([name, repositoryIssues]) => ({ name, issues: repositoryIssues }))
			.sort((a, b) => a.name.localeCompare(b.name));
	}
}
