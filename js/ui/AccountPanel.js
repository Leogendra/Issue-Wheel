const CONNECT_LABEL = "Connect and load my issues";
const CHECKING_LABEL = "Checking with GitHub…";
const DISCONNECT_LABEL = "Disconnect";
const CONFIRM_DISCONNECT_LABEL = "Confirm?";
const CONFIRM_DISCONNECT_DELAY_MS = 3000;

/**
 * Everything about the GitHub account in the card. It shows one of three views at a time:
 * the onboarding guide where the user pastes a token, the pick block, or the account view opened by the gear button.
 */
export class AccountPanel {
	#headerElement = document.querySelector("#card-header");
	#onboardingElement = document.querySelector("#onboarding");
	#connectedElement = document.querySelector("#connected");
	#accountElement = document.querySelector("#account");
	#settingsButton = document.querySelector("#settings-button");
	#loginElement = document.querySelector("#account-login");
	#disconnectButton = document.querySelector("#disconnect-button");
	#formElement = document.querySelector("#token-form");
	#inputElement = document.querySelector("#token-input");
	#revealButton = document.querySelector("#reveal-button");
	#connectButton = document.querySelector("#connect-button");
	#errorElement = document.querySelector("#token-error");
	#errorMessageElement = document.querySelector("#token-error-message");
	#errorHintElement = document.querySelector("#token-error-hint");
	#createStepElement = document.querySelector("#step-create");
	#pasteStepElement = document.querySelector("#step-paste");
	#isConnected = false;
	#isChecking = false;
	#disarmTimer = null;

	constructor() {
		this.#settingsButton.addEventListener("click", () => this.#toggleAccountView());
		this.#disconnectButton.addEventListener("blur", () => this.#disarmDisconnect());
		this.#revealButton.addEventListener("click", () => this.#toggleTokenVisibility());
		this.#inputElement.addEventListener("input", () => {
			this.#clearError();
			this.#updateSteps();
		});
	}

	setToken(token) {
		this.#inputElement.value = token;
		this.#updateSteps();
	}

	/** Shows the guide; a token already typed stays in the field. */
	showOnboarding() {
		this.#isConnected = false;
		this.#show(this.#onboardingElement);
		this.#headerElement.hidden = true;
		this.#settingsButton.hidden = true;
		this.#updateSteps();
	}

	/** Shows the pick block and the header bar with the gear button. */
	showConnected() {
		this.#isConnected = true;
		this.#show(this.#connectedElement);
		this.#headerElement.hidden = false;
		this.#settingsButton.hidden = false;
		this.#settingsButton.setAttribute("aria-expanded", "false");
	}

	setLogin(login) {
		this.#loginElement.textContent = login;
	}

	/** Disables the form while GitHub is asked whether the token is valid. */
	setChecking(isChecking) {
		this.#isChecking = isChecking;
		this.#connectButton.textContent = isChecking ? CHECKING_LABEL : CONNECT_LABEL;
		this.#updateSteps();
	}

	/** Shows what went wrong under the field, and what the user can do about it. */
	showError({ message, hint }) {
		this.#errorMessageElement.textContent = message;
		this.#errorHintElement.textContent = hint;
		this.#errorElement.hidden = false;
		this.#inputElement.setAttribute("aria-invalid", "true");
	}

	/** Disables the gear button while the wheel spins, since it would hide the result. */
	setInteractive(isInteractive) {
		this.#settingsButton.disabled = !isInteractive;
	}

	/** Calls handler with the trimmed token each time the user submits a non-empty one. */
	onTokenSubmitted(handler) {
		this.#formElement.addEventListener("submit", (event) => {
			event.preventDefault();
			const token = this.#inputElement.value.trim();
			if (token === "") {
				this.#inputElement.focus();
			} else {
				handler(token);
			}
		});
	}

	/** Calls handler on a second click of the disconnect button, so that a single misclick does not drop the token. */
	onDisconnectRequested(handler) {
		this.#disconnectButton.addEventListener("click", () => {
			if (this.#disarmTimer === null) {
				this.#armDisconnect();
			} else {
				this.#disarmDisconnect();
				handler();
			}
		});
	}

	#show(visibleElement) {
		this.#disarmDisconnect();
		for (const element of [this.#onboardingElement, this.#connectedElement, this.#accountElement]) {
			element.hidden = element !== visibleElement;
		}
	}

	/** Asks for a second click, and gives up if it does not come within a few seconds. */
	#armDisconnect() {
		this.#disconnectButton.classList.add("is-armed");
		this.#disconnectButton.textContent = CONFIRM_DISCONNECT_LABEL;
		this.#disarmTimer = setTimeout(() => this.#disarmDisconnect(), CONFIRM_DISCONNECT_DELAY_MS);
	}

	#disarmDisconnect() {
		clearTimeout(this.#disarmTimer);
		this.#disarmTimer = null;
		this.#disconnectButton.classList.remove("is-armed");
		this.#disconnectButton.textContent = DISCONNECT_LABEL;
	}

	#toggleAccountView() {
		if (!this.#isConnected) {
			return;
		}
		const isOpening = this.#accountElement.hidden;
		this.#show(isOpening ? this.#accountElement : this.#connectedElement);
		this.#settingsButton.setAttribute("aria-expanded", String(isOpening));
	}

	#toggleTokenVisibility() {
		const isRevealed = this.#inputElement.type === "text";
		this.#inputElement.type = isRevealed ? "password" : "text";
		this.#revealButton.textContent = isRevealed ? "Show" : "Hide";
		this.#revealButton.setAttribute("aria-pressed", String(!isRevealed));
	}

	#clearError() {
		this.#errorElement.hidden = true;
		this.#inputElement.removeAttribute("aria-invalid");
	}

	/** Step 1 is done as soon as the user has something to paste in step 2, which cannot be submitted before that. */
	#updateSteps() {
		const hasToken = this.#inputElement.value.trim() !== "";
		this.#connectButton.disabled = this.#isChecking || !hasToken;
		this.#createStepElement.classList.toggle("is-done", hasToken);
		this.#createStepElement.classList.toggle("is-active", !hasToken);
		this.#pasteStepElement.classList.toggle("is-active", hasToken);
		this.#createStepElement.querySelector(".step-dot").textContent = hasToken ? "✓" : "1";
	}
}
