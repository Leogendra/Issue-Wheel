# Issue Wheel

A 3D "wheel of fortune" that fetches your open GitHub issues (the ones you created) and lets you spin the wheel to pick the next one to work on. It is a fully static site: HTML, CSS and ES modules, with three.js loaded from a CDN.

## Setup

No build and no dependency to install. Create a [GitHub personal access token](https://github.com/settings/tokens) (classic, with the `repo` scope to include private repositories): it is stored in your browser's `localStorage` and only sent to `https://api.github.com`.

## Usage

Serve the folder with any static server (ES modules do not work from `file://`), for example the VS Code Live Server extension, `python -m http.server 8080`, or by uploading the files to a web host.

1. Open the page, expand "GitHub settings", paste your token and click "Save token and load issues".
2. Click "Spin the wheel" to pick an issue.
