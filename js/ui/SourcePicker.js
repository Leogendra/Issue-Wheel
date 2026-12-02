/** The lists where the user picks what the wheel is filled with: the route (e.g. the issues they created) and, for some routes, one of its choices (e.g. a repository). */
export class SourcePicker {
	#selectElement = document.querySelector("#source-select");
	#choiceElement = document.querySelector("#choice-picker");
	#choiceSelectElement = document.querySelector("#choice-select");

	/** `sources` are `{ id, label }` entries; the first one is selected. */
	setSources(sources) {
		this.#selectElement.replaceChildren(...sources.map(({ id, label }) => new Option(label, id)));
	}

	/** Shows the second list with `{ id, label }` entries, the first one selected; null or no entry hides it. */
	setChoices(choices) {
		const entries = choices ?? [];
		this.#choiceSelectElement.replaceChildren(...entries.map(({ id, label }) => new Option(label, id)));
		this.#choiceElement.hidden = entries.length === 0;
	}

	get selectedId() {
		return this.#selectElement.value;
	}

	get selectedChoiceId() {
		return this.#choiceSelectElement.value;
	}

	/** Disables the lists while the wheel cannot be rebuilt, e.g. when it is spinning or loading. */
	setInteractive(isInteractive) {
		this.#selectElement.disabled = !isInteractive;
		this.#choiceSelectElement.disabled = !isInteractive;
	}

	/** Calls handler with the id of the chosen source each time the user changes it. */
	onChanged(handler) {
		this.#selectElement.addEventListener("change", () => handler(this.#selectElement.value));
	}

	/** Calls handler with the id of the chosen choice each time the user changes it. */
	onChoiceChanged(handler) {
		this.#choiceSelectElement.addEventListener("change", () => handler(this.#choiceSelectElement.value));
	}
}
