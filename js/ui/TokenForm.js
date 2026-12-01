/** The form where the user pastes their personal access token, opened by the "⚙️" button. */
export class TokenForm {
	#inputElement = document.querySelector("#token-input");
	#submitButton = document.querySelector("#load-button");
	#settingsButton = document.querySelector("#settings-button");
	#formElement = document.querySelector("#token-form");

	constructor() {
		this.#settingsButton.addEventListener("click", () => {
			this.#formElement.hidden = !this.#formElement.hidden;
		});
	}

	setToken(token) {
		this.#inputElement.value = token;
	}

	/** Draws the eye to the "⚙️" button, e.g. while there is no token yet. */
	setHighlighted(isHighlighted) {
		this.#settingsButton.classList.toggle("is-highlighted", isHighlighted);
	}

	/** Calls handler with the trimmed token each time the user submits a non-empty one; the form closes meanwhile. */
	onTokenSubmitted(handler) {
		this.#submitButton.addEventListener("click", () => {
			const token = this.#inputElement.value.trim();
			if (token !== "") {
				this.#formElement.hidden = true;
				handler(token);
			}
		});
	}

	/** Shows the form, e.g. because the token was refused. */
	openSettings() {
		this.#formElement.hidden = false;
	}
}
