import { IssueSource } from "./IssueSource.js";

/** Open issues created by the authenticated user, across every repository they can access. */
export class CreatedIssuesSource extends IssueSource {
	#client;

	constructor(client) {
		super();
		this.#client = client;
	}

	async fetchIssues() {
		const items = await this.#client.getAllPages("/issues", { filter: "created", state: "open" });
		// The /issues endpoint also returns pull requests: they carry a "pull_request" field.
		return items
			.filter((item) => item.pull_request === undefined)
			.map((item) => ({
				number: item.number,
				title: item.title,
				repositoryName: item.repository.full_name,
				url: item.html_url,
			}));
	}
}
