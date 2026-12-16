// Small API server: keeps the Claude API key off the phone and only answers app-shaped requests.
import "dotenv/config";
import path from "node:path";
import { appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM, MODE_IDS, AGE_IDS, buildUserPrompt, parseCard } from "./prompt.js";

const PORT = Number(process.env.PORT) || 8787;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const MOCK = process.env.MOCK === "1" || !process.env.ANTHROPIC_API_KEY;
const ORIGINS = (process.env.ALLOWED_ORIGINS ||
  "http://localhost:5173,http://localhost:4173,capacitor://localhost,http://localhost,https://localhost")
  .split(",").map((s) => s.trim()).filter(Boolean);

const anthropic = MOCK ? null : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "8kb" }));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || ORIGINS.includes(origin)) }));

app.get("/api/health", (_req, res) => res.json({ ok: true, mock: MOCK, model: MOCK ? null : MODEL }));

app.use(
  "/api/card",
  rateLimit({ windowMs: 60_000, limit: Number(process.env.RATE_LIMIT_PER_MIN) || 12, standardHeaders: "draft-7", legacyHeaders: false }),
);

const MOCK_CARD = {
  title: "Sulayman (AS) and the ant",
  core_theme: "Sample card (server is in mock mode). Allah let Prophet Sulayman (AS) hear a tiny ant, and he thanked Allah.",
  prop: "Any ants or a crumb trail — crouch down together and watch quietly.",
  script: "Look, tiny ants working together! Prophet Sulayman (AS) heard an ant talk, and he said thank you to Allah. Let's be gentle and say Alhamdulillah.",
  dua: { arabic: "ٱلْحَمْدُ لِلَّٰهِ", transliteration: "Alhamdulillah", meaning: "All praise is for Allah." },
  source: "Quran 27:18–19",
};

app.post("/api/card", async (req, res) => {
  const { mode, age, trigger, another } = req.body || {};
  if (!MODE_IDS.includes(mode) || !AGE_IDS.includes(age)) return res.status(400).json({ error: "Unknown mode or age." });
  if (typeof trigger !== "string" || !trigger.trim() || trigger.length > 300) {
    return res.status(400).json({ error: "Please describe the moment in a short sentence." });
  }
  if (MOCK) return res.json({ card: MOCK_CARD, mock: true });

  try {
    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 800,
      system: SYSTEM,
      messages: [{ role: "user", content: buildUserPrompt({ mode, age, trigger: trigger.trim(), another: !!another }) }],
    });
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const card = parseCard(text);
    if (!card) return res.status(502).json({ error: "The answer came back in an odd shape. Tap Try again." });
    res.json({ card });
  } catch (err) {
    console.error("Claude API error:", err?.status, err?.message);
    const status = err?.status === 429 ? 429 : 502;
    res.status(status).json({ error: status === 429 ? "Busy right now — try again in a minute." : "Couldn't get an answer. Tap Try again." });
  }
});

// In-app "Report" button (Google Play requires reporting of AI-generated content).
// Reports go to the server log and to REPORTS_FILE (one JSON object per line).
const REPORTS_FILE = process.env.REPORTS_FILE || path.join(process.cwd(), "reports.jsonl");
app.post(
  "/api/report",
  rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false }),
  async (req, res) => {
    const { mode, age, trigger, card, reason } = req.body || {};
    if (typeof reason !== "string" || !reason.trim()) return res.status(400).json({ error: "Missing reason." });
    const entry = {
      at: new Date().toISOString(),
      reason: reason.slice(0, 200),
      mode: String(mode || "").slice(0, 20),
      age: String(age || "").slice(0, 20),
      trigger: String(trigger || "").slice(0, 300),
      card: card && typeof card === "object" ? JSON.stringify(card).slice(0, 4000) : "",
    };
    console.log("REPORT", JSON.stringify(entry));
    try { await appendFile(REPORTS_FILE, JSON.stringify(entry) + "\n"); } catch (e) { console.error("Could not save report:", e.message); }
    res.json({ ok: true });
  },
);

// Serve the built web app (npm run build) for a simple one-server web deploy
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
app.use(express.static(dist));
app.get(/^(?!\/api\/).*/, (_req, res, next) => res.sendFile(path.join(dist, "index.html"), (e) => e && next()));

app.listen(PORT, () => {
  console.log(`API on http://localhost:${PORT}  (${MOCK ? "MOCK mode — set ANTHROPIC_API_KEY for real answers" : `model ${MODEL}`})`);
});
