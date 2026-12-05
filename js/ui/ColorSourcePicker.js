/** The list where the user picks what the colors of the wheel and of the caption stand for. */
export class ColorSourcePicker {
	#selectElement = document.querySelector("#color-source-select");

	/** `colorSources` are `{ id, label }` entries. */
	setColorSources(colorSources) {
		this.#selectElement.replaceChildren(...colorSources.map(({ id, label }) => new Option(label, id)));
	}

	setSelected(colorSourceId) {
		this.#selectElement.value = colorSourceId;
	}

	/** Disables the list while the wheel cannot be rebuilt, e.g. when it is spinning. */
	setInteractive(isInteractive) {
		this.#selectElement.disabled = !isInteractive;
	}

	/** Calls handler with the id of the chosen color source each time the user changes it. */
	onChanged(handler) {
		this.#selectElement.addEventListener("change", () => handler(this.#selectElement.value));
	}
}
