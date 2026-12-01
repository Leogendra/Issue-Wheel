/** Raised when the GitHub API answers with a non-successful HTTP status. */
export class GitHubApiError extends Error {
	constructor(status, message) {
		super(message);
		this.name = "GitHubApiError";
		this.status = status;
	}
}
