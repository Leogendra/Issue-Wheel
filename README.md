# Issue Wheel

A 3D "wheel of fortune" that fetches your open GitHub issues and lets you spin the wheel to pick the next one to work on.  
The page is available at [https://issue-wheel.gatienh.fr](https://issue-wheel.gatienh.fr/).

## Usage

Serve the folder with any static server (ES modules do not work from `file://`), for example the VS Code Live Server extension or with `python -m http.server 8080`.

1. Open the page. Without a saved token, a two-step guide opens: create the token on GitHub (the link pre-fills its note and `repo` scope), then paste it and click "Connect and load my issues". The token is stored in your browser's `localStorage` and only sent to `https://api.github.com`.
2. Click "Spin the wheel" to pick an issue.
3. Click a segment to open its issue on GitHub in a new tab.

## Settings

The gear panel has these settings, all kept in `localStorage`:

- Source: which issues or repositories fill the wheel
- Order: the order of the segments
- Color: what the colors stand for
- Rotation: the direction the wheel turns
