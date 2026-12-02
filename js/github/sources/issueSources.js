import { GitHubClient } from "../GitHubClient.js";
import { CreatedIssuesSource } from "./CreatedIssuesSource.js";

/** The routes offered in the source list; `create(token)` returns the IssueSource. Add an entry to add a route. */
export const ISSUE_SOURCES = [
	{ id: "created", label: "Issues I created", create: (token) => new CreatedIssuesSource(new GitHubClient(token)) },
];
