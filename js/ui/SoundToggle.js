/** The icon button that mutes or unmutes the wheel's tick sound. */
export class SoundToggle {
	#buttonElement = document.querySelector("#sound-toggle");
	#isMuted = false;

	setMuted(isMuted) {
		this.#isMuted = isMuted;
		this.#buttonElement.setAttribute("aria-pressed", String(!isMuted));
		this.#buttonElement.title = isMuted ? "Sound: off" : "Sound: on";
	}

	/** Calls handler with the new muted state each time the user clicks the button. */
	onToggled(handler) {
		this.#buttonElement.addEventListener("click", () => {
			this.setMuted(!this.#isMuted);
			handler(this.#isMuted);
		});
	}
}
