# Mommy & Me Islamic Helper

A mobile-first app for Muslim parents. Pick a mode and your child's age, type an everyday moment ("stove", "bedtime", "park"…), and get a short card with:

- **Core theme**
- **Zero-prep prop**
- **Exact script to say out loud**
- **Short du'a / dhikr** (Arabic, transliteration, meaning) with its Quran or hadith source

**Modes:** Prophets & Sunnah · Gentle No-Swap · Playtime Homeschool · Tweens & Teens · Ramadan & Eid
**Ages:** 3yo · 5-7yo · 8-12yo · Teens · All Ages

As you type 2+ letters, suggestion chips appear for the active mode; tap one to send it.

Answers come from Claude (Anthropic) through a small server in `server/`, so the API key never ships inside the app. The server only accepts app-shaped requests (mode + age + a short moment) and is rate-limited.

---

## Project layout

```
index.html              web entry
src/
  App.jsx               the chat screen
  components/Card.jsx   the answer card
  components/Lantern.jsx
  data/triggers.js      modes, ages and all autocomplete suggestions  ← edit suggestions here
  lib/suggest.js        autocomplete matching
  lib/api.js            calls the server
  styles.css
server/
  index.js              Express API: POST /api/card, GET /api/health, serves dist/ too
  prompt.js             Claude instructions (authenticity rules, per-mode guidance)
capacitor.config.json   iOS / Android wrapper settings
.env.example            settings to copy into .env
PRIVACY.md              draft privacy policy (fill in before publishing)
```

## Run it on your computer

Needs [Node.js 18.18+](https://nodejs.org).

```bash
npm install
cp .env.example .env        # then paste your key after ANTHROPIC_API_KEY=
npm run dev                 # app on http://localhost:5173, API on :8787
```

No key yet? Leave it empty — the server runs in **mock mode** and returns a sample card so you can try the app.

Get an API key at [console.anthropic.com](https://console.anthropic.com) (API usage is billed separately from a Claude.ai subscription).

## Push to GitHub

```bash
git remote add origin https://github.com/<your-username>/mommy-and-me-islamic-helper.git
git branch -M main
git push -u origin main
```

Create the empty repository on github.com first (no README/.gitignore, so it doesn't conflict). `.env` is git-ignored — your API key stays on your computer.

---

## Put it on your website

The server serves both the API and the built app, so one web service is enough.

**Option A — its own address (simplest).** Deploy to any Node host (Render, Railway, Fly.io, a VPS):

| Setting | Value |
|---|---|
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Environment variables | `ANTHROPIC_API_KEY`, `ALLOWED_ORIGINS` (add your site, e.g. `https://helper.yoursite.com`) |

Then point a subdomain such as `helper.yoursite.com` at it from your domain settings.

**Option B — inside an existing page.** After Option A, embed it:

```html
<iframe src="https://helper.yoursite.com" title="Mommy & Me Islamic Helper"
        style="width:100%;max-width:480px;height:780px;border:0;border-radius:20px"></iframe>
```

Check `https://<your-server>/api/health` — it shows `"mock": false` once the key is set.

---

## Android (Google Play) and iOS (App Store)

The app is wrapped with [Capacitor](https://capacitorjs.com). Do the website deploy first: the phone app calls your deployed server.

1. Set `VITE_API_URL=https://helper.yoursite.com` in `.env`.
2. Change `appId` in `capacitor.config.json` from `com.example.mommyandme` to your own reverse-domain ID (e.g. `com.yoursite.mommyandme`). **It can't be changed after the first store upload.**
3. Add the native projects once, then commit them:
   ```bash
   npx cap add android      # needs Android Studio
   npx cap add ios          # needs a Mac with Xcode
   ```
4. Build and open:
   ```bash
   npm run cap:android      # then Build > Generate Signed App Bundle (.aab) in Android Studio
   npm run cap:ios          # then Product > Archive in Xcode
   ```
5. App icons and splash screens: `npx @capacitor/assets generate` from a 1024×1024 icon (see Capacitor docs).

### Store checklist

- [ ] **Google Play Console** account (one-time $25). New *personal* accounts must run a closed test with at least 12 testers for 14 days in a row before a public release.
- [ ] **Apple Developer Program** ($99/year) and a Mac for building.
- [ ] A public **privacy policy** URL (start from `PRIVACY.md`).
- [ ] Screenshots, short + full description, a 512×512 icon (Play) and 1024×1024 icon (App Store).
- [ ] Content rating questionnaire, and the Data safety (Play) / App Privacy (Apple) forms: the app sends the typed moment, mode and age to your server and to Anthropic; nothing else is collected.
- [ ] Target audience: **parents** (not the Kids / Families category — children aren't the users).
- [ ] AI-generated content: keep the "confirm with a trusted teacher" notice and give people a way to report a bad answer (e.g. a contact email in the listing).

---

## Customizing

- **Suggestions:** edit the lists in `src/data/triggers.js`.
- **What Claude is told:** `server/prompt.js` (authenticity rules apply to every mode).
- **Model:** `ANTHROPIC_MODEL` in `.env`.
- **Colors:** the variables at the top of `src/styles.css`.

## Authenticity

Claude is instructed to use only the Quran and sahih/hasan hadith with precise references, never invent hadith, never describe or depict any Prophet, and keep du'as to well-known authentic phrases. AI can still make mistakes — have a knowledgeable teacher review a sample of answers before launch, and keep the in-app reminder.
