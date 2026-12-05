import { Wheel } from "./wheel/Wheel.js";
import { DEFAULT_WHEEL_TILT } from "./wheel/wheelConfig.js";
import { GitHubClient } from "./github/GitHubClient.js";
import { ISSUE_SOURCES, IssueSourceFactory } from "./github/sources/issueSources.js";
import { ISSUE_ORDERS, RANDOM_ORDER } from "./issues/issueOrders.js";
import { ROTATION_DIRECTIONS, resolveRotationDirectionId } from "./wheel/rotationDirections.js";
import { TickSound } from "./audio/TickSound.js";
import { RepositoryColorPalette } from "./colors/RepositoryColorPalette.js";
import { COLOR_SOURCES, resolveColorSourceId } from "./colors/colorSources.js";
import { ColorPreferenceStorage } from "./storage/ColorPreferenceStorage.js";
import { ColorSourcePreferenceStorage } from "./storage/ColorSourcePreferenceStorage.js";
import { LabelPreferenceStorage } from "./storage/LabelPreferenceStorage.js";
import { NumberPreferenceStorage } from "./storage/NumberPreferenceStorage.js";
import { OrderPreferenceStorage } from "./storage/OrderPreferenceStorage.js";
import { RotationDirectionPreferenceStorage } from "./storage/RotationDirectionPreferenceStorage.js";
import { SoundPreferenceStorage } from "./storage/SoundPreferenceStorage.js";
import { TiltPreferenceStorage } from "./storage/TiltPreferenceStorage.js";
import { TokenStorage } from "./storage/TokenStorage.js";
import { AccountPanel } from "./ui/AccountPanel.js";
import { ColorSourcePicker } from "./ui/ColorSourcePicker.js";
import { ColorsToggle } from "./ui/ColorsToggle.js";
import { LabelsToggle } from "./ui/LabelsToggle.js";
import { NumbersToggle } from "./ui/NumbersToggle.js";
import { IssueCaption } from "./ui/IssueCaption.js";
import { ResultPanel } from "./ui/ResultPanel.js";
import { RotationDirectionPicker } from "./ui/RotationDirectionPicker.js";
import { SoundToggle } from "./ui/SoundToggle.js";
import { IssueOrderPicker } from "./ui/IssueOrderPicker.js";
import { SourcePicker } from "./ui/SourcePicker.js";
import { TiltSlider } from "./ui/TiltSlider.js";
import { ZoomToggleButton } from "./ui/ZoomToggleButton.js";
import { IssueWheelController } from "./app/IssueWheelController.js";

const wheel = new Wheel(document.querySelector("#wheel-canvas-holder"), document.querySelector("#wheel-frame"));
const resultPanel = new ResultPanel();
const accountPanel = new AccountPanel();
const tokenStorage = new TokenStorage();
const soundToggle = new SoundToggle();
const soundPreferenceStorage = new SoundPreferenceStorage();
const tickSound = new TickSound(soundPreferenceStorage.loadMuted());
const colorsToggle = new ColorsToggle();
const colorPreferenceStorage = new ColorPreferenceStorage();
const colorSourcePicker = new ColorSourcePicker();
colorSourcePicker.setColorSources(COLOR_SOURCES);
const colorSourcePreferenceStorage = new ColorSourcePreferenceStorage();
const rotationDirectionPicker = new RotationDirectionPicker();
rotationDirectionPicker.setRotationDirections(ROTATION_DIRECTIONS);
const rotationDirectionPreferenceStorage = new RotationDirectionPreferenceStorage();
const numbersToggle = new NumbersToggle();
const numberPreferenceStorage = new NumberPreferenceStorage();
const labelsToggle = new LabelsToggle();
const labelPreferenceStorage = new LabelPreferenceStorage();
const sourcePicker = new SourcePicker();
sourcePicker.setSources(ISSUE_SOURCES);
const issueSourceFactory = new IssueSourceFactory();
const orderPicker = new IssueOrderPicker();
orderPicker.setOrders(ISSUE_ORDERS);
const orderPreferenceStorage = new OrderPreferenceStorage();

const controller = new IssueWheelController({
	wheel,
	resultPanel,
	issueCaption: new IssueCaption(),
	zoomToggleButton: new ZoomToggleButton(),
	accountPanel,
	tokenStorage,
	tickSound,
	colorPalette: new RepositoryColorPalette(),
	colorsToggle,
	colorSourcePicker,
	rotationDirectionPicker,
	numbersToggle,
	labelsToggle,
	sourcePicker,
	orderPicker,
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

const colorSourceId = resolveColorSourceId(colorSourcePreferenceStorage.loadColorSourceId());
colorSourcePicker.setSelected(colorSourceId);
controller.setColorSource(colorSourceId);
colorSourcePicker.onChanged((newColorSourceId) => {
	controller.setColorSource(newColorSourceId);
	colorSourcePreferenceStorage.saveColorSourceId(newColorSourceId);
});

const rotationDirectionId = resolveRotationDirectionId(rotationDirectionPreferenceStorage.loadRotationDirectionId());
rotationDirectionPicker.setSelected(rotationDirectionId);
controller.setRotationDirection(rotationDirectionId);
rotationDirectionPicker.onChanged((newRotationDirectionId) => {
	controller.setRotationDirection(newRotationDirectionId);
	rotationDirectionPreferenceStorage.saveRotationDirectionId(newRotationDirectionId);
});

const numbersEnabled = numberPreferenceStorage.loadEnabled();
numbersToggle.setEnabled(numbersEnabled);
controller.setNumbersEnabled(numbersEnabled);
numbersToggle.onToggled((isEnabled) => {
	controller.setNumbersEnabled(isEnabled);
	numberPreferenceStorage.saveEnabled(isEnabled);
});

const labelsEnabled = labelPreferenceStorage.loadEnabled();
labelsToggle.setEnabled(labelsEnabled);
controller.setLabelsEnabled(labelsEnabled);
labelsToggle.onToggled((isEnabled) => {
	controller.setLabelsEnabled(isEnabled);
	labelPreferenceStorage.saveEnabled(isEnabled);
});

controller.setOrder(orderPreferenceStorage.loadOrderId() ?? RANDOM_ORDER.id);
orderPicker.onChanged((orderId) => {
	controller.setOrder(orderId);
	orderPreferenceStorage.saveOrderId(orderId);
});

const tiltSlider = new TiltSlider();
const tiltPreferenceStorage = new TiltPreferenceStorage();
const tilt = tiltPreferenceStorage.loadTilt() ?? DEFAULT_WHEEL_TILT;
tiltSlider.setTilt(tilt);
wheel.setTilt(tilt);
tiltSlider.onChanged((newTilt) => {
	wheel.setTilt(newTilt);
	tiltPreferenceStorage.saveTilt(newTilt);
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
