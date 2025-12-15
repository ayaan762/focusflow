# FocusFlow

FocusFlow is a lightweight focus toolkit with:
- A Pomodoro-style focus timer
- A simple task list + session notes
- A “distraction blocker” Chrome extension (Manifest V3) that blocks a customizable site list

This repo contains two parts:
- `dashboard/` — React + Vite web dashboard (local-only, saves to LocalStorage)
- `extension/` — Chrome extension that blocks sites using `declarativeNetRequest`

## Quick start (Dashboard)

```bash
cd dashboard
npm install
npm run dev
```

## Install the Chrome Extension (Distraction Blocker)

1) Open Chrome → `chrome://extensions`
2) Enable **Developer mode**
3) Click **Load unpacked**
4) Select the `extension/` folder

### Configure blocked sites
- Click the extension icon → **Options**
- Add domains like:
  - `youtube.com`
  - `instagram.com`
  - `tiktok.com`

## Export/Import blocked list
- In the dashboard → Blocklist → **Export JSON** (copies to clipboard)
- In the extension options → **Import** paste JSON → Import

