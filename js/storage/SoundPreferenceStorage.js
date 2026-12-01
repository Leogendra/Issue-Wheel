const STORAGE_KEY = "github-wheel.sound-muted";

/** Persists whether the user muted the tick sound, in the browser's localStorage. */
export class SoundPreferenceStorage {
	loadMuted() {
		return localStorage.getItem(STORAGE_KEY) === "true";
	}

	saveMuted(isMuted) {
		localStorage.setItem(STORAGE_KEY, String(isMuted));
	}
}
