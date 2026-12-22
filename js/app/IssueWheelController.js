import { GitHubApiError } from "../github/GitHubApiError.js";
import { LABEL_COLOR_SOURCE_ID, REPOSITORY_COLOR_SOURCE_ID } from "../colors/colorSources.js";
import { ISSUE_ORDERS, RANDOM_ORDER, findIssueOrder } from "../issues/issueOrders.js";
import { labelColor, primaryLabel } from "../issues/primaryLabel.js";
import { CLOCKWISE_ROTATION_ID } from "../wheel/rotationDirections.js";

const NEUTRAL_COLOR = "#7b829400";
const UNAUTHORIZED_STATUS = 401;

/** The text of a segment: "#12 [bug, ui] Title", each part left out when its option is off or the issue has nothing to show. */
function formatIssueLabel(issue, { showNumber, showLabels }) {
	const parts = [];
	if (showNumber && issue.number !== null) {
		parts.push(`#${issue.number}`);
	}
	if (showLabels && issue.labels.length > 0) {
		parts.push(`[${issue.labels.map(({ name }) => name).join(", ")}]`);
	}
	parts.push(issue.title);
	return parts.join(" ");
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
	#colorSourcePicker;
	#rotationDirectionPicker;
	#numbersToggle;
	#labelsToggle;
	#sourcePicker;
	#orderPicker;
	#createIssueSource;
	#fetchLogin;
	#orderId = RANDOM_ORDER.id;
	#issues = [];
	#messages = null;
	#captionContents = [];
	#winnerIndex = null;
	#colorsEnabled = true;
	#colorSourceId = REPOSITORY_COLOR_SOURCE_ID;
	#numbersEnabled = true;
	#labelsEnabled = false;

	/**
	 * `createIssueSource(token)` returns the IssueSource feeding the wheel, the one currently chosen in the source picker.
	 * `fetchLogin(token)` resolves with the login of the token's owner, and rejects when GitHub does not accept the token.
	 */
	constructor({ wheel, resultPanel, issueCaption, zoomToggleButton, accountPanel, tokenStorage, tickSound, colorPalette, colorsToggle, colorSourcePicker, rotationDirectionPicker, numbersToggle, labelsToggle, sourcePicker, orderPicker, createIssueSource, fetchLogin }) {
		this.#wheel = wheel;
		this.#resultPanel = resultPanel;
		this.#issueCaption = issueCaption;
		this.#zoomToggleButton = zoomToggleButton;
		this.#accountPanel = accountPanel;
		this.#tokenStorage = tokenStorage;
		this.#tickSound = tickSound;
		this.#colorPalette = colorPalette;
		this.#colorsToggle = colorsToggle;
		this.#colorSourcePicker = colorSourcePicker;
		this.#rotationDirectionPicker = rotationDirectionPicker;
		this.#numbersToggle = numbersToggle;
		this.#labelsToggle = labelsToggle;
		this.#sourcePicker = sourcePicker;
		this.#orderPicker = orderPicker;
		this.#createIssueSource = createIssueSource;
		this.#fetchLogin = fetchLogin;
		wheel.onSegmentChanged((index) => this.#handleSegmentChanged(index));
		wheel.onSegmentHovered((index) => this.#handleSegmentHovered(index));
		wheel.onSegmentClicked((index) => this.#openIssue(index));
		zoomToggleButton.onToggled((isZoomed) => this.setZoomed(isZoomed));
		orderPicker.onShuffleRequested(() => this.reorder());
		this.#updateZoomToggleButton();
		this.#updateOrderPicker();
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

	/** Shows a blank wheel, since there is no issue to show yet; the wheel cannot be spun. */
	#showOnboarding() {
		this.#issues = [];
		this.#captionContents = [];
		this.#winnerIndex = null;
		this.#wheel.setItems([]);
		this.#issueCaption.clear();
		this.#updateZoomToggleButton();
		this.#updateOrderPicker();
		this.#resultPanel.setSpinEnabled(false);
		this.#sourcePicker.setInteractive(false);
		this.#accountPanel.showOnboarding();
	}

	/** The lists are locked while loading, so a slow answer cannot overwrite the wheel of a later choice. */
	async #loadIssues(token, { refreshChoices }) {
		this.#resultPanel.setSpinEnabled(false);
		this.#resultPanel.setMessage("Loading issues…");
		this.#sourcePicker.setInteractive(false);
		this.#orderPicker.setInteractive(false);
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
			this.#updateOrderPicker();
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

	/** Chooses how the issues are ordered, now and each time they are loaded; the saved choice may not apply to every source. */
	async setOrder(orderId) {
		this.#orderId = orderId;
		await this.reorder();
	}

	/** Whirls the wheel while the same issues are put in the chosen order, a new one when it is random; the winner is forgotten, since its segment has moved. */
	async reorder() {
		if (this.#issues.length < 2 || this.#wheel.isSpinning) {
			this.#updateOrderPicker();
			return;
		}
		this.#lockControls();
		this.#issues = this.#sortForWheel(this.#issues);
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
		this.#colorSourcePicker.setInteractive(false);
		this.#rotationDirectionPicker.setInteractive(false);
		this.#numbersToggle.setInteractive(false);
		this.#labelsToggle.setInteractive(false);
		this.#sourcePicker.setInteractive(false);
		this.#orderPicker.setInteractive(false);
		this.#accountPanel.setInteractive(false);
	}

	#unlockControls() {
		this.#resultPanel.setSpinEnabled(true);
		this.#zoomToggleButton.setInteractive(true);
		this.#updateZoomToggleButton();
		this.#colorsToggle.setInteractive(true);
		this.#colorSourcePicker.setInteractive(true);
		this.#rotationDirectionPicker.setInteractive(true);
		this.#numbersToggle.setInteractive(true);
		this.#labelsToggle.setInteractive(true);
		this.#sourcePicker.setInteractive(true);
		this.#updateOrderPicker();
		this.#accountPanel.setInteractive(true);
	}

	setZoomed(isZoomed) {
		this.#wheel.setZoomed(isZoomed);
		this.#updateZoomToggleButton();
	}

	/** Turning the colors off leaves every segment without a color band and hides the caption's dot; the zoom and the winner are kept. */
	setColorsEnabled(isEnabled) {
		this.#colorsEnabled = isEnabled;
		this.#restyleIssues();
	}

	/** Chooses what the colors stand for, the repository or the primary label of each issue; the zoom and the winner are kept. */
	setColorSource(colorSourceId) {
		this.#colorSourceId = colorSourceId;
		this.#restyleIssues();
	}

	/** Chooses the way the wheel turns when it spins and when it whirls on a shuffle or a sort; the items stay where they are. */
	setRotationDirection(rotationDirectionId) {
		this.#wheel.setClockwise(rotationDirectionId === CLOCKWISE_ROTATION_ID);
	}

	/** Turning the numbers off removes the "#12" in front of the wheel's labels, not from the caption; the zoom and the winner are kept. */
	setNumbersEnabled(isEnabled) {
		this.#numbersEnabled = isEnabled;
		this.#restyleIssues();
	}

	/** Turning the labels on adds the issue's GitHub labels, e.g. "[bug, ui]", after the number on the wheel and in the caption; the zoom and the winner are kept. */
	setLabelsEnabled(isEnabled) {
		this.#labelsEnabled = isEnabled;
		this.#restyleIssues();
	}

	/** The button is only shown while there are issues to zoom on, and offers the opposite of the current zoom. */
	#updateZoomToggleButton() {
		this.#zoomToggleButton.setAvailable(this.#issues.length > 0);
		this.#zoomToggleButton.setZoomed(this.#wheel.isZoomed);
	}

	/** The chosen order, or Random when it needs what the issues do not have, e.g. labels. */
	get #effectiveOrder() {
		return this.#orderFor(this.#issues);
	}

	#orderFor(issues) {
		const chosenOrder = findIssueOrder(this.#orderId);
		return chosenOrder.appliesTo(issues) ? chosenOrder : RANDOM_ORDER;
	}

	/** The wheel lays its items out counterclockwise, so the sorted issues are reversed to read clockwise, the first one just below the pointer. */
	#sortForWheel(issues) {
		return this.#orderFor(issues).sort(issues).reverse();
	}

	/** Reordering needs at least two issues to change anything; shuffling again only means something for the random order. */
	#updateOrderPicker() {
		const order = this.#effectiveOrder;
		this.#orderPicker.setAvailableOrders(ISSUE_ORDERS.filter((candidate) => candidate.appliesTo(this.#issues)).map(({ id }) => id));
		this.#orderPicker.setSelected(order.id);
		this.#orderPicker.setShuffleAvailable(order === RANDOM_ORDER);
		this.#orderPicker.setInteractive(this.#issues.length > 1);
	}

	#showIssues(issues, messages) {
		this.#issues = this.#sortForWheel(issues);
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
		this.#updateOrderPicker();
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

	/** The primary label's color when the colors stand for labels, the repository's otherwise; null when the colors are off or the issue has no label to stand for. */
	#colorFor(issue) {
		if (!this.#colorsEnabled) {
			return null;
		}
		if (this.#colorSourceId === LABEL_COLOR_SOURCE_ID) {
			const label = primaryLabel(issue);
			return label === null ? null : labelColor(label);
		}
		return this.#colorPalette.colorFor(issue.repositoryName);
	}

	#buildCaptionContents() {
		return this.#issues.map((issue) => ({
			color: this.#colorFor(issue),
			repositoryName: issue.repositoryName,
			issueNumber: issue.number,
			labelNames: this.#labelsEnabled ? issue.labels.map(({ name }) => name) : [],
			title: issue.title,
		}));
	}

	#buildWheelItems() {
		return this.#issues.map((issue, index) => ({
			label: formatIssueLabel(issue, { showNumber: this.#numbersEnabled, showLabels: this.#labelsEnabled }),
			color: this.#colorsEnabled ? (this.#captionContents[index].color ?? NEUTRAL_COLOR) : null,
		}));
	}

	#handleSegmentChanged(index) {
		this.#tickSound.tick();
		this.#issueCaption.show(this.#captionContents[index]);
	}

	/** Names the issue under the mouse or the finger; when it is on no issue, or on the winner, the caption goes back to what the wheel stands on. */
	#handleSegmentHovered(index) {
		if (index === null || index === this.#winnerIndex) {
			this.#showRestingCaption();
		} else {
			this.#issueCaption.show(this.#captionContents[index]);
		}
	}

	/** Opens the issue on GitHub in a new tab, which cannot reach back to this page. */
	#openIssue(index) {
		window.open(this.#issues[index].url, "_blank", "noopener");
	}

	/** The winner once the wheel has stopped on one, otherwise the hint to spin it. */
	#showRestingCaption() {
		if (this.#winnerIndex === null) {
			this.#issueCaption.showPrompt(this.#messages.prompt);
		} else {
			this.#issueCaption.showWinner(this.#captionContents[this.#winnerIndex]);
		}
	}
}
