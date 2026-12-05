const STORAGE_KEY = "github-wheel.order";

/** Persists the id of the order the user picked for the wheel, in the browser's localStorage. */
export class OrderPreferenceStorage {
	/** @returns {string | null} null until the user picks an order */
	loadOrderId() {
		return localStorage.getItem(STORAGE_KEY);
	}

	saveOrderId(orderId) {
		localStorage.setItem(STORAGE_KEY, orderId);
	}
}
