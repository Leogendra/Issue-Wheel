const STORAGE_KEY = "github-wheel.numbers-enabled";

/** Persists whether the user wants the issue numbers on the wheel, in the browser's localStorage; they are on until turned off. */
export class NumberPreferenceStorage {
	loadEnabled() {
		return localStorage.getItem(STORAGE_KEY) !== "false";
	}

	saveEnabled(isEnabled) {
		localStorage.setItem(STORAGE_KEY, String(isEnabled));
	}
}
