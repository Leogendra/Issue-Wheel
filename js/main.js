import { Wheel } from "./wheel/Wheel.js";
import { GitHubClient } from "./github/GitHubClient.js";
import { CreatedIssuesSource } from "./github/sources/CreatedIssuesSource.js";
import { TokenStorage } from "./storage/TokenStorage.js";
import { ResultPanel } from "./ui/ResultPanel.js";
import { TokenForm } from "./ui/TokenForm.js";

const wheel = new Wheel(document.querySelector("#wheel-canvas-holder"));
const resultPanel = new ResultPanel();
const tokenForm = new TokenForm();
const tokenStorage = new TokenStorage();

function formatIssueLabel(issue) {
	return `#${issue.number} ${issue.title}`;
}

/** Swap the source here (or make it selectable) to feed the wheel with other issues, e.g. assigned ones. */
function createIssueSource(token) {
	return new CreatedIssuesSource(new GitHubClient(token));
}

async function loadIssues(token) {
	resultPanel.setSpinEnabled(false);
	resultPanel.setMessage("Loading issues…");
	try {
		const issues = await createIssueSource(token).fetchIssues();
		wheel.setItems(issues.map(formatIssueLabel));
		resultPanel.setIssueCount(issues.length);
		resultPanel.setSpinEnabled(issues.length > 0);
		resultPanel.setMessage(issues.length > 0 ? "Spin the wheel to pick an issue." : "No open issue found.");
	} catch (error) {
		resultPanel.setMessage(`Could not load issues: ${error.message}`);
		tokenForm.openSettings();
	}
}

async function spinWheel() {
	resultPanel.setSpinEnabled(false);
	resultPanel.setMessage("The wheel is spinning…");
	const pickedLabel = await wheel.spin();
	resultPanel.setMessage(pickedLabel ?? "Nothing to pick.");
	resultPanel.setSpinEnabled(true);
}

tokenForm.onTokenSubmitted((token) => {
	tokenStorage.save(token);
	loadIssues(token);
});
resultPanel.onSpinRequested(spinWheel);

const savedToken = tokenStorage.load();
if (savedToken !== null) {
	tokenForm.setToken(savedToken);
	loadIssues(savedToken);
}
