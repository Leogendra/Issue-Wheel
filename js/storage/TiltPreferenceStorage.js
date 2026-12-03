const STORAGE_KEY = "github-wheel.tilt";

/** Persists the tilt of the wheel chosen by the user, in radians, in the browser's localStorage. */
export class TiltPreferenceStorage {
	/** Returns the saved tilt, or null when the user has never moved the slider. */
	loadTilt() {
		const tilt = Number.parseFloat(localStorage.getItem(STORAGE_KEY));
		return Number.isFinite(tilt) ? tilt : null;
	}

	saveTilt(tilt) {
		localStorage.setItem(STORAGE_KEY, String(tilt));
	}
}
