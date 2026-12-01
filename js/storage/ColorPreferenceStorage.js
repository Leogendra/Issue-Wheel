const STORAGE_KEY = "github-wheel.colors-enabled";

/** Persists whether the user wants the repository colors, in the browser's localStorage; they are on until turned off. */
export class ColorPreferenceStorage {
	loadEnabled() {
		return localStorage.getItem(STORAGE_KEY) !== "false";
	}

	saveEnabled(isEnabled) {
		localStorage.setItem(STORAGE_KEY, String(isEnabled));
	}
}
