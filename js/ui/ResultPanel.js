/** The card under the wheel: result message, issue counter and spin button state. */
export class ResultPanel {
	#resultElement = document.querySelector("#result");
	#countElement = document.querySelector("#issue-count");
	#spinButton = document.querySelector("#spin-button");

	setMessage(message) {
		this.#resultElement.textContent = message;
	}

	setIssueCount(count) {
		this.#countElement.textContent = `${count} issues`;
	}

	setSpinEnabled(isEnabled) {
		this.#spinButton.disabled = !isEnabled;
	}

	onSpinRequested(handler) {
		this.#spinButton.addEventListener("click", handler);
	}
}
