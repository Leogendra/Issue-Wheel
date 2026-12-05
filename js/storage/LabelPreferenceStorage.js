const STORAGE_KEY = "github-wheel.labels-enabled";

/** Persists whether the user wants the issue labels on the wheel, in the browser's localStorage; they are off until turned on. */
export class LabelPreferenceStorage {
	loadEnabled() {
		return localStorage.getItem(STORAGE_KEY) === "true";
	}

	saveEnabled(isEnabled) {
		localStorage.setItem(STORAGE_KEY, String(isEnabled));
	}
}
