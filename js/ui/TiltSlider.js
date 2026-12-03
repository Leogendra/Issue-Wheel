/** The slider of the settings that leans the wheel back, from facing the viewer to almost lying flat. */
export class TiltSlider {
	#inputElement = document.querySelector("#tilt-slider");

	/** Moves the thumb to `tilt` radians; the input clamps it to its own range. */
	setTilt(tilt) {
		this.#inputElement.value = String(tilt);
	}

	/** Calls handler with the new tilt, in radians, continuously while the user drags the thumb. */
	onChanged(handler) {
		this.#inputElement.addEventListener("input", () => handler(Number(this.#inputElement.value)));
	}
}
