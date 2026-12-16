// In the browser during development, /api is proxied to the local server.
// In the iOS/Android app, set VITE_API_URL to your deployed server (e.g. https://api.example.com).
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, { retry = true } = {}) {
    super(message);
    this.retry = retry;
  }
}

export async function fetchCard({ mode, age, trigger, another = false, signal }) {
  let res;
  try {
    res = await fetch(`${BASE}/api/card`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, age, trigger, another }),
      signal,
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Can't reach the server. Check your connection and tap Try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new ApiError("Lots of questions at once — wait a minute, then tap Try again.");
    if (res.status === 400) throw new ApiError(body.error || "That moment couldn't be read. Try wording it differently.", { retry: false });
    throw new ApiError(body.error || "Something went wrong. Tap Try again.");
  }
  if (!body.card || !body.card.script) throw new ApiError("The answer came back in an odd shape. Tap Try again.");
  return body.card;
}

/** Flag an AI answer (Google Play requires in-app reporting of AI-generated content). */
export async function reportCard({ mode, age, trigger, card, reason }) {
  const res = await fetch(`${BASE}/api/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, age, trigger, card, reason }),
  });
  if (!res.ok) throw new Error("report failed");
}
