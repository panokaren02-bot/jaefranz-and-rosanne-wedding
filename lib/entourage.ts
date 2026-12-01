import type { CustomRole, HonorTitle, Invite, InviteStatus, Wedding } from "./wedding";

// The Entourage is built from the personal invites: an invite's role ("our Ninong",
// "Chan’s Best Man", "part of our bride’s squad", "our ring bearer"…) puts the person in a group.
// The site shows only Approved people; the dashboard shows everyone with their status.

export type Group =
  | "parentsGroom" | "parentsBride" | "ninongs" | "ninangs" | "candleSponsors" | "veilSponsors" | "cordSponsors"
  | "bestMan" | "maidOfHonor" | "groomSquad" | "brideSquad" | "juniorGroomsmen" | "juniorBridesmaids" | "bearers" | "flowerGirls" | "custom";
export type Slot = { group: Group; sub?: string }; // sub = bearer title ("Ring Bearer") or a custom role's label

// In the order of the printed entourage. (Keys kept from earlier versions so saved invites keep their place:
// maidOfHonor = Maid / Matron of Honor (see honorTitleOf), groomSquad = Groomsmen, brideSquad = Bridesmaid, ninongs/ninangs = Principal Sponsors.)
export const GROUPS: { key: Group; label: string; add: string }[] = [
  { key: "parentsGroom", label: "Parents of the Groom", add: "Add parent of the groom" },
  { key: "parentsBride", label: "Parents of the Bride", add: "Add parent of the bride" },
  { key: "ninongs", label: "Principal Sponsors · Ninong", add: "Add ninong" },
  { key: "ninangs", label: "Principal Sponsors · Ninang", add: "Add ninang" },
  { key: "candleSponsors", label: "Candle Sponsors", add: "Add candle sponsor" },
  { key: "veilSponsors", label: "Veil Sponsors", add: "Add veil sponsor" },
  { key: "cordSponsors", label: "Cord Sponsors", add: "Add cord sponsor" },
  { key: "bestMan", label: "Best Man", add: "Add best man" },
  { key: "maidOfHonor", label: "Matron of Honor", add: "Add matron of honor" },
  { key: "groomSquad", label: "Groomsmen", add: "Add groomsman" },
  { key: "brideSquad", label: "Bridesmaid", add: "Add bridesmaid" },
  { key: "juniorGroomsmen", label: "Junior Groomsmen", add: "Add junior groomsman" },
  { key: "juniorBridesmaids", label: "Junior Bridesmaid", add: "Add junior bridesmaid" },
  { key: "bearers", label: "Bearers", add: "Add bearer" },
  { key: "flowerGirls", label: "Flower Girls", add: "Add flower girl" },
  { key: "custom", label: "Other roles", add: "Add person" },
];

// The Entourage is being asked to RSVP again: their sheet replies from before this moment (incl. the "yes" written
// when they accepted their role) count as no reply. They stay in the Entourage. Move this to reset again.
export const ENTOURAGE_RSVP_FROM = Date.parse("2026-12-01T01:00:00+08:00");

export const STATUS_LABEL: Record<InviteStatus, string> = { pending: "Pending", approved: "Approved", declined: "Declined" };
export const statusOf = (i: Pick<Invite, "status">): InviteStatus => {
  const v = String(i.status ?? "").trim().toLowerCase();
  if (/^(approved?|yes|y|accepted?|confirmed?|going|attending)$/.test(v)) return "approved";
  if (/^(declined?|no|n|rejected?|not going|regrets?)$/.test(v)) return "declined";
  return "pending";
};

const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** "our Candle Sponsors" → "candle sponsor": lowercase, no our/the/a/part of, no plural s. */
export const roleCore = (s: string) =>
  (s || "").toLowerCase().replace(/[’']/g, "'").replace(/^\s*(part of\s+)?(our|the|a|an|my)\s+/, "").replace(/[^a-z0-9' ]+/g, " ").replace(/s\b/g, "").replace(/\s+/g, " ").trim();

/** The custom role an invite's role text belongs to, if any. */
export function customRoleOf(role: string, custom: CustomRole[] = []): CustomRole | undefined {
  const r = roleCore(role);
  if (!r) return undefined;
  return custom.find((c) => { const a = roleCore(c.ask), l = roleCore(c.label); return (!!a && r === a) || (!!l && r === l); });
}

/** Which entourage group an invite's role points to, or null for a guest-only invite. */
export function slotOf(role: string, custom: CustomRole[] = []): Slot | null {
  const r = (role || "").toLowerCase().replace(/[’']/g, "'");
  // parents and the three secondary sponsors are built in now (they win over an older custom role of the same name)
  if (/parent|father|mother/.test(r) && /groom/.test(r)) return { group: "parentsGroom" };
  if (/parent|father|mother/.test(r) && /bride/.test(r)) return { group: "parentsBride" };
  if (/candle/.test(r)) return { group: "candleSponsors" };
  if (/veil/.test(r)) return { group: "veilSponsors" };
  if (/\bcord\b/.test(r)) return { group: "cordSponsors" };
  if (/\b(junior|jr)\b/.test(r) && /groomsm[ae]n|groom'?s\s*m[ae]n/.test(r)) return { group: "juniorGroomsmen" };
  if (/\b(junior|jr)\b/.test(r) && /brides\s*maid|bride'?s\s*maid/.test(r)) return { group: "juniorBridesmaids" };
  const c = customRoleOf(role, custom);
  if (c) return { group: "custom", sub: c.label.trim() || c.ask.trim() };
  if (/best\s*man/.test(r)) return { group: "bestMan" };
  if (/(maid|matron) of honou?r/.test(r)) return { group: "maidOfHonor" };
  if (/ninang|godmother/.test(r)) return { group: "ninangs" };
  // "Principal Sponsor" without ninong/ninang goes with the ninongs (left column)
  if (/ninong|godfather|principal\s*sponsor/.test(r)) return { group: "ninongs" };
  const bearer = r.match(/(?:^|\s)(?!(?:our|the|a|my)\s)([a-z]+)\s+bearer/);
  if (bearer || /\bbearer\b/.test(r)) return { group: "bearers", sub: title(bearer ? `${bearer[1]} bearer` : "bearer") };
  if (/flower\s*girl/.test(r)) return { group: "flowerGirls" };
  if (/groomsm[ae]n|groom'?s\s+(squad|side|men)/.test(r)) return { group: "groomSquad" };
  if (/bridesmaid|bride'?s\s+(squad|side|maid)/.test(r)) return { group: "brideSquad" };
  return null;
}

/** The bride's honor attendant title chosen in the dashboard (Matron of Honor unless Maid of Honor is picked). */
export const honorTitleOf = (w: { honorTitle?: string }): HonorTitle => (w.honorTitle === "Maid of Honor" ? "Maid of Honor" : "Matron of Honor");
/** The plural of a role title: "Maid of Honor" → "Maids of Honor", "Best Man" → "Best Men", "Coin Bearer" → "Coin Bearers". */
export function pluralTitle(t: string): string {
  const m = t.match(/^(.*?)(\s+of\s+.*)$/i); // pluralize the word before "of"
  if (m) return pluralTitle(m[1]) + m[2];
  if (/men$/i.test(t)) return t;
  if (/man$/i.test(t)) return t.replace(/a(n)$/i, "e$1"); // Best Man → Best Men, Groomsman → Groomsmen
  if (/s$/i.test(t)) return t;
  return t + "s";
}
// the one-person title of a group; it turns plural from two people ("Maid of Honor" → "Maids of Honor")
const SINGULAR: Partial<Record<Group, string>> = {
  candleSponsors: "Candle Sponsor", veilSponsors: "Veil Sponsor", cordSponsors: "Cord Sponsor", bestMan: "Best Man",
  groomSquad: "Groomsman", brideSquad: "Bridesmaid", juniorGroomsmen: "Junior Groomsman", juniorBridesmaids: "Junior Bridesmaid",
  bearers: "Bearer", flowerGirls: "Flower Girl",
};
/** A group's title for this many people (one person: singular). Groups without one (Parents, Ninong…) keep their list label. */
export function groupTitle(group: Group, n: number, w: { honorTitle?: string }): string {
  const one = group === "maidOfHonor" ? honorTitleOf(w) : SINGULAR[group];
  return one ? titleFor(one, n) : GROUPS.find((g) => g.key === group)!.label;
}

/** A role heading for this many people: singular for one, plural for two or more. */
export const titleFor = (singular: string, n: number) => (n > 1 ? pluralTitle(singular) : singular);

/** A role text with "maid/matron of honor" switched to the chosen title ("Rosanne’s Matron of Honor" → "Rosanne’s Maid of Honor"). */
export const withHonorTitle = (role: string, w: { honorTitle?: string }) => role.replace(/\b(maid|matron) of honou?r\b/i, honorTitleOf(w));

/** The "Will you be …?" text for a group. */
export function roleFor(s: Slot, w: Pick<Wedding, "groom" | "bride"> & { honorTitle?: string }): string {
  switch (s.group) {
    case "parentsGroom": return "one of the Parents of the Groom";
    case "parentsBride": return "one of the Parents of the Bride";
    case "ninongs": return "our Ninong";
    case "ninangs": return "our Ninang";
    case "candleSponsors": return "our candle sponsor";
    case "veilSponsors": return "our veil sponsor";
    case "cordSponsors": return "our cord sponsor";
    case "bestMan": return `${w.groom}’s Best Man`;
    case "maidOfHonor": return `${w.bride}’s ${honorTitleOf(w)}`;
    case "groomSquad": return "one of our groomsmen";
    case "brideSquad": return "one of our bridesmaids";
    case "juniorGroomsmen": return "one of our junior groomsmen";
    case "juniorBridesmaids": return "one of our junior bridesmaids";
    case "bearers": return `our ${(s.sub || "Bearer").trim().toLowerCase().replace(/^bible\b/, "Bible")}`;
    case "flowerGirls": return "our flower girl";
    case "custom": return s.sub ? `our ${s.sub.replace(/s$/, "").toLowerCase()}` : "";
  }
}

export const BEARER_TYPES = ["Bible Bearer", "Ring Bearer", "Coin Bearer"];

/** Suggestions for the invite "Role" field: the built-in roles, then your own. */
export function roleSuggestions(w: Pick<Wedding, "groom" | "bride" | "customRoles"> & { honorTitle?: string }): string[] {
  return GROUPS.flatMap((g) => g.key === "custom" ? (w.customRoles ?? []).map((c) => c.ask.trim()).filter(Boolean)
    : g.key === "bearers" ? BEARER_TYPES.map((sub) => roleFor({ group: "bearers", sub }, w)) : [roleFor({ group: g.key }, w)]);
}

/** A ready-made custom role from whatever was typed: "our candle sponsor" → { label: "Candle Sponsors", ask: "our candle sponsor" }. */
export function customRoleFrom(typed: string): CustomRole {
  const ask = typed.trim();
  const core = ask.replace(/^\s*(part of\s+)?(our|the|a|an|my)\s+/i, "").trim();
  const label = core.replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: /s$/i.test(label) ? label : `${label}s`, ask: /^(our|the|a|an|my|part of)\b/i.test(ask) ? ask : `our ${ask}` };
}

export type Member = { invite: Invite; index: number; sub?: string };

/** Invites grouped by entourage group, in invite order. */
export function groupInvites(invites: Invite[], custom: CustomRole[] = [], keep: (i: Invite) => boolean = () => true): Record<Group, Member[]> {
  const out = Object.fromEntries(GROUPS.map((g) => [g.key, [] as Member[]])) as Record<Group, Member[]>;
  invites.forEach((invite, index) => {
    const s = slotOf(invite.role, custom);
    if (s && keep(invite)) out[s.group].push({ invite, index, sub: s.sub });
  });
  return out;
}

/** What the site's Entourage section shows: approved people only. */
export const siteEntourage = (invites: Invite[], custom: CustomRole[] = []) =>
  groupInvites(invites, custom, (i) => statusOf(i) === "approved" && !!i.name.trim());

/** The custom-role members split by role, in the order the roles are listed in the dashboard. */
export function customGroups(members: Member[], custom: CustomRole[] = []) {
  const labels = [...new Set([...custom.map((c) => c.label.trim() || c.ask.trim()), ...members.map((m) => m.sub ?? "")])].filter(Boolean);
  return labels.map((label) => ({ label, members: members.filter((m) => m.sub === label) })).filter((g) => g.members.length);
}

/** Clean up invite rows coming from the sheet or the browser. */
export function normalizeInvites(raw: unknown): Invite[] {
  if (!Array.isArray(raw)) return [];
  const s = (v: unknown, n = 200) => String(v ?? "").slice(0, n);
  return raw.filter((r) => r && typeof r === "object").map((r) => {
    const o = r as Record<string, unknown>;
    return { name: s(o.name).trim(), nickname: s(o.nickname), role: s(o.role), status: statusOf(o as Invite), respondedAt: s(o.respondedAt, 40) };
  }).filter((i) => i.name);
}
