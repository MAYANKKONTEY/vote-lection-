<div align="center">

  <img src="favicon.svg" width="72" alt="CHOUDHARY OS logo">

  <h1>CHOUDHARY OS</h1>

  <p><b>A campaign site that boots like an operating system.</b><br>
  Mayank Choudhary for President of the Advanced Tech Club · NIAT</p>

  <p>
    <a href="https://mayankkontey.github.io/vote-lection-/"><img src="https://img.shields.io/badge/▶_Live_site-Open-FF7A1A?style=for-the-badge&labelColor=0E0919" alt="Open the live site"></a>
    <img src="https://img.shields.io/badge/Vanilla-HTML_·_CSS_·_JS-A78BFA?style=for-the-badge&labelColor=0E0919" alt="Vanilla HTML, CSS and JavaScript">
    <img src="https://img.shields.io/badge/Build_step-none-67E8F9?style=for-the-badge&labelColor=0E0919" alt="No build step">
    <img src="https://img.shields.io/github/last-commit/MAYANKKONTEY/vote-lection-?style=for-the-badge&labelColor=0E0919&color=4ADE80" alt="Last commit">
  </p>

  <p>
    <a href="#features">Features</a> ·
    <a href="#quick-start">Quick start</a> ·
    <a href="#how-it-works">How it works</a> ·
    <a href="#edit-the-campaign">Edit</a> ·
    <a href="#deploy">Deploy</a>
  </p>

</div>

<p align="center">
  <a href="https://mayankkontey.github.io/vote-lection-/">
    <img src="assets/img/screenshot.webp" width="100%" alt="CHOUDHARY OS home: a terminal running whoami and ls projects, with missions, labs and the BUILD IT. SHIP IT. SHOW IT. promise in the sidebar">
  </a>
</p>

<h3 align="center">Build it. Ship it. Show it.</h3>

---

## Why

Most club campaigns are a poster and a promise. This one is proof you can click: a terminal you can type into, a real 90-day plan, six labs with missions anyone can start today, and every shipped project linked to its public code. There's even a game you can play right on the site.

<table>
  <tr>
    <td align="center"><b>6</b><br><sub>shipped projects</sub></td>
    <td align="center"><b>20</b><br><sub>apps built with Claude</sub></td>
    <td align="center"><b>6 × 4</b><br><sub>labs × missions</sub></td>
    <td align="center"><b>3</b><br><sub>hidden CTF flags</sub></td>
    <td align="center"><b>0</b><br><sub>frameworks</sub></td>
  </tr>
</table>

## Features

| | |
|---|---|
| ⌨️ **Working terminal** | `help`, `whoami`, `ls projects`, `open issuelens`, `lab ai`, `play`, `neofetch` and more. History (↑/↓), tab completion, three hidden flags |
| 🎮 **XP and missions** | Every visitor gets an operator name and levels up from `VIEWER` to `PRESIDENT'S SQUAD` by exploring. Progress is saved on their device |
| 🚀 **Real projects** | IssueLens, LinkedIn Post Automation, claude-repo-launcher, Ganesha, Build in Public 365 and Creation 100x, each with a code link |
| 🕹️ **Playable game** | [Ganesha: The Divine Quest](play/ganesha/) runs inside the site at `/play/ganesha/` |
| 🧪 **Six labs** | AI & Agents, Full-Stack, Creator, Hackathons, Open Source, Internships. Four missions and a progress bar each (`lab.html?id=ai`) |
| 📣 **Spread the word** | WhatsApp, LinkedIn and X share links, native share sheet, and a printable [QR poster](qr.html) that always points at the live URL |
| 🔗 **Link previews** | Open Graph image, Twitter card and JSON-LD, so the link looks right in WhatsApp and LinkedIn |
| ♿ **Works everywhere** | Responsive down to 320 px, keyboard accessible, respects reduced motion, installable as a PWA |

## Quick start

No install. No build. Clone and serve.

```bash
git clone https://github.com/MAYANKKONTEY/vote-lection-
cd vote-lection-
python3 -m http.server 8000
```

Open **http://localhost:8000**. Any static file server works (`npx serve`, VS Code Live Server, etc.).

## How it works

All content lives in one data file. Every page reads it and renders itself in the browser, and visitor progress stays in `localStorage`, so there's no backend.

```mermaid
flowchart LR
    D["data.js<br/><sub>all campaign content</sub>"] --> C["core.js<br/><sub>XP · toasts · sound · share</sub>"]
    C --> O["os.js<br/><sub>terminal · missions · flags</sub>"]
    C --> H["home.js<br/><sub>campaign sections</sub>"]
    C --> L["lab.js<br/><sub>lab missions</sub>"]
    O --> I["index.html"]
    H --> I
    L --> B["lab.html?id=…"]
    C <--> S[("localStorage<br/><sub>kos_* keys</sub>")]
```

## Edit the campaign

Change one file: [`assets/js/data.js`](assets/js/data.js).

| Field | What it controls |
|---|---|
| `socials` | LinkedIn, WhatsApp, GitHub, Instagram, X and YouTube links |
| `electionDate` | Set it (e.g. `"2026-12-15T10:00:00+05:30"`) to show a live countdown on the ID card |
| `projects` | Project cards and the `ls projects` / `open` commands |
| `claudeApps`, `moreApps` | "Built with Claude" cards. Add a public `url` to turn "demo on request" into a link |
| `plan`, `timeline`, `labs`, `faq` | The plan, the 90-day roadmap, lab missions and FAQ |
| `stats` | Headline numbers. Keep them true |

## Terminal cheat sheet

| Command | Does |
|---|---|
| `help` | list everything |
| `whoami` · `neofetch` | who's running and the system card |
| `open <project>` | details and code link, e.g. `open ganesha` |
| `lab <name>` | `ai` · `dev` · `create` · `hack` · `open` · `career` |
| `play` | launch the game |
| `share` · `qr` · `socials` · `contact` | spread the word |
| `vote` | pledge (stored on your device only) |
| `theme` · `clear` · `history` | CRT scanlines, clear screen, command history |

<details>
<summary><b>🏴 Capture the flag</b></summary>
<br>
Three flags in the form <code>CHOUDHARY{…}</code> are hidden in the terminal. Submit them with <code>submit CHOUDHARY{…}</code>.<br>
Hints: hidden files, root access, and an orange rabbit.
</details>

## Deploy

**GitHub Pages** (free): **Settings → Pages → Deploy from a branch → `main` / root**. It goes live at `https://mayankkontey.github.io/vote-lection-/`.

**Vercel** (one click):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/MAYANKKONTEY/vote-lection-)

> [!NOTE]
> If the final URL changes, update `url` in `data.js` and the absolute URLs in the `<head>` of `index.html`, `robots.txt` and `sitemap.xml`.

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
vercel.json           security + cache headers
```

## Tech stack

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?logo=githubpages&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

Fonts: Syne, JetBrains Mono and Inter (Google Fonts). QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

## Credits

Built with Claude and shipped with [claude-repo-launcher](https://github.com/MAYANKKONTEY/claude-repo-launcher).

> Voting happens through the official NIAT club election process. This site is a campaign page.

---

<div align="center">
  <sub>Built by <b>Mayank Choudhary</b></sub><br>
  <sub>
    <a href="https://www.linkedin.com/in/mayank-kontey-312770370/">LinkedIn</a> ·
    <a href="https://wa.me/919368022282">WhatsApp</a> ·
    <a href="https://github.com/MAYANKKONTEY">GitHub</a> ·
    <a href="https://instagram.com/mayankkontey">Instagram</a>
  </sub>
</div>
