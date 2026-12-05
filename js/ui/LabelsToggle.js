/** The icon button that turns the issue labels on the wheel's labels and on the caption on or off. */
export class LabelsToggle {
	#buttonElement = document.querySelector("#labels-toggle");
	#isEnabled = false;

	setEnabled(isEnabled) {
		this.#isEnabled = isEnabled;
		this.#buttonElement.setAttribute("aria-pressed", String(isEnabled));
		this.#buttonElement.title = isEnabled ? "Labels: on" : "Labels: off";
	}

	/** Disables the button while the wheel cannot be rebuilt, e.g. when it is spinning. */
	setInteractive(isInteractive) {
		this.#buttonElement.disabled = !isInteractive;
	}

	/** Calls handler with the new enabled state each time the user clicks the button. */
	onToggled(handler) {
		this.#buttonElement.addEventListener("click", () => {
			this.setEnabled(!this.#isEnabled);
			handler(this.#isEnabled);
		});
	}
}
