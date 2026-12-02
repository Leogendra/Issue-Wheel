const NEUTRAL_COLOR = "#7b8294";
const TOKEN_PROMPT_LABEL = "Click the ⚙️ button";
const TOKEN_PROMPT_SEGMENT_COUNT = 4;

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
	#colorsToggle;
	#sourcePicker;
	#createIssueSource;
	#issues = [];
	#captionContents = [];
	#colorsEnabled = true;

	/** `createIssueSource(token)` returns the IssueSource feeding the wheel, the one currently chosen in the source picker. */
	constructor({ wheel, resultPanel, issueCaption, zoomResetButton, tokenForm, tickSound, colorPalette, colorsToggle, sourcePicker, createIssueSource }) {
		this.#wheel = wheel;
		this.#resultPanel = resultPanel;
		this.#issueCaption = issueCaption;
		this.#zoomResetButton = zoomResetButton;
		this.#tokenForm = tokenForm;
		this.#tickSound = tickSound;
		this.#colorPalette = colorPalette;
		this.#colorsToggle = colorsToggle;
		this.#sourcePicker = sourcePicker;
		this.#createIssueSource = createIssueSource;
		wheel.onSegmentChanged((index) => this.#handleSegmentChanged(index));
		zoomResetButton.setEnabled(false);
		zoomResetButton.onResetRequested(() => this.resetZoom());
	}

	/** Fills the wheel with a few segments telling the user to set a token, since there is no issue to show yet; the wheel cannot be spun. */
	showTokenPrompt() {
		const promptItems = Array.from({ length: TOKEN_PROMPT_SEGMENT_COUNT }, () => ({ label: TOKEN_PROMPT_LABEL, color: NEUTRAL_COLOR }));
		this.#wheel.setItems(promptItems);
		this.#issueCaption.clear();
		this.#zoomResetButton.setEnabled(false);
		this.#resultPanel.setSpinEnabled(false);
		this.#resultPanel.setMessage(TOKEN_PROMPT_LABEL);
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
		this.#colorsToggle.setInteractive(false);
		this.#sourcePicker.setInteractive(false);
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
		this.#colorsToggle.setInteractive(true);
		this.#sourcePicker.setInteractive(true);
	}

	resetZoom() {
		this.#wheel.resetZoom();
		this.#zoomResetButton.setEnabled(this.#wheel.canResetZoom);
	}

	/** Turning the colors off paints every segment in one neutral color and hides the caption's dot; the wheel is rebuilt, so the winner is forgotten. */
	setColorsEnabled(isEnabled) {
		this.#colorsEnabled = isEnabled;
		if (this.#issues.length > 0) {
			this.#showIssues(this.#issues);
		}
	}

	#showIssues(issues) {
		this.#issues = issues;
		this.#captionContents = issues.map((issue) => ({
			color: this.#colorsEnabled ? this.#colorPalette.colorFor(issue.repositoryName) : null,
			repositoryName: issue.repositoryName,
			label: formatIssueLabel(issue),
		}));
		this.#wheel.setItems(this.#captionContents.map(({ label, color }) => ({ label, color: color ?? NEUTRAL_COLOR })));
		this.#issueCaption.clear();
		this.#zoomResetButton.setEnabled(this.#wheel.canResetZoom);
		this.#resultPanel.setSpinEnabled(issues.length > 0);
		this.#resultPanel.setMessage(issues.length > 0 ? `${issues.length} open issue${issues.length > 1 ? "s" : ""}` : "No open issue found.");
	}

	#handleSegmentChanged(index) {
		this.#tickSound.tick();
		this.#issueCaption.show(this.#captionContents[index]);
	}
}
