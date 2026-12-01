/** The button that brings the camera back to the overview of the whole wheel. */
export class ZoomResetButton {
	#buttonElement = document.querySelector("#zoom-reset-button");

	setEnabled(isEnabled) {
		this.#buttonElement.disabled = !isEnabled;
	}

	onResetRequested(handler) {
		this.#buttonElement.addEventListener("click", handler);
	}
}
