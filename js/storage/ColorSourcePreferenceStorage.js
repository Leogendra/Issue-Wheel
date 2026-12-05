const STORAGE_KEY = "github-wheel.color-source";

/** Persists the id of the color source the user picked for the wheel, in the browser's localStorage. */
export class ColorSourcePreferenceStorage {
	/** @returns {string | null} null until the user picks a color source */
	loadColorSourceId() {
		return localStorage.getItem(STORAGE_KEY);
	}

	saveColorSourceId(colorSourceId) {
		localStorage.setItem(STORAGE_KEY, colorSourceId);
	}
}
