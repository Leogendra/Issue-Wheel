/** The icon button that turns the issue numbers on the wheel's labels on or off. */
export class NumbersToggle {
	#buttonElement = document.querySelector("#numbers-toggle");
	#isEnabled = true;

	setEnabled(isEnabled) {
		this.#isEnabled = isEnabled;
		this.#buttonElement.setAttribute("aria-pressed", String(isEnabled));
		this.#buttonElement.title = isEnabled ? "Numbers: on" : "Numbers: off";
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
