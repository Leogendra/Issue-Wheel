/** The card under the wheel: result message and spin button state. */
export class ResultPanel {
	#resultElement = document.querySelector("#result");
	#spinButton = document.querySelector("#spin-button");

	setMessage(message) {
		this.#resultElement.textContent = message;
	}

	setSpinEnabled(isEnabled) {
		this.#spinButton.disabled = !isEnabled;
	}

	onSpinRequested(handler) {
		this.#spinButton.addEventListener("click", handler);
	}
}
