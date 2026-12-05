/** The list where the user picks the way the wheel turns when it spins, shuffles or sorts. */
export class RotationDirectionPicker {
	#selectElement = document.querySelector("#rotation-select");

	/** `rotationDirections` are `{ id, label }` entries. */
	setRotationDirections(rotationDirections) {
		this.#selectElement.replaceChildren(...rotationDirections.map(({ id, label }) => new Option(label, id)));
	}

	setSelected(rotationDirectionId) {
		this.#selectElement.value = rotationDirectionId;
	}

	/** Disables the list while the wheel cannot change its way of turning, e.g. when it is spinning. */
	setInteractive(isInteractive) {
		this.#selectElement.disabled = !isInteractive;
	}

	/** Calls handler with the id of the chosen rotation direction each time the user changes it. */
	onChanged(handler) {
		this.#selectElement.addEventListener("change", () => handler(this.#selectElement.value));
	}
}
