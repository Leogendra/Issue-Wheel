import { IssueSource } from "./IssueSource.js";

/** The open issues of the one repository picked in the second list, which offers the repositories that have open issues. */
export class RepositoryIssuesSource extends IssueSource {
	#catalog;
	#getSelectedRepositoryName;

	/** `getSelectedRepositoryName()` is read when the issues are fetched, so it sees the choice made after `fetchChoices()`. */
	constructor(catalog, getSelectedRepositoryName) {
		super();
		this.#catalog = catalog;
		this.#getSelectedRepositoryName = getSelectedRepositoryName;
	}

	async fetchChoices() {
		const repositories = await this.#catalog.load();
		return repositories.map(({ name, issues }) => ({ id: name, label: `${name} (${issues.length})` }));
	}

	async fetchIssues() {
		const repositories = await this.#catalog.load();
		const selected = repositories.find(({ name }) => name === this.#getSelectedRepositoryName());
		return selected?.issues ?? [];
	}
}
