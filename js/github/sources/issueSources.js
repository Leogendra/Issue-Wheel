import { GitHubClient } from "../GitHubClient.js";
import { RepositoriesSource } from "./RepositoriesSource.js";
import { RepositoryCatalog } from "./RepositoryCatalog.js";
import { RepositoryIssuesSource } from "./RepositoryIssuesSource.js";
import { UserIssuesSource } from "./UserIssuesSource.js";

/**
 * The routes offered in the source list; `create({ client, catalog, getSelectedChoiceId })` returns the IssueSource.
 * Add an entry to add a route.
 */
export const ISSUE_SOURCES = [
	{ id: "created", label: "Issues I created", create: ({ client }) => new UserIssuesSource(client, "created") },
	{ id: "assigned", label: "Issues assigned to me", create: ({ client }) => new UserIssuesSource(client, "assigned") },
	{ id: "repositories", label: "Repositories", create: ({ catalog }) => new RepositoriesSource(catalog) },
	{ id: "repository-issues", label: "Issues of a repository", create: ({ catalog, getSelectedChoiceId }) => new RepositoryIssuesSource(catalog, getSelectedChoiceId) },
];

/** Builds the IssueSource of a route. The repositories are fetched once per token, until `forgetRepositories()`. */
export class IssueSourceFactory {
	#catalog = null;
	#catalogToken = null;

	/** `getSelectedChoiceId()` returns the id picked in the second list, if the route has one. */
	create(sourceId, token, getSelectedChoiceId) {
		const client = new GitHubClient(token);
		if (this.#catalogToken !== token) {
			this.#catalog = new RepositoryCatalog(client);
			this.#catalogToken = token;
		}
		return ISSUE_SOURCES.find(({ id }) => id === sourceId).create({ client, catalog: this.#catalog, getSelectedChoiceId });
	}

	/** The next repository list is fetched again, e.g. because the user picked a route. */
	forgetRepositories() {
		this.#catalogToken = null;
	}
}
