/** @typedef {{ color: string | null, repositoryName: string, issueNumber: number | null, title: string }} CaptionContent */

/** The block under the wheel naming the issue under the pointer (colored dot, repository and issue number, full title), then the winner. */
export class IssueCaption {
	#element = document.querySelector("#caption");
	#swatchElement = document.querySelector("#caption-swatch");
	#repositoryElement = document.querySelector("#caption-repository");
	#titleElement = document.querySelector("#caption-title");

	/** Shows an issue the wheel is passing over; screen readers are not told, since it changes many times per second. */
	show(content) {
		this.#element.setAttribute("aria-live", "off");
		this.#element.classList.remove("is-winner");
		this.#render(content);
	}

	/** Shows the picked issue in full and announces it to screen readers. */
	showWinner(content) {
		this.#element.setAttribute("aria-live", "polite");
		this.#element.classList.add("is-winner");
		this.#render(content);
	}

	clear() {
		this.#element.classList.remove("is-winner");
		this.#swatchElement.hidden = true;
		this.#repositoryElement.textContent = "";
		this.#titleElement.textContent = "";
	}

	#render(content) {
		this.#swatchElement.hidden = content.color === null;
		this.#swatchElement.style.backgroundColor = content.color ?? "";
		this.#repositoryElement.textContent = content.issueNumber === null ? content.repositoryName : `${content.repositoryName} #${content.issueNumber}`;
		this.#titleElement.textContent = content.title;
	}
}
