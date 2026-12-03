/** The dock button that zooms on the flapper, or back out to the overview; it is only shown while the wheel holds issues. */
export class ZoomToggleButton {
	#buttonElement = document.querySelector("#zoom-toggle-button");
	#isZoomed = false;

	setAvailable(isAvailable) {
		this.#buttonElement.hidden = !isAvailable;
	}

	/** Disables the button while the camera is driven by something else, e.g. when the wheel is spinning. */
	setInteractive(isInteractive) {
		this.#buttonElement.disabled = !isInteractive;
	}

	/** Shows the action the next click does: zoom out while zoomed, zoom in otherwise. */
	setZoomed(isZoomed) {
		this.#isZoomed = isZoomed;
		this.#buttonElement.dataset.zoomed = String(isZoomed);
		const label = isZoomed ? "Zoom out" : "Zoom in";
		this.#buttonElement.title = label;
		this.#buttonElement.setAttribute("aria-label", label);
	}

	/** Calls handler with the requested zoomed state each time the user clicks the button. */
	onToggled(handler) {
		this.#buttonElement.addEventListener("click", () => handler(!this.#isZoomed));
	}
}
