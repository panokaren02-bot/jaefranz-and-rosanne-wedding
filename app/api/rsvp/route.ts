import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { scriptPost } from "@/lib/appsScript";
import { getContent } from "@/lib/content";
import { WISHES_TAG } from "@/lib/wishes";
import { guestByName, searchGuests } from "@/lib/guestList";

// Public RSVP search (search mode): GET /api/rsvp?q=<name>  →  { ok, matches: [{ name, pax }], suggestions: [...] }
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    return NextResponse.json({ ok: true, ...(await searchGuests(q)) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("RSVP search failed", e);
    return NextResponse.json({ ok: false, error: "We couldn’t search the guest list. Please try again." }, { status: 502 });
  }
}

const PHONE = /^\+?[0-9][0-9 ()\-.]{6,19}$/;

// Public RSVP endpoint — forwards to the Apps Script so its URL stays private.
//   { name, attending, guests, phone, message, guestLink }  an RSVP
//   { name, message, messageOnly: true }                     (search mode) a message for the couple from someone who
//                                                            already replied, or from the Entourage, instead of an RSVP
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ ok: false, error: "Invalid RSVP." }, { status: 400 });
  const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
  let name = clip(b.name, 120).trim();
  const message = clip(b.message, 1000).trim();
  if (b.messageOnly === true) return leaveMessage(name, message, bad);

  const attending = b.attending === "yes" ? "yes" : b.attending === "no" ? "no" : "";
  if (!name || !attending) return bad("Name and attendance are required.");
  const phone = clip(b.phone, 30).trim();
  if ((attending === "yes" || phone) && !PHONE.test(phone)) return bad("Please enter a valid phone number.");
  if (message.length < 3) return bad("Please leave a message for the couple.");

  // search mode: only encoded names (and the Entourage, 1 seat each) can reply, and never for more seats than reserved for them
  const content = await getContent();
  const { rsvp } = content;
  let maxPax = Math.max(1, Math.min(10, Number(rsvp.maxGuests) || 1));
  if (rsvp.mode === "search") {
    const entry = await guestByName(name);
    if (!entry) return bad("We couldn’t find your name on the guest list. Please search again or message the couple.", 404);
    if (entry.reply?.attending === "yes") return bad("You’ve already confirmed your attendance. Thank you! You can still leave a message for the couple.", 409);
    name = entry.name;
    maxPax = entry.pax;
  }

  const res = await scriptPost("rsvp", {
    name, attending, phone,
    guests: attending === "yes" ? Math.max(1, Math.min(maxPax, Number(b.guests) || 1)) : 0,
    message,
    guestLink: clip(b.guestLink, 80),
    submittedAt: new Date().toISOString(),
  });
  if (res.ok) revalidateTag(WISHES_TAG); // new message shows on the wishes wall right away
  return NextResponse.json({ ok: res.ok, error: res.ok ? undefined : "Could not save your RSVP." }, { status: res.ok ? 200 : 502 });
}

/**
 * A message without a new RSVP. It goes on their current reply's row (added under any earlier message, so
 * their reply and its date stay as they were). An Entourage member with no reply yet gets one: attending, 1 seat
 * (their place is already theirs). Anyone else has to RSVP first.
 */
async function leaveMessage(name: string, message: string, bad: (e: string, s?: number) => NextResponse) {
  if (!name) return bad("Please search for your name and select it.");
  if (message.length < 3) return bad("Please write a few words for the couple.");
  const content = await getContent();
  if (content.rsvp.mode !== "search") return bad("Please send your RSVP with your message.");
  const entry = await guestByName(name);
  if (!entry) return bad("We couldn’t find your name on the guest list. Please search again or message the couple.", 404);
  const r = entry.reply;

  let res;
  if (r?.row?.row && r.row.row >= 2) {
    const before = String(r.row.message ?? "").trim();
    res = await scriptPost("updateRsvp", {
      row: r.row.row, expectName: r.row.name, name: r.row.name, attending: r.attending,
      guests: r.attending === "yes" ? Math.max(1, Number(r.row.guests) || 1) : 0,
      phone: String(r.row.phone ?? ""),
      message: (before ? `${before}\n\n${message}` : message).slice(0, 1000),
    });
    // the sheet moved since it was read: a row of its own still reaches the wishes wall
    if (!res.ok && /changed|no longer/i.test(String(res.error))) res = null;
  }
  if (!res) {
    if (!r && !entry.entourage) return bad("Please send your RSVP first. You can leave your message with it.", 409);
    const attending = r?.attending ?? "yes";
    res = await scriptPost("rsvp", {
      name: entry.name, attending, phone: "", message,
      guests: attending === "yes" ? (r?.row ? Math.max(1, r.guests) : entry.pax) : 0,
      guestLink: "", submittedAt: new Date().toISOString(),
    });
  }
  if (res.ok) revalidateTag(WISHES_TAG);
  return NextResponse.json({ ok: res.ok, error: res.ok ? undefined : "We couldn’t send your message. Please try again." }, { status: res.ok ? 200 : 502 });
}
