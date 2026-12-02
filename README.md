# Issue Wheel

A 3D "wheel of fortune" that fetches your open GitHub issues you created and lets you spin the wheel to pick the next one to work on. 
It's a fully static site: HTML, CSS and JS with three.js.

## Setup

No build and no dependency to install. Create a [GitHub personal access token](https://github.com/settings/tokens) (classic, with the `repo` scope to include private repositories): it is stored in your browser's `localStorage` and only sent to `https://api.github.com`.

## Usage

Serve the folder with any static server (ES modules do not work from `file://`), for example the VS Code Live Server extension or with `python -m http.server 8080`.

1. Open the page. Without a saved token, a two-step guide opens: create the token on GitHub (the link pre-fills its note and `repo` scope), then paste it and click "Connect and load my issues". The token is checked against GitHub before it is saved.
2. Click "Spin the wheel" to pick an issue.
3. The gear button shows the connected account and lets you disconnect, which removes the token from `localStorage`.