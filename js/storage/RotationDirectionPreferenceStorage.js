const STORAGE_KEY = "github-wheel.rotation-direction";

/** Persists the id of the rotation direction the user picked for the wheel, in the browser's localStorage. */
export class RotationDirectionPreferenceStorage {
	/** @returns {string | null} null until the user picks a rotation direction */
	loadRotationDirectionId() {
		return localStorage.getItem(STORAGE_KEY);
	}

	saveRotationDirectionId(rotationDirectionId) {
		localStorage.setItem(STORAGE_KEY, rotationDirectionId);
	}
}
