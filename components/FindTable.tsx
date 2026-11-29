"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useWedding } from "./WeddingProvider";
import Monogram from "./Monogram";

type Match = { name: string; table: string; guests: number };
type Guest = Match & { mates: string[] };

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const initials = (n: string) => { const p = n.trim().split(/\s+/); return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

/** The name with the typed word starts in bold, like a search engine. */
function Bold({ name, q }: { name: string; q: string }) {
  const typed = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
  return <>{name.split(/(\s+)/).map((part, i) => {
    const hit = typed.filter((t) => fold(part).startsWith(t)).sort((a, b) => b.length - a.length)[0];
    return hit ? <span key={i}><b>{part.slice(0, hit.length)}</b>{part.slice(hit.length)}</span> : <span key={i}>{part}</span>;
  })}</>;
}

/** "Find your table": type a name, pick it from the suggestions, see the table big and clear. */
export default function FindTable() {
  const w = useWedding();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ matches: Match[]; suggestions: Match[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [active, setActive] = useState(0);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [opening, setOpening] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const cache = useRef(new Map<string, { matches: Match[]; suggestions: Match[] }>());
  const listId = useId();

  // suggestions from the first letter (a short pause first), keeping only the newest answer
  useEffect(() => {
    const term = q.trim();
    setActive(0); setErr("");
    if (!term || guest) { setRes(null); setBusy(false); return; }
    const hit = cache.current.get(fold(term));
    if (hit) { setRes(hit); setBusy(false); return; }
    const id = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/table?q=${encodeURIComponent(term)}`, { cache: "no-store" });
        const data = await r.json();
        if (!data.ok) throw new Error(data.error);
        const out = { matches: data.matches ?? [], suggestions: data.suggestions ?? [] };
        cache.current.set(fold(term), out);
        if (id === seq.current) setRes(out);
      } catch (e) {
        if (id === seq.current) setErr(e instanceof Error && e.message ? e.message : "We couldn’t look that up. Please ask an usher.");
      } finally { if (id === seq.current) setBusy(false); }
    }, 120);
    return () => clearTimeout(t);
  }, [q, guest]);

  const options = res ? (res.matches.length ? res.matches : res.suggestions) : [];
  const open = !guest && !!q.trim() && (busy || !!err || !!res);

  async function pick(m: Match) {
    setOpening(m.name);
    try {
      const r = await fetch(`/api/table?name=${encodeURIComponent(m.name)}`, { cache: "no-store" });
      const data = await r.json();
      setGuest(data.ok && data.guest ? data.guest : { ...m, mates: [] });
    } catch { setGuest({ ...m, mates: [] }); }
    finally { setOpening(""); input.current?.blur(); }
  }
  const reset = () => { setGuest(null); setQ(""); setTimeout(() => input.current?.focus(), 50); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setQ(""); return; }
    if (!options.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); pick(options[active]); }
  };

  return (
    <main className="ft">
      <div className={`ft-card ${guest ? "has-guest" : ""}`}>
        <span className="ft-frame" aria-hidden />
        <Monogram />
        <p className="ft-eyebrow">Welcome to our celebration</p>
        <h1 className="ft-title">Find your table</h1>

        {!guest ? (
          <>
            <p className="ft-lead">Start typing your name, then tap it.</p>
            <div className={`ft-combo ${open ? "is-open" : ""}`}>
              <label className="ft-search">
                <span className="sr-only">Your name</span>
                <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>
                <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="e.g. Maria Santos"
                  role="combobox" aria-expanded={open && !!options.length} aria-controls={listId} aria-autocomplete="list"
                  aria-activedescendant={options.length ? `${listId}-${active}` : undefined}
                  autoComplete="off" autoCapitalize="words" enterKeyHint="search" spellCheck={false} autoFocus maxLength={80} />
                {q && <button type="button" className="ft-clear" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear">×</button>}
                {busy && <span className="ft-bar" aria-hidden />}
              </label>

              {open && (
                <div className="ft-pop" aria-live="polite">
                  {err && <p className="ft-pop-note ft-err">{err}</p>}
                  {!err && busy && !res && <p className="ft-pop-note">Looking for you…</p>}
                  {!err && res && !res.matches.length && !!res.suggestions.length && <p className="ft-dym">Did you mean…</p>}
                  {!err && !!options.length && (
                    <ul className="ft-sugg" id={listId} role="listbox" aria-label="Names">
                      {options.map((m, i) => (
                        <li key={m.name}>
                          <button type="button" id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? "on" : ""}
                            onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(m)} disabled={!!opening}>
                            <span className="ft-ini" aria-hidden>{initials(m.name)}</span>
                            <span className="ft-sname">{res?.matches.length ? <Bold name={m.name} q={q} /> : m.name}</span>
                            <span className="ft-go" aria-hidden>{opening === m.name ? "…" : "›"}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!err && res && !options.length && (
                    <p className="ft-pop-note">No guest named “{q.trim()}”. Try your first or last name only, or ask one of our ushers.</p>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="ft-result" aria-live="polite">
            <div className="ft-one">
              <span className="ft-seal" aria-hidden>{initials(guest.name)}</span>
              <p className="ft-hello">Welcome, {guest.name.split(/\s+/)[0]}!</p>
              <p className="ft-fullname">{guest.name}</p>
              {guest.table ? (
                <>
                  <p className="ft-label">Your table</p>
                  <p className="ft-table">{guest.table}</p>
                  <p className="ft-party">{guest.guests > 1 ? `Party of ${guest.guests} · seats are together` : "1 seat reserved for you"}</p>
                </>
              ) : (
                <p className="ft-tba">Your seat is still being arranged.<br />Please approach one of our ushers. They&apos;ll take you there.</p>
              )}
            </div>
            {!!guest.mates.length && (
              <div className="ft-mates">
                <p>Sharing your table with</p>
                <ul>{guest.mates.map((n) => <li key={n}>{n}</li>)}</ul>
              </div>
            )}
            <button type="button" className="ft-again" onClick={reset}>Not you? Search another name</button>
          </div>
        )}

        {w.seating?.note && <p className="ft-note">{w.seating.note}</p>}
        <p className="ft-sign">{w.groom} <span>&amp;</span> {w.bride}</p>
      </div>
    </main>
  );
}
