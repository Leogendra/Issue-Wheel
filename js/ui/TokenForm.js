/** The "GitHub settings" form where the user pastes their personal access token. */
export class TokenForm {
	#inputElement = document.querySelector("#token-input");
	#submitButton = document.querySelector("#load-button");
	#settingsElement = document.querySelector("#settings");

	setToken(token) {
		this.#inputElement.value = token;
	}

	/** Calls handler with the trimmed token each time the user submits a non-empty one. */
	onTokenSubmitted(handler) {
		this.#submitButton.addEventListener("click", () => {
			const token = this.#inputElement.value.trim();
			if (token !== "") {
				handler(token);
			}
		});
	}

	openSettings() {
		this.#settingsElement.open = true;
	}
}
