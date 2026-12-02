import { IssueSource } from "./IssueSource.js";
import { fetchOpenIssues } from "./fetchOpenIssues.js";

/** Open issues linked to the authenticated user by `filter` ("created" or "assigned"), across every repository they can access. */
export class UserIssuesSource extends IssueSource {
	#client;
	#filter;

	constructor(client, filter) {
		super();
		this.#client = client;
		this.#filter = filter;
	}

	fetchIssues() {
		return fetchOpenIssues(this.#client, this.#filter);
	}
}
