/** The button floating on the wheel that brings the camera back to the overview; it is only shown while there is something to reset. */
export class ZoomResetButton {
	#buttonElement = document.querySelector("#zoom-reset-button");

	setEnabled(isEnabled) {
		this.#buttonElement.hidden = !isEnabled;
	}

	onResetRequested(handler) {
		this.#buttonElement.addEventListener("click", handler);
	}
}
