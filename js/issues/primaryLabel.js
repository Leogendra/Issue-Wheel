const PRIORITY_LABEL_NAME = "bug";
const PRIORITY_LABEL_COLOR = "#d73a4a";

/** True for the label that always wins over the others, whatever its position on the issue. */
export function isPriorityLabel(label) {
	return label.name.toLowerCase() === PRIORITY_LABEL_NAME;
}

/** The label's CSS color; "bug" is always GitHub's default red, whatever color its repository gave it. */
export function labelColor(label) {
	return isPriorityLabel(label) ? PRIORITY_LABEL_COLOR : label.color;
}

/** The label that stands for an issue: "bug" when it has one, otherwise its first label; null when it has none. */
export function primaryLabel(issue) {
	return issue.labels.find(isPriorityLabel) ?? issue.labels[0] ?? null;
}
