# Issue Wheel

A 3D "wheel of fortune" that fetches your open GitHub issues and lets you spin the wheel to pick the next one to work on.  
The page is available at [https://issue-wheel.gatienh.fr](https://issue-wheel.gatienh.fr/).

## Setup

No build and no dependency to install. Create a [GitHub personal access token](https://github.com/settings/tokens) (classic, with the `repo` scope to include private repositories): it is stored in your browser's `localStorage` and only sent to `https://api.github.com`.

## Usage

Serve the folder with any static server (ES modules do not work from `file://`), for example the VS Code Live Server extension or with `python -m http.server 8080`.

1. Open the page. Without a saved token, a two-step guide opens: create the token on GitHub (the link pre-fills its note and `repo` scope), then paste it and click "Connect and load my issues". The token is checked against GitHub before it is saved.
2. Click "Spin the wheel" to pick an issue.
3. The gear button shows the connected account, lets you choose what the wheel is filled with and in which order, and lets you disconnect, which removes the token from `localStorage`.

## Sources

The "Source" list in the gear panel offers:

- Issues I created
- Issues assigned to me
- Repositories that have open issues
- Issues of a repository: a second list appears with the repositories that have open issues; the wheel is filled with the issues of the one you pick

## Order

The "Order" list in the gear panel sets the order of the segments (the choice is kept in `localStorage`):

- Random: the shuffle button next to the list draws a new order
- A→Z: by title
- Issue number
- Created (oldest first)
- Label (bug first): issues are grouped by their primary label, which is `bug` when the issue has it and its first label otherwise; issues without a label come last. The color of each segment, and of the caption's dot, is then the GitHub color of that label (issues without a label keep their repository's color)

An order that does not fit the source (the "Repositories" entries have no number, date or label) is greyed out, and the wheel falls back to Random.

Repositories are built from the open issues GitHub returns for `GET /issues?filter=all`, so only repositories you can see through your token appear.