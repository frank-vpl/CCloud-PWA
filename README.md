<p align="center">
  <img src="assets/logo.png" width="120" alt="CCloud logo">
</p>

<h1 align="center">CCloud PWA</h1>

<p align="center">
  <b>Persian movies &amp; series on the web — installable, synced with the Telegram bot.</b>
</p>

<p align="center">
  <a href="https://pwa.ccloudtvapp.com"><img alt="Live" src="https://img.shields.io/badge/live-pwa.ccloudtvapp.com-fa1031?style=for-the-badge"></a>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js">
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5a0fc8?style=for-the-badge">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-green?style=for-the-badge">
</p>

<p align="center">
  <a href="https://t.me/CCloudTV_bot">🤖 Telegram bot</a> ·
  <a href="https://github.com/frank-vpl/CCloud-Android">📱 Android</a> ·
  <a href="https://github.com/frank-vpl/CCloud-GUI">🖥️ Desktop</a> ·
  <a href="https://github.com/frank-vpl/CCloud-Telegram">💬 Bot source</a>
</p>

---

## ✨ What is this?

**CCloud PWA** is the web edition of CCloud: a fully Persian, right-to-left,
installable progressive web app for browsing movies and series with Persian
subtitles and playing them in VLC — on iPhone, iPad, Android and desktop,
with no app store required.

It is not a standalone site. It is **one account with the
[CCloud Telegram bot](https://t.me/CCloudTV_bot)**: you log in with a code
from the bot, and your history, favorites, subscription and free daily limit
are the same in both places.

## 🚀 Features

- 🔐 **Bot-code login** — register in the Telegram bot, tap «کد ورود», enter the
  one-time code; the session cookie keeps you signed in for **30 days**
- 🔄 **Two-way sync with the bot** — playback history, favorites and deletions
  made on the site appear in the bot and vice versa
- 🎟️ **Shared free limit** — free users get a daily title allowance shared
  between site and bot; all links, qualities and episodes of a title count
  once, re-opening within 7 days is free, teasers are always free
- 👑 **Subscription aware** — profile card with your Telegram name, active
  subscription expiry (Jalali) or unlimited admin status, and a buy/renew
  button that opens the bot's payment screen
- 🔥 **Most-downloaded shelf** — the bot's real download chart, paginated with
  infinite scroll inside search
- 🎬 **Full catalog** — movies, series, genres, countries, sorting by newest /
  year / IMDb score, search, seasons & episodes, director & cast
- ▶️ **VLC everywhere** — iOS x-callback, Android intent, desktop `vlc://`,
  and a Windows `.m3u` hand-off plus a one-time protocol registration file,
  because Windows VLC registers no URL handler by itself
- 📱 **Installable PWA** — home-screen install guides per platform, offline
  shell, Vazirmatn font, dark/light/system themes
- 🖼️ **Original posters** — fullscreen artwork shows the real poster, never a
  cropped cover
- 🛡️ **Private by design** — catalog APIs require login; the bot's internal API
  is loopback-only and never proxied by Nginx

## 🧩 How it fits together

```
Browser / installed PWA
        │  HTTPS
        ▼
   Nginx ──► Next.js (127.0.0.1:48082)
                  │  loopback only
                  ▼
        CCloud Telegram bot (127.0.0.1:48081)
        login codes · sessions · history · favorites · limits
```

The PWA never talks to Telegram directly. Server routes under `app/api/`
proxy the small internal bot API (`/internal/login`, `/internal/session`,
`/internal/history`, `/internal/favorites`, `/internal/record`,
`/internal/popular`) over loopback, so the bot stays the single source of
truth for accounts.

## 🏃 Run it

Requires Node.js ≥ 22.18 (24 recommended).

```sh
npm ci
npm run build
npm start          # http://localhost:3000
```

For development: `npm run dev`. The service worker is only active in
production builds. Do not deploy as a purely static export — the
`/api/catalog`, `/api/art` and auth routes run on the server.

### Environment

Copy `.env.example` to `.env.local` and adjust if needed:

| Variable            | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `CCLOUD_API_ROOT`   | Optional HTTPS catalog root (including `/api`)                 |
| `CCLOUD_CLIENT_KEY` | Server-only catalog client key; empty = public client ID       |
| `CCLOUD_MIRRORS`    | Set to `0` to disable the fallback catalog endpoints           |
| `CCLOUD_BOT_URL`    | Bot internal API base, default `http://127.0.0.1:48081`        |

### Production (Nginx + SSL)

`nginx.example` is a ready reverse-proxy vhost. Point DNS at the server,
issue a free Let's Encrypt certificate with
`certbot --nginx -d pwa.example.com` (auto-renewal included), run the app on
`127.0.0.1:48082`, and reload Nginx. A `Dockerfile` is included too.

> ## ⚠️ Required: run the Telegram bot on the same server
>
> **This PWA does not work on its own.** You must also run the companion
> [CCloud Telegram bot](https://github.com/frank-vpl/CCloud-Telegram) **on the
> same server** and keep the two synced together:
>
> 1. Install and start the bot first, following its README, so its internal
>    API listens on `127.0.0.1:48081`.
> 2. Run this PWA on the same machine (default `127.0.0.1:48082` behind
>    Nginx). If the bot listens elsewhere, set `CCLOUD_BOT_URL` to its
>    loopback address.
> 3. Never expose the bot's internal API to the internet and never proxy it
>    in Nginx — the PWA reaches it over loopback only.
>
> Login codes, 30-day sessions, playback history, **favorites sync**,
> subscription status, the shared free daily limit and the most-downloaded
> chart all live in the bot. Without it running and synced, nobody can log
> in and the catalog stays locked.

## 🗂️ Project structure

```
app/            routes, API handlers (auth, catalog, history, favorites…)
components/     UI: home shelves, browse, search, detail, library, settings
lib/            catalog client, models, VLC platform logic, artwork
public/         icons, fonts, service worker, Windows VLC protocol file
tests/          contract tests + iOS WebKit checks
```

## ✅ Tests

```sh
npm test           # contract tests
npm run typecheck  # TypeScript
npm run test:ios   # Playwright WebKit (iPhone/iPad) checks
```

CI runs all of the above plus a production build on every push.

## 👨‍💻 Developer

**Hossein Pira**

- Telegram: [@h3dev](https://t.me/h3dev)
- GitHub: [@frank-vpl](https://github.com/frank-vpl)
- Email: h3dev.pira@gmail.com

## 📄 License

MIT © 2026 Hossein Pira. The Vazirmatn font is licensed separately under the
SIL Open Font License 1.1 (see `public/licenses/`).
