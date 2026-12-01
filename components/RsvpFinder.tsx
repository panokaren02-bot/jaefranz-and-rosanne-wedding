"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { RsvpSearchEntry } from "@/lib/wedding";

const MIN = 1;
const letters = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "").length;
export const initials = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};
/** "2026-11-28T…" → "November 28, 2026" ("" when there's no date). */
export const replyDate = (at?: string) => {
  const t = Date.parse(at ?? "");
  return Number.isNaN(t) ? "" : new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** The name with the typed word starts highlighted: "Juan <mark>Dela</mark> Cruz". */
function Highlight({ name, query }: { name: string; query: string }) {
  const typed = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  return (
    <>
      {name.split(/(\s+)/).map((part, i) => {
        const f = fold(part);
        const hit = typed.filter((t) => f.startsWith(t)).sort((a, b) => b.length - a.length)[0];
        return hit ? <span key={i}><mark>{part.slice(0, hit.length)}</mark>{part.slice(hit.length)}</span> : <span key={i}>{part}</span>;
      })}
    </>
  );
}

/** Step 1 (search mode): type part of your name, pick it from live suggestions. */
export function GuestFinder({ inputRef, onPick }: { inputRef: React.RefObject<HTMLInputElement | null>; onPick: (g: RsvpSearchEntry) => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ matches: RsvpSearchEntry[]; suggestions: RsvpSearchEntry[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const reqId = useRef(0);
  const cache = useRef(new Map<string, { matches: RsvpSearchEntry[]; suggestions: RsvpSearchEntry[] }>());

  useEffect(() => {
    const term = q.trim();
    setActive(0);
    if (letters(term) < MIN) { setRes(null); setBusy(false); return; }
    const hit = cache.current.get(term.toLowerCase());
    if (hit) { setRes(hit); setBusy(false); return; }
    const ctl = new AbortController();
    const id = ++reqId.current;
    setBusy(true);
    const t = setTimeout(async () => {
      setFailed(false);
      try {
        const r = await fetch(`/api/rsvp?q=${encodeURIComponent(term)}`, { signal: ctl.signal, cache: "no-store" });
        const data = await r.json();
        if (!data.ok) throw new Error(data.error);
        const out = { matches: data.matches ?? [], suggestions: data.suggestions ?? [] };
        cache.current.set(term.toLowerCase(), out);
        if (id === reqId.current) setRes(out);
      } catch (e) {
        if ((e as Error).name !== "AbortError") { setFailed(true); setRes(null); }
      } finally { if (id === reqId.current) setBusy(false); }
    }, 120);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  const options = res ? (res.matches.length ? res.matches : res.suggestions) : [];
  const typed = letters(q.trim()) >= MIN;
  const open = typed && (busy && !res ? true : failed || !!res);

  // the dropdown floats over the page (like Google): it never pushes the card. Its height fits the space
  // left above the bottom of the screen, or above the phone keyboard.
  const combo = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(320);
  useEffect(() => {
    if (!open) return;
    const fit = () => {
      const r = combo.current?.getBoundingClientRect();
      const vv = window.visualViewport;
      const bottom = vv ? vv.height + vv.offsetTop : window.innerHeight;
      if (r) setRoom(Math.max(130, Math.min(360, bottom - r.bottom - 14)));
    };
    fit();
    window.visualViewport?.addEventListener("resize", fit);
    window.addEventListener("resize", fit);
    return () => { window.visualViewport?.removeEventListener("resize", fit); window.removeEventListener("resize", fit); };
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && q) { e.stopPropagation(); setQ(""); return; }
    if (!options.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + options.length) % options.length); }
    else if (e.key === "Enter") { e.preventDefault(); onPick(options[active]); }
  };

  return (
    <div className="rf">
      <p className="rf-intro">Let&apos;s find your invitation. Start typing your name as written on it.</p>
      <div className={`rf-combo ${open ? "is-open" : ""}`} ref={combo}>
        <div className={`rf-box ${busy ? "is-busy" : ""}`}>
          <svg className="rf-glass" viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            role="combobox" aria-expanded={open && !!options.length} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={options.length ? `${listId}-${active}` : undefined} aria-label="Your name"
            autoComplete="off" autoCapitalize="words" spellCheck={false} placeholder="e.g. Maria Santos" maxLength={80} enterKeyHint="search" />
          {q && <button type="button" className="rf-clear" onClick={() => { setQ(""); inputRef.current?.focus(); }} aria-label="Clear">×</button>}
          <span className="rf-bar" aria-hidden />
        </div>

        {open && (
          <div className="rf-pop" style={{ maxHeight: room }} aria-live="polite">
            {busy && !res && <ul className="rf-list" aria-hidden>{[0, 1, 2].map((i) => <li key={i} className="rf-skel"><span /><span /></li>)}</ul>}
            {failed && <p className="rf-tip">We couldn&apos;t search just now. Please try again in a moment.</p>}
            {res && (
              <>
                {!res.matches.length && !!res.suggestions.length && <p className="rf-dym">Did you mean…</p>}
                {!!options.length && (
                  <ul className="rf-list" id={listId} role="listbox" aria-label={res.matches.length ? "Suggested names" : "Did you mean"}>
                    {options.map((g, i) => (
                      <li key={g.name}>
                        <button type="button" id={`${listId}-${i}`} role="option" aria-selected={i === active}
                          className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(g)}>
                          <span className="rf-ini" aria-hidden>{initials(g.name)}</span>
                          <span className="rf-name">{res.matches.length ? <Highlight name={g.name} query={q} /> : g.name}</span>
                          <span className={`rf-seat ${g.replied?.attending === "yes" ? "is-done" : g.entourage ? "is-ent" : ""}`}>
                            {g.replied?.attending === "yes" ? "✓ Replied" : g.entourage ? "Entourage" : `${g.pax} ${g.pax === 1 ? "seat" : "seats"}`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {!options.length && (
                  <div className="rf-none">
                    <strong>No name matches “{q.trim()}”</strong>
                    <span>Try only your first or last name, as written on your invitation. Still nothing? Message the couple.</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Step 2 header: the found guest, shown like a place card — with their Entourage role or earlier reply. */
export function GuestTicket({ guest, onReset }: { guest: RsvpSearchEntry; onReset: () => void }) {
  const first = guest.name.trim().split(/\s+/)[0];
  const r = guest.replied, date = replyDate(r?.at);
  const seats = (n: number) => `${n} ${n === 1 ? "seat" : "seats"}`;
  return (
    <div className={`rt ${r?.attending === "yes" ? "rt-done" : guest.entourage ? "rt-ent" : ""}`}>
      <span className="rt-seal" aria-hidden>{r?.attending === "yes" ? "✓" : initials(guest.name)}</span>
      <div className="rt-text">
        <small>{r?.attending === "yes" ? "Already RSVP’d" : guest.entourage ? (guest.roleConfirmed ? "Part of our Entourage" : "Invited to our Entourage") : "We found you"}</small>
        <strong>Hello, {first}!</strong>
        {r?.attending === "yes" ? (
          <span>{guest.name} · RSVP’d{date ? ` on ${date}` : ""}{!guest.entourage && r.guests > 0 ? ` · ${seats(r.guests)} confirmed` : ""}</span>
        ) : guest.entourage ? (
          <span>{guest.name} · {guest.entourage}</span>
        ) : (
          <span>{guest.name} · {seats(guest.pax)} reserved in your honor</span>
        )}
        {r?.attending === "no" && <span className="rt-was">You sent your regrets{date ? ` on ${date}` : ""}. Changed your mind? You can reply again.</span>}
      </div>
      <button type="button" className="rt-reset" onClick={onReset}>Not you?</button>
    </div>
  );
}

/** How many are coming: a row of numbered chips (falls back to a stepper past 8). */
export function PaxPicker({ max, value, onChange }: { max: number; value: number; onChange: (n: number) => void }) {
  if (max > 8) return (
    <div className="rm-stepper">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Fewer guests">−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="More guests">+</button>
    </div>
  );
  return (
    <div className="rp" role="radiogroup" aria-label="Number of guests">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} className={value === n ? "on" : ""} onClick={() => onChange(n)}>{n}</button>
      ))}
    </div>
  );
}
