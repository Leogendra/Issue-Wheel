const STORAGE_KEY = "github-wheel.token";

/** Persists the GitHub personal access token in the browser's localStorage. */
export class TokenStorage {
	load() {
		return localStorage.getItem(STORAGE_KEY);
	}

	save(token) {
		localStorage.setItem(STORAGE_KEY, token);
	}

	clear() {
		localStorage.removeItem(STORAGE_KEY);
	}
}
