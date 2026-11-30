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
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ ok: false, error: "Invalid RSVP." }, { status: 400 });
  const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
  let name = clip(b.name, 120).trim();
  const attending = b.attending === "yes" ? "yes" : b.attending === "no" ? "no" : "";
  if (!name || !attending) return bad("Name and attendance are required.");
  const phone = clip(b.phone, 30).trim();
  if ((attending === "yes" || phone) && !PHONE.test(phone)) return bad("Please enter a valid phone number.");
  if (clip(b.message, 1000).trim().length < 3) return bad("Please leave a message for the couple.");

  // search mode: only encoded names (and the Entourage, 1 seat each) can reply, and never for more seats than reserved for them
  const content = await getContent();
  const { rsvp } = content;
  let maxPax = Math.max(1, Math.min(10, Number(rsvp.maxGuests) || 1));
  if (rsvp.mode === "search") {
    const entry = await guestByName(name);
    if (!entry) return bad("We couldn’t find your name on the guest list. Please search again or message the couple.", 404);
    if (entry.confirmed) return bad("You’ve already confirmed your attendance. Thank you! Message the couple if you need to change it.", 409);
    name = entry.name;
    maxPax = entry.pax;
  }

  const res = await scriptPost("rsvp", {
    name, attending, phone,
    guests: attending === "yes" ? Math.max(1, Math.min(maxPax, Number(b.guests) || 1)) : 0,
    message: clip(b.message, 1000),
    guestLink: clip(b.guestLink, 80),
    submittedAt: new Date().toISOString(),
  });
  if (res.ok) revalidateTag(WISHES_TAG); // new message shows on the wishes wall right away
  return NextResponse.json({ ok: res.ok, error: res.ok ? undefined : "Could not save your RSVP." }, { status: res.ok ? 200 : 502 });
}
