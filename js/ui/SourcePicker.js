/** The list where the user picks what the wheel is filled with, e.g. the issues they created. */
export class SourcePicker {
	#selectElement = document.querySelector("#source-select");

	/** `sources` are `{ id, label }` entries; the first one is selected. */
	setSources(sources) {
		this.#selectElement.replaceChildren(...sources.map(({ id, label }) => new Option(label, id)));
	}

	get selectedId() {
		return this.#selectElement.value;
	}

	/** Disables the list while the wheel cannot be rebuilt, e.g. when it is spinning. */
	setInteractive(isInteractive) {
		this.#selectElement.disabled = !isInteractive;
	}

	/** Calls handler with the id of the chosen source each time the user changes it. */
	onChanged(handler) {
		this.#selectElement.addEventListener("change", () => handler(this.#selectElement.value));
	}
}
