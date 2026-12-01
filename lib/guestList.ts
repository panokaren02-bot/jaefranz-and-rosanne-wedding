import { scriptPost } from "./appsScript";
import { getContent } from "./content";
import { ENTOURAGE_RSVP_FROM, slotOf, statusOf, withHonorTitle } from "./entourage";
import { loadRows, type Row } from "./wishes";
import { slugify, type GuestEntry, type RsvpSearchEntry, type Wedding } from "./wedding";

const entourageInvites = (content: Wedding) => (content.invites ?? []).filter((i) => i.name.trim() && slotOf(i.role, content.customRoles));

/** Entourage members (personal invites with an entourage role). */
export const entourageKeys = (content: Wedding) => new Set(entourageInvites(content).map((i) => slugify(i.name)));

/** The Entourage as RSVP-search entries (one seat each): they can find their name and leave a message too. */
const entourageEntries = (content: Wedding): GuestEntry[] => entourageInvites(content).map((i) => ({ name: i.name.trim(), pax: 1 }));

/** Guest list + Entourage, one entry per name (a guest-list entry wins). */
const searchable = (content: Wedding) => cleanGuestList([...cleanGuestList(content.rsvp.guestList), ...entourageEntries(content)]);

const answer = (v: unknown): "yes" | "no" | "" => {
  const t = String(v ?? "").trim();
  return /^(y|yes|attending|accept)/i.test(t) ? "yes" : /^(n|no|not|decline)/i.test(t) ? "no" : "";
};
const time = (s: string) => { const t = Date.parse(s); return Number.isNaN(t) ? 0 : t; };

/** A name's current reply: its newest yes/no row in the RSVP sheet, else an approved/declined personal invite. */
export type Reply = { attending: "yes" | "no"; at: string; guests: number; row?: Row };

/**
 * Everyone's current reply, by name. The newest row per name wins, so someone who said yes and later declined
 * can reply again. An Entourage member's rows from before ENTOURAGE_RSVP_FROM and their role answer don't count:
 * they're asked to RSVP (or leave a message) once more.
 */
async function replies(content: Wedding): Promise<Map<string, Reply>> {
  const out = new Map<string, Reply>();
  const ent = entourageKeys(content);
  for (const i of content.invites ?? []) {
    const k = slugify(i.name), st = statusOf(i);
    if (k && !ent.has(k) && st !== "pending") out.set(k, { attending: st === "approved" ? "yes" : "no", at: i.respondedAt ?? "", guests: 1 });
  }
  try {
    for (const r of await loadRows()) {
      const k = slugify(String(r.name ?? "")), a = answer(r.attending);
      if (!k || !a || (ent.has(k) && time(String(r.submittedAt)) < ENTOURAGE_RSVP_FROM)) continue;
      out.set(k, { attending: a, at: String(r.submittedAt ?? ""), guests: Number(r.guests) || 0, row: r });
    }
  } catch (e) { console.error("Could not read RSVP rows for the search", e); }
  return out;
}

/** The invite's role, as it was asked ("our Ninong", "Jaefranz’s Best Man"). */
const roleOf = (content: Wedding, key: string) => {
  const inv = entourageInvites(content).find((i) => slugify(i.name) === key);
  return inv ? withHonorTitle(inv.role.trim(), content) || "part of our Entourage" : undefined;
};

/** A searchable name with what the RSVP form shows about it: their Entourage role (and whether they accepted it) and when they replied. */
function describe(content: Wedding, done: Map<string, Reply>, g: GuestEntry): RsvpSearchEntry {
  const k = slugify(g.name), r = done.get(k), role = roleOf(content, k);
  const accepted = role ? entourageInvites(content).some((i) => slugify(i.name) === k && statusOf(i) === "approved") : false;
  return { ...g, ...(role ? { entourage: role, roleConfirmed: accepted } : {}), ...(r ? { replied: { attending: r.attending, at: r.at, guests: r.guests } } : {}) };
}

const words = (s: string) => slugify(s).split("-").filter(Boolean);
export const clampPax = (n: unknown) => Math.max(1, Math.min(20, Math.round(Number(n) || 1)));

/** The encoded guest list, cleaned: named entries only, one per name. */
export function cleanGuestList(list: unknown): GuestEntry[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: GuestEntry[] = [];
  for (const g of list) {
    const name = String(g?.name ?? "").trim().slice(0, 120);
    const key = slugify(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ name, pax: clampPax(g?.pax) });
  }
  return out;
}

/** Edit distance, capped: enough to forgive a typo or two ("Cristine" → "Christine"). */
function distance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  // optimal string alignment: insert, delete, replace, or swap two neighbouring letters ("Jaun" → "Juan") = 1 each
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
// how far a typed word is from a name word: compared with the start of the name word, so half-typed words still count
const wordGap = (typed: string, word: string) => distance(typed, word.slice(0, Math.max(typed.length, Math.min(word.length, typed.length + 1))));
const allowed = (typed: string) => (typed.length >= 6 ? 2 : typed.length >= 4 ? 1 : 0);

/** Name words of `name`, slugified ("María Dela Cruz" → ["maria", "dela", "cruz"]). */
export const nameWords = (name: string) => words(name);
/** Every typed word starts one of the name's words. */
export const prefixMatch = (typed: string[], name: string) => { const nw = words(name); return typed.every((w) => nw.some((n) => n.startsWith(w))); };
/** How far a name is from what was typed, allowing a typo or two per word; null = too far. */
export function fuzzyScore(typed: string[], name: string): number | null {
  const nw = words(name);
  let total = 0;
  for (const w of typed) {
    const best = Math.min(...nw.map((n) => wordGap(w, n)));
    if (best > allowed(w)) return null;
    total += best;
  }
  return total;
}

/**
 * Public RSVP search: every word typed must start one of the name's words (suggestions from the first letter),
 * and at most 6 matches come back — enough to find yourself, not to read the guest list.
 * With no match, up to 3 close spellings come back as suggestions ("Did you mean…?").
 * Everyone stays searchable: names that already replied (and the Entourage) come back with that noted.
 */
export async function searchGuests(query: string): Promise<{ matches: RsvpSearchEntry[]; suggestions: RsvpSearchEntry[] }> {
  const q = words(query.slice(0, 80));
  if (!q.length) return { matches: [], suggestions: [] };
  const content = await getContent();
  const list = searchable(content);
  let found = list.filter((g) => prefixMatch(q, g.name)).slice(0, 6);
  const isMatch = found.length > 0;
  if (!isMatch) found = list
    .map((g) => ({ g, total: fuzzyScore(q, g.name) }))
    .filter((x): x is { g: GuestEntry; total: number } => x.total !== null)
    .sort((a, b) => a.total - b.total)
    .slice(0, 3)
    .map((x) => x.g);
  if (!found.length) return { matches: [], suggestions: [] };
  const done = await replies(content);
  const out = found.map((g) => describe(content, done, g));
  return isMatch ? { matches: out, suggestions: [] } : { matches: [], suggestions: out };
}

/** The encoded entry for this exact name, if any, with its Entourage role and current reply. */
/** Fresh from the sheet (not the cached copy): this name's newest yes/no row that counts as a current reply. */
export async function currentRow(name: string): Promise<Row | undefined> {
  const res = await scriptPost("rsvps");
  const rows = res.ok && Array.isArray(res.rows) ? (res.rows as Row[]) : [];
  const key = slugify(name), content = await getContent(), ent = entourageKeys(content).has(key);
  return rows.filter((r) => slugify(String(r.name ?? "")) === key && answer(r.attending) && (!ent || time(String(r.submittedAt)) >= ENTOURAGE_RSVP_FROM)).pop();
}

export async function guestByName(name: string): Promise<(RsvpSearchEntry & { reply?: Reply }) | undefined> {
  const key = slugify(name);
  const content = await getContent();
  const entry = searchable(content).find((g) => slugify(g.name) === key);
  if (!entry) return undefined;
  const done = await replies(content);
  return { ...describe(content, done, entry), reply: done.get(key) };
}
