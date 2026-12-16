import { LIB } from "../data/triggers.js";

const words = (s) => s.toLowerCase().split(/[^a-z0-9À-ɏ']+/).filter(Boolean);
export const ageTag = (age) => (age === "All Ages" ? "all ages" : age);

/** Up to 4 completions for what the parent has typed (2+ letters), tailored to the mode. */
export function suggest(mode, q, age) {
  const qt = words(q);
  if (q.trim().length < 2 || !qt.length) return [];
  const tag = ageTag(age);
  const scored = [];
  for (const base of LIB[mode] || []) {
    const bw = words(base);
    let score = 0;
    let ok = true;
    for (const t of qt) {
      const i = bw.findIndex((w) => w.startsWith(t));
      if (i === 0) score += 3;
      else if (i > 0) score += 2;
      else if (base.toLowerCase().includes(t)) score += 1;
      else { ok = false; break; }
    }
    if (ok) scored.push({ base, score: score - bw.length * 0.01 });
  }
  scored.sort((a, b) => b.score - a.score);
  const out = scored.slice(0, 4).map((s) => ({ text: `${s.base} — ${tag}`, base: s.base }));
  if (out.length < 3) {
    const typed = q.trim().replace(/\s*—\s*$/, "");
    const cap = typed.charAt(0).toUpperCase() + typed.slice(1);
    if (!out.some((o) => o.base.toLowerCase() === typed.toLowerCase())) out.push({ text: `${cap} — ${tag}`, base: cap });
    if (!/^surprise/i.test(typed)) out.push({ text: `Surprise me — ${typed.toLowerCase()} — ${tag}`, base: "Surprise me" });
  }
  return out.slice(0, 4);
}
