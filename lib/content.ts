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
    content.loveStory = withStoryPhotos(content.loveStory);
    content.reminders = withReminderPhotos(content.reminders);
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
