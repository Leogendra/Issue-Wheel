/** The list where the user picks the order of the wheel's issues, and the button that draws a new random order. */
export class IssueOrderPicker {
	#selectElement = document.querySelector("#order-select");
	#shuffleButtonElement = document.querySelector("#shuffle-button");
	#isInteractive = false;
	#isShuffleAvailable = false;

	/** `orders` are `{ id, label }` entries. */
	setOrders(orders) {
		this.#selectElement.replaceChildren(...orders.map(({ id, label }) => new Option(label, id)));
	}

	setSelected(orderId) {
		this.#selectElement.value = orderId;
	}

	/** Greys out the orders that cannot apply to the current issues, e.g. the issue number for repositories. */
	setAvailableOrders(orderIds) {
		for (const option of this.#selectElement.options) {
			option.disabled = !orderIds.includes(option.value);
		}
	}

	/** The shuffle button only means something while the order is random. */
	setShuffleAvailable(isAvailable) {
		this.#isShuffleAvailable = isAvailable;
		this.#render();
	}

	/** Disables both controls while there is nothing to reorder or the wheel cannot be rebuilt, e.g. when loading or spinning. */
	setInteractive(isInteractive) {
		this.#isInteractive = isInteractive;
		this.#render();
	}

	/** Calls handler with the id of the chosen order each time the user changes it. */
	onChanged(handler) {
		this.#selectElement.addEventListener("change", () => handler(this.#selectElement.value));
	}

	/** Calls handler each time the user clicks the shuffle button. */
	onShuffleRequested(handler) {
		this.#shuffleButtonElement.addEventListener("click", () => handler());
	}

	#render() {
		this.#selectElement.disabled = !this.#isInteractive;
		this.#shuffleButtonElement.disabled = !this.#isInteractive || !this.#isShuffleAvailable;
	}
}
