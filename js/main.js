import { Wheel } from "./wheel/Wheel.js";
import { GitHubClient } from "./github/GitHubClient.js";
import { CreatedIssuesSource } from "./github/sources/CreatedIssuesSource.js";
import { TickSound } from "./audio/TickSound.js";
import { RepositoryColorPalette } from "./colors/RepositoryColorPalette.js";
import { ColorPreferenceStorage } from "./storage/ColorPreferenceStorage.js";
import { SoundPreferenceStorage } from "./storage/SoundPreferenceStorage.js";
import { TokenStorage } from "./storage/TokenStorage.js";
import { ColorsToggle } from "./ui/ColorsToggle.js";
import { IssueCaption } from "./ui/IssueCaption.js";
import { ResultPanel } from "./ui/ResultPanel.js";
import { SoundToggle } from "./ui/SoundToggle.js";
import { TokenForm } from "./ui/TokenForm.js";
import { ZoomResetButton } from "./ui/ZoomResetButton.js";
import { IssueWheelController } from "./app/IssueWheelController.js";

const resultPanel = new ResultPanel();
const tokenForm = new TokenForm();
const tokenStorage = new TokenStorage();
const soundToggle = new SoundToggle();
const soundPreferenceStorage = new SoundPreferenceStorage();
const tickSound = new TickSound(soundPreferenceStorage.loadMuted());
const colorsToggle = new ColorsToggle();
const colorPreferenceStorage = new ColorPreferenceStorage();

const controller = new IssueWheelController({
	wheel: new Wheel(document.querySelector("#wheel-canvas-holder"), document.querySelector("#wheel-frame")),
	resultPanel,
	issueCaption: new IssueCaption(),
	zoomResetButton: new ZoomResetButton(),
	tokenForm,
	tickSound,
	colorPalette: new RepositoryColorPalette(),
	colorsToggle,
	createIssueSource: (token) => new CreatedIssuesSource(new GitHubClient(token)),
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

tokenForm.onTokenSubmitted((token) => {
	tokenStorage.save(token);
	tokenForm.setHighlighted(false);
	controller.loadIssues(token);
});
resultPanel.onSpinRequested(() => controller.spin());

const savedToken = tokenStorage.load();
if (savedToken !== null) {
	tokenForm.setToken(savedToken);
	controller.loadIssues(savedToken);
} else {
	tokenForm.setHighlighted(true);
	controller.showTokenPrompt();
}
