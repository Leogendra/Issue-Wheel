import { GitHubApiError } from "../github/GitHubApiError.js";

const NEUTRAL_COLOR = "#7b8294";
const TOKEN_PROMPT_LABELS = ["Your issues", "will appear", "on this wheel", "once connected"];
const UNAUTHORIZED_STATUS = 401;

function formatIssueLabel(issue, showNumber) {
	return showNumber && issue.number !== null ? `#${issue.number} ${issue.title}` : issue.title;
}

/** Returns a copy of `items` in a random order (Fisher–Yates), every order being equally likely. */
function shuffled(items) {
	const copy = [...items];
	for (let index = copy.length - 1; index > 0; index--) {
		const otherIndex = Math.floor(Math.random() * (index + 1));
		[copy[index], copy[otherIndex]] = [copy[otherIndex], copy[index]];
	}
	return copy;
}

/** Tells the user why GitHub did not accept the token: a refused token is theirs to fix, anything else is not. */
function describeConnectionError(error) {
	if (error instanceof GitHubApiError && error.status === UNAUTHORIZED_STATUS) {
		return { message: "GitHub refused this token.", hint: "Check that you copied all of it, and that it has not expired or been revoked." };
	}
	return { message: "Could not reach GitHub.", hint: error.message };
}

/** Connects the issue source to the wheel and the UI: loads issues, shows what is under the pointer while spinning, then the winner. */
export class IssueWheelController {
	#wheel;
	#resultPanel;
	#issueCaption;
	#zoomToggleButton;
	#accountPanel;
	#tokenStorage;
	#tickSound;
	#colorPalette;
	#colorsToggle;
	#numbersToggle;
	#sourcePicker;
	#shuffleButton;
	#createIssueSource;
	#fetchLogin;
	#issues = [];
	#messages = null;
	#captionContents = [];
	#winnerIndex = null;
	#colorsEnabled = true;
	#numbersEnabled = true;

	/**
	 * `createIssueSource(token)` returns the IssueSource feeding the wheel, the one currently chosen in the source picker.
	 * `fetchLogin(token)` resolves with the login of the token's owner, and rejects when GitHub does not accept the token.
	 */
	constructor({ wheel, resultPanel, issueCaption, zoomToggleButton, accountPanel, tokenStorage, tickSound, colorPalette, colorsToggle, numbersToggle, sourcePicker, shuffleButton, createIssueSource, fetchLogin }) {
		this.#wheel = wheel;
		this.#resultPanel = resultPanel;
		this.#issueCaption = issueCaption;
		this.#zoomToggleButton = zoomToggleButton;
		this.#accountPanel = accountPanel;
		this.#tokenStorage = tokenStorage;
		this.#tickSound = tickSound;
		this.#colorPalette = colorPalette;
		this.#colorsToggle = colorsToggle;
		this.#numbersToggle = numbersToggle;
		this.#sourcePicker = sourcePicker;
		this.#shuffleButton = shuffleButton;
		this.#createIssueSource = createIssueSource;
		this.#fetchLogin = fetchLogin;
		wheel.onSegmentChanged((index) => this.#handleSegmentChanged(index));
		zoomToggleButton.onToggled((isZoomed) => this.setZoomed(isZoomed));
		shuffleButton.onClicked(() => this.shuffle());
		this.#updateZoomToggleButton();
		this.#updateShuffleButton();
	}

	/** Connects with the saved token, or opens the onboarding guide when there is none. */
	async start() {
		const token = this.#tokenStorage.load();
		if (token === null) {
			this.#showOnboarding();
			return;
		}
		this.#accountPanel.setToken(token);
		this.#accountPanel.showConnected();
		this.#resultPanel.setSpinEnabled(false);
		this.#resultPanel.setMessage("Loading issues…");
		await this.connect(token);
	}

	/** Asks GitHub whether the token is valid; if so, saves it and loads the issues, otherwise goes back to the onboarding guide with the reason. */
	async connect(token) {
		this.#accountPanel.setChecking(true);
		let login;
		try {
			login = await this.#fetchLogin(token);
		} catch (error) {
			this.#showOnboarding();
			this.#accountPanel.showError(describeConnectionError(error));
			return;
		} finally {
			this.#accountPanel.setChecking(false);
		}
		this.#tokenStorage.save(token);
		this.#accountPanel.setLogin(login);
		this.#accountPanel.showConnected();
		await this.#loadIssues(token, { refreshChoices: true });
	}

	/** Forgets the token and goes back to the onboarding guide. */
	disconnect() {
		this.#tokenStorage.clear();
		this.#accountPanel.setToken("");
		this.#showOnboarding();
	}

	/** Loads the issues of another source, and the choices it offers, e.g. the repositories to pick from. */
	async changeSource() {
		const token = this.#tokenStorage.load();
		if (token !== null) {
			await this.#loadIssues(token, { refreshChoices: true });
		}
	}

	/** Loads the issues again with the same source, e.g. because another choice was picked in its list. */
	async reload() {
		const token = this.#tokenStorage.load();
		if (token !== null) {
			await this.#loadIssues(token, { refreshChoices: false });
		}
	}

	/** Fills the wheel with a few segments saying that issues will come, since there is none to show yet; the wheel cannot be spun. */
	#showOnboarding() {
		this.#issues = [];
		this.#captionContents = [];
		this.#winnerIndex = null;
		this.#wheel.setItems(TOKEN_PROMPT_LABELS.map((label) => ({ label, color: NEUTRAL_COLOR })));
		this.#issueCaption.clear();
		this.#updateZoomToggleButton();
		this.#updateShuffleButton();
		this.#resultPanel.setSpinEnabled(false);
		this.#sourcePicker.setInteractive(false);
		this.#accountPanel.showOnboarding();
	}

	/** The lists are locked while loading, so a slow answer cannot overwrite the wheel of a later choice. */
	async #loadIssues(token, { refreshChoices }) {
		this.#resultPanel.setSpinEnabled(false);
		this.#resultPanel.setMessage("Loading issues…");
		this.#sourcePicker.setInteractive(false);
		this.#shuffleButton.setInteractive(false);
		try {
			const source = this.#createIssueSource(token);
			if (refreshChoices) {
				this.#sourcePicker.setChoices(await source.fetchChoices());
			}
			this.#showIssues(await source.fetchIssues(), source.messages);
		} catch (error) {
			this.#resultPanel.setMessage(`Could not load issues: ${error.message}`);
		} finally {
			this.#sourcePicker.setInteractive(true);
			this.#updateShuffleButton();
		}
	}

	async spin() {
		this.#lockControls();
		this.#resultPanel.setMessage("The wheel is spinning…");
		this.#tickSound.prepare();
		this.#winnerIndex = await this.#wheel.spin();
		if (this.#winnerIndex === null) {
			this.#resultPanel.setMessage("Nothing to pick.");
		} else {
			this.#resultPanel.setMessage(this.#messages.winner);
			this.#issueCaption.showWinner(this.#captionContents[this.#winnerIndex]);
		}
		this.#unlockControls();
	}

	/** Whirls the wheel while the same issues are put in a random order; the winner is forgotten, since its segment has moved. */
	async shuffle() {
		if (this.#issues.length < 2 || this.#wheel.isSpinning) {
			return;
		}
		this.#lockControls();
		this.#issues = shuffled(this.#issues);
		this.#winnerIndex = null;
		this.#captionContents = this.#buildCaptionContents();
		this.#issueCaption.showPrompt(this.#messages.prompt);
		this.#resultPanel.setMessage(this.#messages.count(this.#issues.length));
		await this.#wheel.whirl(this.#buildWheelItems());
		this.#unlockControls();
	}

	/** Locks everything that would rebuild or move the wheel while it turns. */
	#lockControls() {
		this.#resultPanel.setSpinEnabled(false);
		this.#zoomToggleButton.setInteractive(false);
		this.#colorsToggle.setInteractive(false);
		this.#numbersToggle.setInteractive(false);
		this.#sourcePicker.setInteractive(false);
		this.#shuffleButton.setInteractive(false);
		this.#accountPanel.setInteractive(false);
	}

	#unlockControls() {
		this.#resultPanel.setSpinEnabled(true);
		this.#zoomToggleButton.setInteractive(true);
		this.#updateZoomToggleButton();
		this.#colorsToggle.setInteractive(true);
		this.#numbersToggle.setInteractive(true);
		this.#sourcePicker.setInteractive(true);
		this.#updateShuffleButton();
		this.#accountPanel.setInteractive(true);
	}

	setZoomed(isZoomed) {
		this.#wheel.setZoomed(isZoomed);
		this.#updateZoomToggleButton();
	}

	/** Turning the colors off paints every segment in one neutral color and hides the caption's dot; the zoom and the winner are kept. */
	setColorsEnabled(isEnabled) {
		this.#colorsEnabled = isEnabled;
		this.#restyleIssues();
	}

	/** Turning the numbers off removes the "#12" in front of the wheel's labels, not from the caption; the zoom and the winner are kept. */
	setNumbersEnabled(isEnabled) {
		this.#numbersEnabled = isEnabled;
		this.#restyleIssues();
	}

	/** The button is only shown while there are issues to zoom on, and offers the opposite of the current zoom. */
	#updateZoomToggleButton() {
		this.#zoomToggleButton.setAvailable(this.#issues.length > 0);
		this.#zoomToggleButton.setZoomed(this.#wheel.isZoomed);
	}

	/** Shuffling needs at least two issues to change anything. */
	#updateShuffleButton() {
		this.#shuffleButton.setInteractive(this.#issues.length > 1);
	}

	#showIssues(issues, messages) {
		this.#issues = issues;
		this.#messages = messages;
		this.#winnerIndex = null;
		this.#captionContents = this.#buildCaptionContents();
		this.#wheel.setItems(this.#buildWheelItems());
		if (issues.length > 0) {
			this.#issueCaption.showPrompt(messages.prompt);
		} else {
			this.#issueCaption.clear();
		}
		this.#updateZoomToggleButton();
		this.#updateShuffleButton();
		this.#resultPanel.setSpinEnabled(issues.length > 0);
		this.#resultPanel.setMessage(issues.length > 0 ? messages.count(issues.length) : messages.none);
	}

	/** Redraws the same issues after a display setting changed, without touching the message, the caption text or the winner. */
	#restyleIssues() {
		if (this.#issues.length === 0) {
			return;
		}
		this.#captionContents = this.#buildCaptionContents();
		this.#wheel.restyleItems(this.#buildWheelItems());
		if (this.#winnerIndex !== null) {
			this.#issueCaption.showWinner(this.#captionContents[this.#winnerIndex]);
		}
	}

	#buildCaptionContents() {
		return this.#issues.map((issue) => ({
			color: this.#colorsEnabled ? this.#colorPalette.colorFor(issue.repositoryName) : null,
			repositoryName: issue.repositoryName,
			issueNumber: issue.number,
			title: issue.title,
		}));
	}

	#buildWheelItems() {
		return this.#issues.map((issue, index) => ({
			label: formatIssueLabel(issue, this.#numbersEnabled),
			color: this.#captionContents[index].color ?? NEUTRAL_COLOR,
		}));
	}

	#handleSegmentChanged(index) {
		this.#tickSound.tick();
		this.#issueCaption.show(this.#captionContents[index]);
	}
}
