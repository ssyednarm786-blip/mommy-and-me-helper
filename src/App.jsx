import { useEffect, useMemo, useRef, useState } from "react";
import { AGES, MODES, LIB, EXAMPLE_CARD } from "./data/triggers.js";
import { suggest, ageTag } from "./lib/suggest.js";
import { fetchCard, reportCard } from "./lib/api.js";
import Card from "./components/Card.jsx";
import Lantern from "./components/Lantern.jsx";

const STORE = "mmih-v1";
const load = () => {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
};
const save = (state) => {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage unavailable */ }
};

export default function App() {
  const init = useMemo(load, []);
  const [mode, setMode] = useState(init.mode || "prophets");
  const [age, setAge] = useState(init.age || "3yo");
  const [threads, setThreads] = useState(init.threads || {});
  const [q, setQ] = useState("");
  const mainRef = useRef(null);

  const msgs = threads[mode] || [];
  const M = MODES.find((x) => x.id === mode) || MODES[0];
  const chips = useMemo(() => suggest(mode, q, age), [mode, q, age]);

  // remember mode, age and the last 30 messages per mode on this device
  useEffect(() => {
    const trimmed = Object.fromEntries(
      Object.entries(threads).map(([k, v]) => [k, v.filter((m) => m.status !== "loading").slice(-30)]),
    );
    save({ mode, age, threads: trimmed });
  }, [mode, age, threads]);

  useEffect(() => {
    const el = mainRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, mode, msgs[msgs.length - 1]?.status]);

  const patch = (md, id, upd) =>
    setThreads((t) => ({ ...t, [md]: (t[md] || []).map((m) => (m.id === id ? { ...m, ...upd } : m)) }));

  async function ask(text, opts = {}) {
    const trigger = text.trim();
    if (!trigger) return;
    const md = mode;
    const ag = age;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const userMsg = { id: `${id}u`, role: "u", text: trigger, age: ag };
    setThreads((t) => ({
      ...t,
      [md]: [...(t[md] || []), ...(opts.silent ? [] : [userMsg]), { id, role: "a", status: "loading", trigger, age: ag }],
    }));
    setQ("");
    try {
      const card = await fetchCard({ mode: md, age: ag, trigger, another: !!opts.another });
      patch(md, id, { status: "done", data: card });
    } catch (e) {
      patch(md, id, { status: "error", error: e.message, retry: e.retry !== false });
    }
  }

  const retry = (m) => {
    setThreads((t) => ({ ...t, [mode]: (t[mode] || []).filter((x) => x.id !== m.id) }));
    ask(m.trigger, { silent: true });
  };
  const another = (m) => ask(m.trigger, { silent: true, another: true });

  const pickMode = (x, el) => {
    setMode(x.id);
    if (x.age && ["3yo", "5-7yo"].includes(age)) setAge(x.age);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  };

  const list = LIB[mode] || [];
  const starters = [0, 6, list.length - 3].map((i) => list[i]).filter(Boolean).map((b) => `${b} — ${ageTag(age)}`);

  return (
    <div className="app">
      <header className="gut">
        <div className="brand">
          <Lantern />
          <div>
            <h1>Mommy & Me</h1>
            <p>Islamic helper for everyday moments</p>
          </div>
        </div>
        <div className="modes" role="group" aria-label="Mode">
          {MODES.map((x) => (
            <button key={x.id} id={`mode-${x.id}`} aria-pressed={mode === x.id} onClick={(e) => pickMode(x, e.currentTarget)}>
              {x.label}
            </button>
          ))}
        </div>
      </header>

      <main ref={mainRef} className="gut" aria-live="polite">
        <section className="welcome">
          <h2>{M.label}</h2>
          <p>{M.blurb} Type a moment below or tap one to start.</p>
          <div className="starters">
            {starters.map((s) => (
              <button key={s} onClick={() => ask(s)}>{s}</button>
            ))}
          </div>
        </section>

        {mode === "prophets" && msgs.length === 0 && <Card m={{ status: "done", example: true, data: EXAMPLE_CARD }} />}

        {msgs.map((m) =>
          m.role === "u" ? (
            <div key={m.id} className="msg-u">
              {m.text}
              {!m.text.toLowerCase().includes((m.age || "").toLowerCase()) && <small>{m.age}</small>}
            </div>
          ) : (
            <Card
              key={m.id}
              m={m}
              onRetry={() => retry(m)}
              onAnother={() => another(m)}
              onReport={(reason) => reportCard({ mode, age: m.age, trigger: m.trigger, card: m.data, reason })}
            />
          ),
        )}

        {msgs.length > 0 && (
          <p className="notice">
            Answers are AI-generated and can be wrong — confirm with a trusted teacher or scholar. Tap Report on any card that looks off.{" "}
            <a href="/privacy.html" target="_blank" rel="noreferrer">Privacy</a>
          </p>
        )}
      </main>

      <footer className="gut">
        {chips.length > 0 && (
          <div className="chips" role="list" aria-label="Suggestions">
            {chips.map((c) => (
              <button role="listitem" key={c.text} onClick={() => ask(c.text)}>{c.text}</button>
            ))}
          </div>
        )}
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <div className="ages" role="group" aria-label="Child's age">
            <span>Age</span>
            {AGES.map((a) => (
              <button type="button" key={a} id={`age-${a.replace(/\W/g, "")}`} aria-pressed={age === a} onClick={() => setAge(a)}>
                {a}
              </button>
            ))}
          </div>
          <div className="row">
            <input
              id="trigger"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Type a moment: stove, bed, park, surah…"
              autoComplete="off"
              enterKeyHint="send"
              aria-label="Moment or trigger"
            />
            <button className="send" type="submit" disabled={!q.trim()} aria-label="Send">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12l15-7-5 15-2.5-6z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </form>
      </footer>
    </div>
  );
}
