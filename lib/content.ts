import { existsSync } from "fs";
import { join } from "path";
import { defaultWedding, mergeContent, type Wedding } from "./wedding";
import { appsScriptConfigured, scriptGet } from "./appsScript";
import { normalizeInvites } from "./entourage";

export const CONTENT_TAG = "wedding-content";

/** A site file (/images/…, /og/…) that is no longer in /public, e.g. after the photo folders were replaced. */
export const missingLocal = (src?: string) => {
  if (!src?.startsWith("/") || src.startsWith("//") || src.startsWith("/api/")) return false; // uploads (/api/photo/…) and remote links are left alone
  try { return !existsSync(join(process.cwd(), "public", decodeURIComponent(src.split("?")[0]))); } catch { return false; }
};

/** Love story chapters saved with a site photo that no longer exists get the placeholder photo of the same chapter
 *  (lib/wedding.ts), so the timeline never shows a broken image. Choosing a photo in the dashboard replaces it. */
function withStoryPhotos(story: Wedding["loveStory"]): Wedding["loveStory"] {
  const defaults = defaultWedding.loveStory.chapters;
  if (!story?.chapters?.some((c) => missingLocal(c.image))) return story;
  return { ...story, chapters: story.chapters.map((c, i) => (missingLocal(c.image) ? { ...c, image: defaults[i % defaults.length].image } : c)) };
}

/** Saved site photos that no longer exist in /public (e.g. after the photo folders were replaced) fall back to the
 *  default photo of the same slot / position, so no section ever shows a broken image. Uploads are left alone. */
function withPhotos(photos: Wedding["photos"]): Wedding["photos"] {
  const def = defaultWedding.photos;
  const pick = <T,>(list: T[], i: number) => list[i % list.length];
  const slots = { ...photos.slots };
  for (const [k, slot] of Object.entries(slots) as [keyof typeof slots, (typeof slots)[keyof typeof slots]][]) {
    if (!slot) continue;
    const fixed = { ...slot };
    for (const side of ["m", "d"] as const) {
      if (!missingLocal(fixed[side])) continue;
      const d = def.slots[k]?.[side];
      if (d && !missingLocal(d)) fixed[side] = d; else delete fixed[side];
    }
    slots[k] = fixed;
  }
  const list = (saved: string[], defaults: string[]) =>
    saved.some((src) => missingLocal(src)) ? saved.map((src, i) => (missingLocal(src) ? pick(defaults, i) : src)) : saved;
  const heroSlides = photos.heroSlides.some((x) => missingLocal(x.m) || missingLocal(x.d))
    ? photos.heroSlides.map((x, i) => {
        const d = pick(def.heroSlides, i);
        return { m: missingLocal(x.m) ? d.m : x.m, d: missingLocal(x.d) ? d.d : x.d };
      })
    : photos.heroSlides;
  return {
    ...photos, slots, heroSlides,
    savedateSlides: list(photos.savedateSlides, def.savedateSlides),
    gallery: list(photos.gallery, def.gallery),
    collage: list(photos.collage, def.collage),
  };
}

/** Where the invite names came from: the sheet, no "Invites" tab yet, or an Apps Script deployment too old to send them. */
export type InvitesSource = "sheet" | "no-tab" | "old-script" | "offline";
export type LoadedContent = Wedding & { invitesSource?: InvitesSource };

/** The Gentle Reminders row the site used to ship with. Dashboard saves stored it without anyone choosing it, so a saved
 *  copy of exactly this list means "the current default row". */
const OLD_REMINDER_PHOTOS = ["(5)", "(7)", "(9)", "(12)"].map((n) => `/images/portrait/couples%20${n}.webp`).join("|");

/** Same for the Gentle Reminders photo row: a saved site photo that no longer exists gets the placeholder at its place. */
function withReminderPhotos(rem: Wedding["reminders"]): Wedding["reminders"] {
  const defaults = defaultWedding.reminders.photos;
  if (rem?.photos?.join("|") === OLD_REMINDER_PHOTOS) return { ...rem, photos: defaults };
  if (!rem?.photos?.some((src) => missingLocal(src))) return rem;
  return { ...rem, photos: rem.photos.map((src, i) => (missingLocal(src) ? defaults[i % defaults.length] : src)) };
}

/** Dress Code saved before the attire illustrations existed: the old beige motif, the old intro and groups without an
 *  `image` field were the shipped defaults, so they give way to the current ones. Anything edited since is kept. */
const OLD_MOTIF = "#E4D2BA|#DCC6A8|#B8936C|#B98A74|#6F5443";
const OLD_DRESS_INTRO_START = "Attire: Semi Formal / Formal.";
function withDressCode(content: Wedding): Wedding {
  const def = defaultWedding;
  const motif = content.motif?.map((c) => c.hex.toUpperCase()).join("|") === OLD_MOTIF ? def.motif : content.motif;
  const dc = content.dressCode;
  const intro = dc?.intro?.startsWith(OLD_DRESS_INTRO_START) ? def.dressCode.intro : dc?.intro;
  const groups = dc?.groups?.some((g) => "image" in g) ? dc.groups : def.dressCode.groups;
  return { ...content, motif, dressCode: { ...dc, intro, groups } };
}

// Live content = defaults (lib/wedding.ts) overlaid with what the dashboard saved to the Google Sheet.
// Personal invites (and so the Entourage) come only from the sheet's "Invites" tab; it can be edited by hand there.
// Cached and refreshed every 5 minutes, or immediately when the dashboard saves (revalidateTag).
export async function getContent(opts: { fresh?: boolean } = {}): Promise<LoadedContent> {
  if (!appsScriptConfigured()) return { ...defaultWedding, invitesSource: "offline" };
  try {
    const res = await scriptGet(
      "content",
      opts.fresh ? { cache: "no-store" } : { next: { revalidate: 300, tags: [CONTENT_TAG] } }
    );
    if (!res.ok) return defaultWedding;
    const content = res.content ? mergeContent(defaultWedding, res.content) : { ...defaultWedding };
    Object.assign(content, withDressCode(content));
    content.loveStory = withStoryPhotos(content.loveStory);
    content.reminders = withReminderPhotos(content.reminders);
    content.photos = withPhotos(content.photos);
    content.invites = normalizeInvites(res.invites); // [] until the Invites tab exists
    // the current Code.gs always sends `invites` (null when the tab is missing); older deployments don't send it
    const invitesSource: InvitesSource = Array.isArray(res.invites) ? "sheet" : res.invites === null ? "no-tab" : "old-script";
    if (invitesSource !== "sheet") console.warn(`Invite names not loaded from Google: ${invitesSource === "no-tab" ? "the sheet has no \"Invites\" tab — run setup() in Apps Script" : "the deployed Apps Script is an older version — redeploy google-apps-script/Code.gs as a New version"}.`);
    return { ...content, invitesSource };
  } catch (e) {
    console.error("Could not load content from Apps Script — using defaults.", e);
    return defaultWedding;
  }
}
