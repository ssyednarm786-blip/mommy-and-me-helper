import { useState } from "react";

const s = (v) => (v == null ? "" : String(v));

const REASONS = ["Not authentic / wrong source", "Unsafe or inappropriate", "Something else"];

export default function Card({ m, onRetry, onAnother, onReport }) {
  const [copied, setCopied] = useState(false);
  const [report, setReport] = useState("idle"); // idle | choose | sending | sent | failed

  if (m.status === "loading") {
    return (
      <div className="card" aria-busy="true">
        <div className="tag">Thinking…</div>
        <div className="think">
          <div className="bar" style={{ width: "70%" }} />
          <div className="bar" />
          <div className="bar" style={{ width: "85%" }} />
          <div className="bar" style={{ width: "50%" }} />
        </div>
      </div>
    );
  }

  if (m.status === "error") {
    return (
      <div className="card err">
        <p style={{ margin: 0 }}>{m.error}</p>
        {m.retry && (
          <div className="acts">
            <button onClick={onRetry}>Try again</button>
          </div>
        )}
      </div>
    );
  }

  const r = m.data || {};
  const d = r.dua || {};

  const copy = async () => {
    const text = [
      r.title,
      `Core theme: ${s(r.core_theme)}`,
      `Prop: ${s(r.prop)}`,
      `Say: ${s(r.script)}`,
      `Du'a: ${[d.arabic, d.transliteration, d.meaning].filter(Boolean).join(" — ")}`,
      r.source ? `Source: ${r.source}` : "",
    ].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <article className="card">
      {m.example && <div className="tag">Example card</div>}
      <h3>{s(r.title) || "Your moment"}</h3>
      <div className="sec">
        <div className="lab">Core theme</div>
        <p>{s(r.core_theme)}</p>
      </div>
      <div className="sec">
        <div className="lab">Zero-prep prop</div>
        <p>{s(r.prop)}</p>
      </div>
      <div className="sec">
        <div className="lab">Exact script to say out loud</div>
        <p className="script">{s(r.script)}</p>
      </div>
      <div className="sec">
        <div className="lab">Short du'a / dhikr</div>
        {d.arabic && <p className="ar" lang="ar">{s(d.arabic)}</p>}
        {d.transliteration && <p className="tr">{s(d.transliteration)}</p>}
        {d.meaning && <p>{s(d.meaning)}</p>}
        {r.source && <div className="src">Source: {s(r.source)}</div>}
      </div>
      {!m.example && (
        <div className="acts">
          <button onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
          <button onClick={onAnother}>Another idea</button>
          {report === "idle" && <button className="quiet" onClick={() => setReport("choose")}>Report</button>}
        </div>
      )}
      {report === "choose" && (
        <div className="report">
          <div className="lab">What's wrong with this answer?</div>
          <div className="acts">
            {REASONS.map((r) => (
              <button
                key={r}
                onClick={async () => {
                  setReport("sending");
                  try { await onReport?.(r); setReport("sent"); } catch { setReport("failed"); }
                }}
              >
                {r}
              </button>
            ))}
            <button className="quiet" onClick={() => setReport("idle")}>Cancel</button>
          </div>
        </div>
      )}
      {report === "sending" && <p className="src">Sending…</p>}
      {report === "sent" && <p className="src">Thanks — reported. We review every report.</p>}
      {report === "failed" && (
        <p className="src">
          Couldn't send the report. <button className="link" onClick={() => setReport("choose")}>Try again</button>
        </p>
      )}
    </article>
  );
}
