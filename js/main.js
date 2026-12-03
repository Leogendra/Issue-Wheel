import { Wheel } from "./wheel/Wheel.js";
import { GitHubClient } from "./github/GitHubClient.js";
import { ISSUE_SOURCES, IssueSourceFactory } from "./github/sources/issueSources.js";
import { TickSound } from "./audio/TickSound.js";
import { RepositoryColorPalette } from "./colors/RepositoryColorPalette.js";
import { ColorPreferenceStorage } from "./storage/ColorPreferenceStorage.js";
import { NumberPreferenceStorage } from "./storage/NumberPreferenceStorage.js";
import { SoundPreferenceStorage } from "./storage/SoundPreferenceStorage.js";
import { TokenStorage } from "./storage/TokenStorage.js";
import { AccountPanel } from "./ui/AccountPanel.js";
import { ColorsToggle } from "./ui/ColorsToggle.js";
import { NumbersToggle } from "./ui/NumbersToggle.js";
import { IssueCaption } from "./ui/IssueCaption.js";
import { ResultPanel } from "./ui/ResultPanel.js";
import { SoundToggle } from "./ui/SoundToggle.js";
import { SourcePicker } from "./ui/SourcePicker.js";
import { ZoomToggleButton } from "./ui/ZoomToggleButton.js";
import { IssueWheelController } from "./app/IssueWheelController.js";

const resultPanel = new ResultPanel();
const accountPanel = new AccountPanel();
const tokenStorage = new TokenStorage();
const soundToggle = new SoundToggle();
const soundPreferenceStorage = new SoundPreferenceStorage();
const tickSound = new TickSound(soundPreferenceStorage.loadMuted());
const colorsToggle = new ColorsToggle();
const colorPreferenceStorage = new ColorPreferenceStorage();
const numbersToggle = new NumbersToggle();
const numberPreferenceStorage = new NumberPreferenceStorage();
const sourcePicker = new SourcePicker();
sourcePicker.setSources(ISSUE_SOURCES);
const issueSourceFactory = new IssueSourceFactory();

const controller = new IssueWheelController({
	wheel: new Wheel(document.querySelector("#wheel-canvas-holder"), document.querySelector("#wheel-frame")),
	resultPanel,
	issueCaption: new IssueCaption(),
	zoomToggleButton: new ZoomToggleButton(),
	accountPanel,
	tokenStorage,
	tickSound,
	colorPalette: new RepositoryColorPalette(),
	colorsToggle,
	numbersToggle,
	sourcePicker,
	createIssueSource: (token) => issueSourceFactory.create(sourcePicker.selectedId, token, () => sourcePicker.selectedChoiceId),
	fetchLogin: async (token) => (await new GitHubClient(token).getJson("/user")).login,
});

soundToggle.setMuted(soundPreferenceStorage.loadMuted());
soundToggle.onToggled((isMuted) => {
	tickSound.setMuted(isMuted);
	soundPreferenceStorage.saveMuted(isMuted);
});

const colorsEnabled = colorPreferenceStorage.loadEnabled();
colorsToggle.setEnabled(colorsEnabled);
controller.setColorsEnabled(colorsEnabled);
colorsToggle.onToggled((isEnabled) => {
	controller.setColorsEnabled(isEnabled);
	colorPreferenceStorage.saveEnabled(isEnabled);
});

const numbersEnabled = numberPreferenceStorage.loadEnabled();
numbersToggle.setEnabled(numbersEnabled);
controller.setNumbersEnabled(numbersEnabled);
numbersToggle.onToggled((isEnabled) => {
	controller.setNumbersEnabled(isEnabled);
	numberPreferenceStorage.saveEnabled(isEnabled);
});

accountPanel.onTokenSubmitted((token) => controller.connect(token));
accountPanel.onDisconnectRequested(() => controller.disconnect());
sourcePicker.onChanged(() => {
	issueSourceFactory.forgetRepositories();
	controller.changeSource();
});
sourcePicker.onChoiceChanged(() => controller.reload());
resultPanel.onSpinRequested(() => controller.spin());

controller.start();
