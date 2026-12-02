import { GitHubApiError } from "./GitHubApiError.js";

const API_BASE_URL = "https://api.github.com";
const ITEMS_PER_PAGE = 100;
const NEXT_PAGE_PATTERN = /<([^>]+)>;\s*rel="next"/;

/** Generic GitHub REST client: authentication, headers and pagination. It knows nothing about issues. */
export class GitHubClient {
	#token;

	constructor(token) {
		this.#token = token;
	}

	/** Fetches a single resource, e.g. `/user`, and returns its parsed JSON. */
	async getJson(path) {
		const response = await this.#request(`${API_BASE_URL}${path}`);
		return response.json();
	}

	/** Fetches every page of a list endpoint and returns the concatenated items. */
	async getAllPages(path, queryParameters = {}) {
		const query = new URLSearchParams({ ...queryParameters, per_page: ITEMS_PER_PAGE });
		let nextUrl = `${API_BASE_URL}${path}?${query}`;
		const items = [];

		while (nextUrl !== null) {
			const response = await this.#request(nextUrl);
			items.push(...await response.json());
			nextUrl = this.#extractNextPageUrl(response);
		}
		return items;
	}

	async #request(url) {
		const response = await fetch(url, {
			headers: {
				"Accept": "application/vnd.github+json",
				"Authorization": `Bearer ${this.#token}`,
				"X-GitHub-Api-Version": "2022-11-28",
			},
		});
		if (!response.ok) {
			throw new GitHubApiError(response.status, `GitHub API error ${response.status} on ${url}`);
		}
		return response;
	}

	/** Returns the rel="next" URL of the Link header, or null on the last page. The token is never sent outside the API origin. */
	#extractNextPageUrl(response) {
		const match = NEXT_PAGE_PATTERN.exec(response.headers.get("Link") ?? "");
		if (match === null) {
			return null;
		}
		if (!match[1].startsWith(API_BASE_URL)) {
			throw new GitHubApiError(response.status, `Refusing to follow pagination link outside ${API_BASE_URL}`);
		}
		return match[1];
	}
}
