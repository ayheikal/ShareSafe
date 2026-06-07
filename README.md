# ShareSafe Meeting Privacy (Chrome Extension)

A privacy-focused Chrome extension for screen sharing in Google Meet or Zoom.

## v1 Features

- Tab title privacy: replaces page titles with `🔒 Tab` while the extension is enabled.
- Tab icon privacy: replaces favicons with a transparent icon while the extension is enabled.
- Meet detection: auto-detects meeting tabs for `meet.google.com` and `zoom.us`.
- Meeting mode:
  - Manual toggle from popup.
  - Auto-trigger when a Meet/Zoom tab is detected (if auto-detect is enabled).
- Page blur: applies a full-page CSS blur overlay on non-meeting tabs while meeting mode is active.

## Install (Unpacked)

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder:
   - `d:\Laravel Projects\ShareSafe`

## Usage

1. Pin the extension and open its popup.
2. Keep **Extension enabled** on.
3. Keep **Auto-detect Meet/Zoom** on for automatic behavior.
4. Start a meeting in Meet or Zoom.
5. While meeting mode is active:
   - Meeting tabs stay clear.
   - Other tabs are blurred.
   - Tab titles are masked as `🔒 Tab`.
   - Tab favicons are hidden.

## Shortcut

- `Ctrl+Shift+Y` on Windows/Linux
- `Command+Shift+Y` on macOS
- Toggles manual meeting mode on and off

## Notes

- Chrome internal pages (`chrome://...`) and some restricted pages do not allow content script injection, so masking/blur cannot be applied there.
- If a website aggressively updates tab titles, this extension continuously enforces the masked title while enabled.
