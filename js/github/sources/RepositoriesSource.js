import { IssueSource } from "./IssueSource.js";

const MESSAGES = {
	winner: "Your next repository:",
	count: (count) => `${count} repositor${count > 1 ? "ies" : "y"} with open issues`,
	none: "No repository with open issues.",
	prompt: "Pick your next repository...",
};

/** One entry per repository that has open issues: the wheel picks a repository, not an issue. */
export class RepositoriesSource extends IssueSource {
	#catalog;

	constructor(catalog) {
		super();
		this.#catalog = catalog;
	}

	get messages() {
		return MESSAGES;
	}

	async fetchIssues() {
		const repositories = await this.#catalog.load();
		return repositories.map(({ name, issues }) => ({
			number: null,
			title: `${name.split("/").pop()} (${issues.length})`,
			repositoryName: name,
			url: `https://github.com/${name}`,
			createdAt: null,
			labels: [],
		}));
	}
}
