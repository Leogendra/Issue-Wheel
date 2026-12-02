/** The icon button that turns the repository colors of the wheel and of the caption on or off. */
export class ColorsToggle {
	#buttonElement = document.querySelector("#colors-toggle");
	#isEnabled = true;

	setEnabled(isEnabled) {
		this.#isEnabled = isEnabled;
		this.#buttonElement.setAttribute("aria-pressed", String(isEnabled));
		this.#buttonElement.title = isEnabled ? "Colors: on" : "Colors: off";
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
