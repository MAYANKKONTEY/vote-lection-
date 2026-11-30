<div align="center">
  <h1>CHOUDHARY OS</h1>
  <p><b>Mayank Choudhary for President of the Advanced Tech Club. A campaign site that works like an operating system.</b></p>

  <a href="https://mayankkontey.github.io/mayank-for-president/"><img src="https://img.shields.io/badge/Live_site-Open-FF7A1A?style=for-the-badge&labelColor=0E0919" alt="Open the live site"></a>
  <img src="https://img.shields.io/badge/HTML_·_CSS_·_JS-no_build_step-A78BFA?style=for-the-badge&labelColor=0E0919" alt="HTML, CSS and JavaScript with no build step">
  <img src="https://img.shields.io/github/last-commit/MAYANKKONTEY/mayank-for-president?style=for-the-badge&labelColor=0E0919&color=4ADE80" alt="Last commit">

  <p><a href="#features">Features</a> · <a href="#quick-start">Quick start</a> · <a href="#edit-the-campaign">Edit the campaign</a> · <a href="#deploy">Deploy</a></p>
</div>

<p align="center">
  <img src="assets/img/screenshot.webp" width="100%" alt="CHOUDHARY OS home: a terminal running whoami and ls projects, with missions, labs and the BUILD IT. SHIP IT. SHOW IT. promise in the sidebar">
</p>

## Why

Most club campaigns are a poster and a promise. This one is proof: a terminal you can type into, a real 90-day plan, six labs with missions anyone can start today, and every project I've shipped linked to its public code. There's even a game I built that you can play on the site.

**Build it. Ship it. Show it.**

## Features

- **Working terminal**: `help`, `whoami`, `ls projects`, `open issuelens`, `lab ai`, `play`, `neofetch` and more, with history (↑/↓), tab completion and three hidden CTF flags
- **XP and missions**: every visitor gets an operator name and levels up from `VIEWER` to `PRESIDENT'S SQUAD` by exploring (saved on their device)
- **Real projects**: IssueLens, LinkedIn Post Automation, claude-repo-launcher, Ganesha, Build in Public 365 and Creation 100x, each with a code link, plus 20 apps and 14 decks, guides and scripts built with Claude
- **Playable game**: [Ganesha: The Divine Quest](play/ganesha/) runs inside the site at `/play/ganesha/`
- **Six labs**: AI & Agents, Full-Stack, Creator, Hackathons, Open Source and Internships, each with four missions and a progress bar (`lab.html?id=ai`)
- **Spread the word**: WhatsApp, LinkedIn and X share links, copy link, native share sheet, and a printable [QR poster](qr.html) that always points at the live URL
- **Link previews**: Open Graph image, Twitter card and JSON-LD, so the link looks right in WhatsApp and LinkedIn
- **Works everywhere**: responsive down to 320 px, keyboard accessible, respects reduced motion, no frameworks and no build step

## Quick start

```bash
git clone https://github.com/MAYANKKONTEY/mayank-for-president
```

```bash
cd mayank-for-president && python3 -m http.server 8000
```

Open http://localhost:8000. Any static file server works.

## Edit the campaign

Everything you'd want to change lives in one file: [`assets/js/data.js`](assets/js/data.js).

| Field | What it controls |
|---|---|
| `socials` | LinkedIn, WhatsApp, GitHub, Instagram, X and YouTube links |
| `electionDate` | Set it (e.g. `"2026-12-15T10:00:00+05:30"`) to show a live countdown on the ID card |
| `projects` | Project cards and the `ls projects` / `open` commands |
| `claudeApps` | "Built with Claude" cards. Add a public `url` to turn "demo on request" into a link |
| `plan`, `timeline`, `labs`, `faq` | The plan, the 90-day roadmap, lab missions and FAQ |
| `stats` | Headline numbers. Keep them true |

## Deploy

**GitHub Pages** (free): repo **Settings → Pages → Deploy from a branch → `main` / root**. The site goes live at `https://mayankkontey.github.io/mayank-for-president/`.

**Vercel** (one click):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/MAYANKKONTEY/mayank-for-president)

If the final URL changes, update `url` in `data.js` and the absolute URLs in the `<head>` of `index.html`, `robots.txt` and `sitemap.xml`.

## Project structure

```
index.html            terminal + campaign page
lab.html              one page per lab (?id=ai|dev|create|hack|open|career)
qr.html               printable QR poster
404.html              terminal-style not-found page
play/ganesha/         Ganesha: The Divine Quest (playable)
assets/js/data.js     ← all campaign content
assets/js/core.js     XP, toasts, sound, sharing, header
assets/js/os.js       terminal, commands, missions, flags
assets/js/home.js     renders the campaign sections
assets/js/lab.js      lab missions + progress
assets/css/style.css  all styles
assets/vendor/        qrcode-generator (MIT, Kazuhiko Arase)
```

## Terminal cheat sheet

| Command | Does |
|---|---|
| `help` | list everything |
| `open <project>` | details and code link, e.g. `open ganesha` |
| `lab <name>` | ai · dev · create · hack · open · career |
| `play` | launch the game |
| `share` · `qr` · `socials` | spread the word |
| `vote` | pledge (stored on your device only) |

The three flags are left as an exercise. Hint: hidden files, root access, and an orange rabbit.

## Credits

Built with Claude and shipped with [claude-repo-launcher](https://github.com/MAYANKKONTEY/claude-repo-launcher). QR codes by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Fonts: Syne, JetBrains Mono and Inter from Google Fonts.

Voting happens through the official NIAT club election process. This site is a campaign page.

<div align="center">
  <sub>Built by <b>Mayank Choudhary</b> · <a href="https://www.linkedin.com/in/mayank-kontey-312770370/">LinkedIn</a> · <a href="https://wa.me/919368022282">WhatsApp</a> · <a href="https://github.com/MAYANKKONTEY">GitHub</a> · <a href="https://instagram.com/mayankkontey">Instagram</a></sub>
</div>
