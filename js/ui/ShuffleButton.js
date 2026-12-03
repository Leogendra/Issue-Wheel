/** The button of the settings that puts the issues of the wheel in a random order. */
export class ShuffleButton {
	#buttonElement = document.querySelector("#shuffle-button");

	/** Disables the button while there is nothing to reorder, e.g. when loading or with fewer than two issues. */
	setInteractive(isInteractive) {
		this.#buttonElement.disabled = !isInteractive;
	}

	/** Calls handler each time the user clicks the button. */
	onClicked(handler) {
		this.#buttonElement.addEventListener("click", () => handler());
	}
}
