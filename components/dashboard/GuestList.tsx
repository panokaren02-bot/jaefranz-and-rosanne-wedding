"use client";
import { useMemo, useRef, useState } from "react";
import { slugify, type CustomRole, type GuestEntry, type Invite } from "@/lib/wedding";
import { slotOf } from "@/lib/entourage";
import { Icon } from "./icons";

export const clampPax = (n: unknown) => Math.max(1, Math.min(20, Math.round(Number(n) || 1)));

/** "Juan Dela Cruz, 2" / "Juan Dela Cruz<tab>2" / "Juan Dela Cruz" per line → entries (pax defaults to 1). */
function parseLines(text: string): GuestEntry[] {
  return text.split(/\r?\n/).map((line) => {
    const m = line.trim().match(/^(.*?)[\s,;\t]+(\d{1,2})$/);
    const name = (m ? m[1] : line).trim().replace(/[,;]+$/, "");
    return { name, pax: clampPax(m?.[2] ?? 1) };
  }).filter((g) => g.name);
}

export function Pax({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <span className="gl-pax" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(clampPax(value - 1))} disabled={value <= 1} aria-label="One less">−</button>
      <b>{value}</b>
      <button type="button" onClick={() => onChange(clampPax(value + 1))} disabled={value >= 20} aria-label="One more">+</button>
    </span>
  );
}

/**
 * Search mode: adding names to the RSVP guest list, right above the responses table (type one, or paste a list).
 * Editing and removing happen on each row of the table. The Entourage is listed and counted on its own: their
 * names are already searchable in the RSVP form, so they're never added here.
 */
export default function GuestTools({ items, onChange, onAdded, invites = [], customRoles = [] }: {
  items: GuestEntry[]; onChange: (v: GuestEntry[]) => void; onAdded?: (keys: string[]) => void; invites?: Invite[]; customRoles?: CustomRole[];
}) {
  const [panel, setPanel] = useState<"paste" | null>(null);
  const [paste, setPaste] = useState("");
  const [draft, setDraft] = useState({ name: "", pax: 1 });
  const [addErr, setAddErr] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);

  const list = useMemo(() => items.filter((g) => g.name.trim()), [items]);
  const keys = useMemo(() => new Set(list.map((g) => slugify(g.name))), [list]);
  const entKeys = useMemo(() => new Set(invites.filter((i) => i.name.trim() && slotOf(i.role, customRoles)).map((i) => slugify(i.name))), [invites, customRoles]);
  const totalPax = list.reduce((n, g) => n + clampPax(g.pax), 0);

  const addMany = (add: GuestEntry[]) => {
    const seen = new Set(keys);
    const ok = add.filter((g) => { const k = slugify(g.name); if (!k || seen.has(k) || entKeys.has(k)) return false; seen.add(k); return true; });
    if (!ok.length) return;
    onChange([...ok, ...list]);
    onAdded?.(ok.map((g) => slugify(g.name)));
  };
  const submitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim().replace(/\s+/g, " ");
    if (!name) { setAddErr("Type a name first."); return; }
    if (keys.has(slugify(name))) { setAddErr(`“${name}” is already on the list.`); return; }
    if (entKeys.has(slugify(name))) { setAddErr(`“${name}” is in the Entourage: their name is already searchable in the RSVP form.`); return; }
    addMany([{ name, pax: draft.pax }]);
    setDraft({ name: "", pax: 1 }); setAddErr("");
    nameInput.current?.focus();
  };

  return (
    <div className="gl">
      <form className="gl-add" onSubmit={submitDraft}>
        <label className="gl-add-name">
          <Icon name="plus" size={16} />
          <input ref={nameInput} value={draft.name} onChange={(e) => { setDraft({ ...draft, name: e.target.value.slice(0, 120) }); setAddErr(""); }}
            placeholder="Add a guest: full name…" aria-label="New guest name" />
        </label>
        <Pax value={draft.pax} onChange={(pax) => setDraft({ ...draft, pax })} label="Seats for the new guest" />
        <button className="db-btn db-btn-primary" type="submit">Add</button>
      </form>
      {addErr && <p className="db-err gl-add-err">{addErr}</p>}

      <div className="gl-bar">
        <button type="button" className={`gl-tab ${panel === "paste" ? "on" : ""}`} onClick={() => setPanel(panel === "paste" ? null : "paste")}>Paste a list</button>
        <span className="gl-count">Guest list: {list.length} {list.length === 1 ? "name" : "names"} · <b>{totalPax}</b> seats</span>
      </div>

      {panel === "paste" && (
        <div className="gl-panel">
          <p className="db-hint">One guest per line, with the seats after a comma. You can copy two columns straight from Excel or Google Sheets. No number = 1 seat. Names already on the list, and Entourage members, are skipped.</p>
          <textarea className="gl-paste" rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Juan Dela Cruz, 2\nMaria Santos, 1\nThe Reyes Family, 4"} />
          <button className="db-btn db-btn-primary" disabled={!parseLines(paste).length}
            onClick={() => { addMany(parseLines(paste)); setPaste(""); setPanel(null); }}>
            Add {parseLines(paste).length || ""} names
          </button>
        </div>
      )}
    </div>
  );
}
