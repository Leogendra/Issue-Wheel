function formatIssueLabel(issue) {
	return `#${issue.number} ${issue.title}`;
}

/** Connects the issue source to the wheel and the UI: loads issues, shows what is under the pointer while spinning, then the winner. */
export class IssueWheelController {
	#wheel;
	#resultPanel;
	#issueCaption;
	#zoomResetButton;
	#tokenForm;
	#tickSound;
	#colorPalette;
	#createIssueSource;
	#captionContents = [];

	/** `createIssueSource(token)` returns the IssueSource feeding the wheel: swap it to pick other issues, e.g. assigned ones. */
	constructor({ wheel, resultPanel, issueCaption, zoomResetButton, tokenForm, tickSound, colorPalette, createIssueSource }) {
		this.#wheel = wheel;
		this.#resultPanel = resultPanel;
		this.#issueCaption = issueCaption;
		this.#zoomResetButton = zoomResetButton;
		this.#tokenForm = tokenForm;
		this.#tickSound = tickSound;
		this.#colorPalette = colorPalette;
		this.#createIssueSource = createIssueSource;
		wheel.onSegmentChanged((index) => this.#handleSegmentChanged(index));
		zoomResetButton.setEnabled(false);
		zoomResetButton.onResetRequested(() => this.resetZoom());
	}

	async loadIssues(token) {
		this.#resultPanel.setSpinEnabled(false);
		this.#resultPanel.setMessage("Loading issues…");
		try {
			const issues = await this.#createIssueSource(token).fetchIssues();
			this.#showIssues(issues);
		} catch (error) {
			this.#resultPanel.setMessage(`Could not load issues: ${error.message}`);
			this.#tokenForm.openSettings();
		}
	}

	async spin() {
		this.#resultPanel.setSpinEnabled(false);
		this.#zoomResetButton.setEnabled(false);
		this.#resultPanel.setMessage("The wheel is spinning…");
		this.#tickSound.prepare();
		const winnerIndex = await this.#wheel.spin();
		if (winnerIndex === null) {
			this.#resultPanel.setMessage("Nothing to pick.");
		} else {
			this.#resultPanel.setMessage("Your next issue:");
			this.#issueCaption.showWinner(this.#captionContents[winnerIndex]);
		}
		this.#resultPanel.setSpinEnabled(true);
		this.#zoomResetButton.setEnabled(this.#wheel.canResetZoom);
	}

	resetZoom() {
		this.#wheel.resetZoom();
		this.#zoomResetButton.setEnabled(this.#wheel.canResetZoom);
	}

	#showIssues(issues) {
		this.#captionContents = issues.map((issue) => ({
			color: this.#colorPalette.colorFor(issue.repositoryName),
			repositoryName: issue.repositoryName,
			label: formatIssueLabel(issue),
		}));
		this.#wheel.setItems(this.#captionContents.map(({ label, color }) => ({ label, color })));
		this.#issueCaption.clear();
		this.#zoomResetButton.setEnabled(this.#wheel.canResetZoom);
		this.#resultPanel.setIssueCount(issues.length);
		this.#resultPanel.setSpinEnabled(issues.length > 0);
		this.#resultPanel.setMessage(issues.length > 0 ? "Spin the wheel to pick an issue." : "No open issue found.");
	}

	#handleSegmentChanged(index) {
		this.#tickSound.tick();
		this.#issueCaption.show(this.#captionContents[index]);
	}
}
