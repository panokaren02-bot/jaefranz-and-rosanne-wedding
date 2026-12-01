import { DEFAULT_ORDER } from "./sections";
import type { CustomFont, FontRole, Sizes } from "./theme";
// ─────────────────────────────────────────────────────────────
//  ALL INVITATION CONTENT LIVES HERE — edit this file per client.
// ─────────────────────────────────────────────────────────────

export const defaultWedding = {
  // The site shows the groom first: "Jaefranz & Rosanne"
  groom: "Jaefranz",
  bride: "Rosanne",
  groomFull: "Jaefranz Carcueva",
  brideFull: "Rosanne Enolpe",
  monogram: ["R", "J"] as [string, string],
  monogramImage: "/monogram/monogram-new.png", // transparent PNG, dark shapes
  hashtag: "#JaefranzAndRosanneWedding",

  // ISO date with Dubai timezone offset (+04:00) — ceremony start (Thursday)
  dateISO: "2027-01-21T15:30:00+04:00",
  dateLabel: "January 21, 2027",

  meta: {
    title: "Jaefranz & Rosanne · Wedding Invitation",
    description: "You’re invited! Join Jaefranz & Rosanne as they say “I do” on Thursday, January 21, 2027 at St. Mary’s Catholic Church, Dubai. Open the invitation and RSVP.",
    // link preview shown in Messenger, Viber, WhatsApp, iMessage… (1200×630) — made from public/images/details/newLinkPreview.png
    image: "/og/jaefranz-rosanne-v2.jpg",
  },


  // Background music — loops after the envelope opens.
  music: "/audio/You're%20Still%20The%20One%20(Instrumental).mp3", // "You're Still The One (Instrumental)"

  ceremony: {
    label: "Ceremony",
    name: "St. Mary's Catholic Church, Dubai",
    address: "247 Oud Metha Rd - Umm Hurair Second - Dubai - United Arab Emirates",
    time: "3:30 PM",
    image: "ceremony",
    images: ["/images/details/newceremony%20(1).webp", "/images/details/newceremony%20(2).webp"] as string[],
    mapUrl: "https://maps.app.goo.gl/cq6AuvZuszsVUX2F6",
  },
  reception: {
    label: "Reception",
    name: "Dubai Marine Beach Resort & Spa",
    address: "3 21A St - Jumeirah 1 - Jumeirah - Dubai - United Arab Emirates",
    time: "5:30 PM",
    image: "reception",
    images: ["/images/details/receptions3.webp", "/images/details/reception2.webp", "/images/details/reception.webp"] as string[],
    mapUrl: "https://maps.app.goo.gl/2qQzbbAkrQ6UNv516",
  },

  // Save the Date film (YouTube), shown right after the calendar. Paste any YouTube link in the dashboard.
  // thumbnail: picture shown before playing (empty = YouTube's own thumbnail)
  video: {
    url: "https://youtu.be/nH8F-T9XVC4?si=H54xaErzBrUi-nN7",
    thumbnail: "/images/landscape/couples%20(14).webp",
    eyebrow: "A little film for you",
    title: "Save the Date",
  },

  // Love story timeline (after the video). Each chapter: when, title, text and a photo. Edit in the dashboard.
  // Placeholder photos for now (portrait or landscape; shown as a 4:5 print, centre-cropped) until the couple picks theirs.
  loveStory: {
    eyebrow: "How it all began",
    title: "Our Love Story",
    intro: "Every love story is beautiful, but ours is our favorite. Here are a few of the chapters that led us to forever.",
    chapters: [
      { when: "Once upon a time", title: "The Day We Met", image: "/images/portrait/couples%20(3).webp",
        text: "It began on an ordinary day that turned out to be anything but. A simple hello, a shared laugh, and a conversation that neither of us wanted to end." },
      { when: "Not long after", title: "Our First Date", image: "/images/portrait/couples%20(1).webp",
        text: "Nervous smiles, good food and hours that felt like minutes. By the end of the night we both knew this was the start of something special." },
      { when: "Through the years", title: "Growing Together", image: "/images/landscape/couples%20(7).webp",
        text: "Adventures and quiet days, challenges and celebrations — through every season we learned that home is wherever we are together." },
      { when: "One unforgettable day", title: "The Question", image: "/images/landscape/couples%20(4).webp",
        text: "With a full heart and a little trembling, one question was asked — and the answer was the easiest “yes” ever spoken." },
      { when: "January 21, 2027", title: "Forever Begins", image: "/images/landscape/couples%20(10).webp",
        text: "Now we begin our greatest chapter yet, and we would love for you to be there as we say “I do.”" },
    ] as StoryChapter[],
  },

  // Order of the day (edit times in the dashboard)
  schedule: [
    { time: "1:30 PM", label: "Entourage & Guest Arrival", note: "St. Mary's Catholic Church, Dubai" },
    { time: "3:30 PM", label: "Wedding Ceremony", note: "St. Mary's Catholic Church, Dubai" },
    { time: "5:30 PM", label: "Reception", note: "Dubai Marine Beach Resort & Spa" },
  ] as { time: string; label: string; note?: string }[],

  // Color motif — soft blues with ivory and champagne (matches the guest and entourage attire)
  motif: [
    { name: "Powder Blue", hex: "#BACDEB" },
    { name: "Dusty Blue", hex: "#7E96C2" },
    { name: "Slate Blue", hex: "#5C729E" },
    { name: "Champagne", hex: "#C9AE8C" },
    { name: "Ivory", hex: "#F1E7D6" },
  ],

  dressCode: {
    intro:
      "Semi-formal to formal. We’d love for everyone to share in the colors of our day — please find your group below for the look and palette we’ve chosen. Come comfortable, come beautiful, and come ready to celebrate with us!",
    // image: illustration shown in the group's panel (dashboard → Dress Code → Attire by group)
    groups: [
      {
        title: "The Entourage",
        image: "/images/details/entourage.png",
        gentlemen: "Ivory barong tagalog with black trousers and black dress shoes, finished with a white boutonnière.",
        ladies: "Floor-length gowns in the jewel-and-sunset tone assigned to your role — from silver and champagne to navy, burgundy, rose, rust, marigold and butter yellow.",
        colors: ["#B8B3AD", "#C9AE8C", "#2C3B66", "#7A1F2B", "#D48A8A", "#C1561F", "#EE9A3C", "#F2DC8A", "#F1E7D6", "#1B1B1B"],
        note: "Your exact color will be sent to you personally — kindly wait for it before shopping.",
      },
      {
        title: "Our Guests",
        image: "/images/details/guest.png",
        gentlemen: "Ivory or cream barong (long or short sleeves) with black trousers and dark dress shoes.",
        ladies: "Long or midi dresses in soft shades of blue — powder, periwinkle, dusty or slate. Flowing fabrics are perfect.",
        colors: ["#BACDEB", "#9DB3DC", "#7E96C2", "#5C729E", "#F2EADC", "#1C1C1C"],
        note: "We kindly ask that you skip white and ivory gowns — those belong to the bride.",
      },
    ] as { title: string; image?: string; gentlemen: string; ladies: string; colors: string[]; note?: string }[],
  },

  // Personal letter shown when the link has ?to=<slug> (slug = full name, lowercased, dashes).
  // See /invites for every guest's personal link. The Entourage section is built from the invites
  // (role → group) and shows only Approved people.
  letter: {
    lines: [
      "Yes, you read that right!",
      "As we count down the days to saying “I do,” we keep thinking about the people who have loved us, guided us and cheered us on — the ones we want closest to us when that moment comes.",
      "You are one of them.",
    ],
    // a short paragraph for each kind of role, shown just before the question ({nickname} works here too)
    notes: {
      sponsors: "Our day would not be complete without you walking down the aisle with us.",
      honor: "You have been there through every chapter of our story. There is no one we would rather have standing right beside us when we say “I do.”",
      squad: "You have filled our lives with laughter, support and so many memories. Our day would not be complete without you walking down the aisle with us.",
      little: "We have a very special job for you on our wedding day, and we can’t wait to see you walk down the aisle!",
      special: "You hold a special place in our hearts, and we would be honored to have you play a part in our ceremony.",
    },
    signoff: "With love,",
    // message the dashboard pre-fills when you share someone's link. {nickname} {name} {role} {couple} {link}
    shareMessage:
      "Hi {nickname}! 💌\n\n{couple} have a special question for you. Open your personal invitation here:\n{link}",
  },
  // Roles you add in the dashboard (Personal Invites → Roles), each with its own heading in the Entourage.
  // label = heading on the site, ask = the "Will you be …?" text. e.g. { label: "Candle Sponsors", ask: "our candle sponsor" }
  customRoles: [] as CustomRole[],
  // the line under "The Entourage" heading: the two families' surnames
  entourageFamilies: "Carcueva – Enolpe",
  // the bride's honor attendant: "Matron of Honor" (married) or "Maid of Honor" (unmarried) — switch in the dashboard (Entourage)
  honorTitle: "Matron of Honor" as HonorTitle,
  // No names in the code: every invite (and so the whole Entourage) comes from the "Invites" tab
  // of the Google Sheet, loaded through the Apps Script web app (see lib/content.ts).
  invites: [] as Invite[],

  invitation:
    "We invite you to join us as we receive the blessing of God on our marriage and share the joy of this beautiful beginning of our life together.",

  rsvp: {
    deadline: "January 01, 2027",
    // "A note on guests"
    message:
      "We can’t wait to celebrate with you! Please note that we are unable to extend invitations beyond those listed due to limited seating. Thank you for understanding!",
    maxGuests: 2,
    // "input": guests type their own name. "search": guests find their name in the guest list below
    // (encoded in the dashboard) and confirm pax, phone number and message. The list never reaches the browser.
    mode: "input" as RsvpMode,
    guestList: [] as GuestEntry[],
    // wishes wall below the RSVP: guests' messages, newest first
    showWishes: true,
    hiddenWishes: [] as string[], // submittedAt of messages hidden from the dashboard
  },

  // Reception seating, set in the dashboard (RSVP Responses). Guests look themselves up at /table
  // (the QR code at the venue door). Keyed by the guest's name, slugified, so a re-sent RSVP keeps its table.
  seating: {
    tables: {} as Record<string, string>,
    note: "Our ushers will be happy to help you find your seat.",
  },

  // "Gentle Reminders": a row of small photos, then short titled notes. Add, edit and reorder them in the dashboard (Reminders).
  reminders: {
    title: "Gentle Reminders",
    intro: "A few thoughtful notes to help everyone enjoy our celebration.",
    // five prints fanned in a row; the middle one sits in front
    photos: [
      "/images/landscape/couples%20(15).webp", "/images/landscape/couples%20(1).webp",
      "/images/portrait/couples%20(7).webp",
      "/images/landscape/couples%20(12).webp", "/images/landscape/couples%20(2).webp",
    ] as string[],
    items: [
      { title: "Arrival", text: "Please arrive at least 30 minutes early so you can find your seat and settle in before the ceremony begins. Thank you for being on time." },
      { title: "Dress Code", text: "Kindly dress in our wedding palette — you’ll find the details in the Dress Code section above." },
      { title: "Unplugged Ceremony", text: "Please keep your phones on silent and enjoy the moment with us. Our photographers will capture everything — kindly don’t step into the aisle or use flash." },
      { title: "Seating", text: "Our seats are limited and reserved for the guests named on your invitation. We kindly ask that you don’t bring additional guests." },
      { title: "Stay for the Celebration", text: "We’d love for you to stay until the newlyweds’ grand exit — the best moments are still to come." },
    ] as { title: string; text: string }[],
  },

  thanks: {
    title: ["Thank You,", "from the bottom of our hearts."],
    body:
      "Thank you for being part of our special day and for celebrating this beautiful milestone with us. Your presence and love mean so much to us and are truly the greatest gifts we could ask for.",
  },

  gifts: {
    intro:
      "With all that we have, we’ve been truly blessed.\nYour presence and prayers are all that we request.\nBut if you desire to give nonetheless,\na monetary gift would help us build our future together.",
    // TODO: replace with the couple's real accounts and QR images
    accounts: [
      { bank: "Bank", accountName: "To follow", accountNumber: "To follow", qr: "" },
      { bank: "GCash", accountName: "To follow", accountNumber: "To follow", qr: "" },
    ],
  },

  // Wedding playlist: a few favourite songs (YouTube links). Playing one pauses the background song; pausing or
  // stopping the playlist lets the background song carry on. The section hides itself until a valid link is added.
  playlist: {
    intro: "A few of the songs that carried us here. Press play — the background music will wait for you.",
    songs: [] as { title: string; artist: string; url: string }[],
  },

  // Snap & Share: page QR, share buttons and guest photo uploads (saved privately to a "Guest Photos" Drive folder).
  // albumUrl (optional): a shared album link (Google Photos / Drive) shown as "Open the shared album".
  // Snap & Share section. Each part can be switched off in the dashboard (Photos & Video → Snap & Share).
  snap: {
    eyebrow: "Snap & Share",
    title: "Capture the Moments",
    intro: "Scan to open our invitation, share it with family and friends, and send us the photos you take on our day.",
    albumUrl: "",
    scan: true, // QR code + "Save QR"
    share: true, // share buttons, copy link, hashtag
    uploads: true, // guests send their photos
  },

  // "Shared Moments": photos guests sent from Snap & Share, shown on the site (dashboard → Snap & Share).
  // The section appears on its own as soon as there is a guest photo to show (and stays away while there is none).
  moments: {
    enabled: true, // false = never on the site
    approval: false, // true = only photos marked "Show" appear; false = every upload appears unless marked "Hide"
    eyebrow: "From our guests",
    title: "Shared Moments",
    intro: "Our day through your eyes — thank you for every photo you sent us.",
    count: "{n} photos shared", // the little badge under the intro ({n} = number of photos; empty = hidden)
    byLabel: "Shared by", // above the guest's name on each print (empty = just the name)
    cta: "Share your photos", // button under the wall, to Snap & Share's upload (empty = no button)
  },

  // Page layout: order of the sections between the hero and the footer, and which are switched off.
  layout: {
    order: [...DEFAULT_ORDER] as string[],
    hidden: [] as string[],
    // sections left out on personal invite links (?to=…). RSVP by default: their Yes/No on the letter is their reply.
    inviteHidden: ["rsvp"] as string[],
  },

  // Fonts & colours (dashboard → Fonts & Colors). Empty = the original design. See lib/theme.ts.
  theme: {
    fonts: { display: "", body: "", script: "" } as Partial<Record<FontRole, string>>,
    customFonts: [] as CustomFont[],
    colors: {} as Record<string, string>,
    sizes: {} as Sizes, // text sizes per part of the site, in % (Fonts & Colors → Text sizes)
  },

  // Opening (dashboard → Opening): the "Save the Date" loading screen, then "You are invited" with the
  // "Open Invitation" button. Names and date come from Couple & Date. (Older envelope fields below are kept for saved content.)
  opening: {
    loaderTitle: "Save the Date",
    loaderReady: "Almost ready for",
    loaderCraft: "Crafting your invitation experience",
    loaderSeconds: 10, // how long the loading screen plays before "You are invited" (6–20 seconds)
    loaderPercent: true, // 0–100% under the progress bar
    youAre: "You are",
    invitedWord: "Invited!",
    openButton: "Open Invitation",
    eyebrow: "Together with their families",
    hint: "Tap the seal to open",
    invited: "You are invited",
    to: "to the wedding of",
    showTime: true,
    showVenue: true,
    // lower part of the card (seen while it is drawn out, and when it pops up on "View Invitation")
    cardNote: "Reception to follow",
    showReception: true,
    cardClosing: "We can't wait to celebrate with you",
    showHashtag: true,
    button: "View Invitation",
    countdown: true, // the "52 more days to go" line on the loading screen
    countText: "to go", // "48 days to go"
    todayText: "Today is the day",
    // handwritten captions on the 12 collage prints (only the polaroids — 1, 3, 5, 7, 8, 10, 12 — show one)
    captions: ["first chapter", "", "you & me", "", "forever", "", "us, always", "", "", "♡", "", "2027"] as string[],
    bouquet: "/decoration/sunflower-peach.webp", // transparent image over an envelope corner; "" = none (see BOUQUETS in lib/opening.ts)
    bouquetSide: "left" as "left" | "right",
    dust: true, // a few faint drifting specks on "You are invited"
    colors: {} as Record<string, string>, // envelope / liner / seal colours, see lib/opening.ts ({} = original)
  },

  // Every photo on the site. Local defaults live in /public/images; dashboard uploads become /api/photo/<driveId>.
  // m = portrait crop for phones, d = landscape crop for desktop (either may be missing).
  photos: {
    slots: {
      hero: { m: "/images/hero-m.webp", d: "/images/hero-d.webp" },
      savedate: { m: "/images/savedate-m.webp", d: "/images/savedate-d.webp" },
      ceremony: { d: "/images/ceremony-d.webp" },
      reception: { d: "/images/reception-d.webp" },
      dresscode: { m: "/images/dresscode-m.webp", d: "/images/dresscode-d.webp" },
      entourage: { m: "/images/entourage-m.webp", d: "/images/entourage-d.webp" },
      rsvp: { m: "/images/rsvp-m.webp", d: "/images/rsvp-d.webp" },
      thanks: { m: "/images/thanks-m.webp", d: "/images/thanks-d.webp" },
      card: { d: "/images/landscape/couples%20(5).webp" },
      // opening: loading-screen and "You are invited" backgrounds, and the Month / Day / Year cards
      loader: { m: "/images/loader-m.webp", d: "/images/loader-d.webp" },
      invite: { m: "/images/savedate-m.webp", d: "/images/savedate-d.webp" },
      envLeft: { m: "/images/portrait/couples%20(6).webp" },
      envRight: { m: "/images/portrait/couples%20(7).webp" },
      envCenter: { m: "/images/portrait/couples%20(3).webp" },
    } as Record<PhotoSlotKey, PhotoSlot>,
    // Save the Date top photo on phones: crossfades through these portrait photos (empty = use the slot above)
    savedateSlides: [
      "/images/portrait/couples%20(5).webp",
      "/images/portrait/couples%20(7).webp",
      "/images/portrait/couples%20(4).webp",
    ] as string[],
    gallery: [
      "/images/g1-m.webp", "/images/g2-d.webp", "/images/g3-m.webp", "/images/g4-d.webp",
      "/images/g5-m.webp", "/images/g6-d.webp", "/images/g7-m.webp", "/images/g8-d.webp",
      "/images/g9-m.webp", "/images/g10-d.webp", "/images/g11-m.webp", "/images/g12-d.webp",
    ] as string[],
    // hero background slideshow (crossfades in a loop); phone = portrait, computer = landscape.
    // Photos used in Save the Date are skipped automatically (components/Hero.tsx).
    // golden-hour dunes first (they carry the sunrise palette), then the wedding-day walks by the water
    heroSlides: [
      { m: "/images/portrait/couples%20(1).webp", d: "/images/landscape/couples%20(5).webp" },
      { m: "/images/portrait/couples%20(2).webp", d: "/images/landscape/couples%20(3).webp" },
      { m: "/images/portrait/couples%20(6).webp", d: "/images/landscape/couples%20(6).webp" },
      { m: "/images/portrait/couples%20(4).webp", d: "/images/landscape/couples%20(8).webp" },
      { m: "/images/portrait/couples%20(7).webp", d: "/images/landscape/couples%20(9).webp" },
    ] as { m?: string; d?: string }[],
    // opening-screen collage: exactly 12 prints (positions are fixed in CSS .c1 … .c12)
    collage: Array.from({ length: 12 }, (_, i) => `/images/c${i + 1}.webp`) as string[],
  },
};

export type PhotoSlot = { m?: string; d?: string };
export type StoryChapter = { when: string; title: string; text: string; image: string; side?: "auto" | "left" | "right" };
/** Which side a chapter's photo sits on: alternating, unless the chapter sets it. */
export const photoSide = (c: StoryChapter, i: number): "left" | "right" =>
  c.side === "left" || c.side === "right" ? c.side : i % 2 ? "right" : "left";
export type RsvpMode = "input" | "search";
/** A name the couple encoded for the RSVP search, with the number of seats reserved for them. */
export type GuestEntry = { name: string; pax: number };
/** A name found by the public RSVP search: its Entourage role (if any) and its current reply (if any). */
export type RsvpSearchEntry = GuestEntry & { entourage?: string; roleConfirmed?: boolean; replied?: { attending: "yes" | "no"; at: string; guests: number } };
export type InviteStatus = "pending" | "approved" | "declined";
export type CustomRole = { label: string; ask: string };
export type HonorTitle = "Maid of Honor" | "Matron of Honor";
export type Invite = { name: string; nickname: string; role: string; status?: InviteStatus; respondedAt?: string };
export const photoSlotInfo = {
  hero: "Hero (top of the page)",
  savedate: "Save the Date background",
  ceremony: "Ceremony venue",
  reception: "Reception venue",
  dresscode: "Dress Code banner",
  entourage: "Entourage banner",
  rsvp: "RSVP background",
  thanks: "Thank You background",
  card: "Invitation card (inside the envelope)",
  loader: "Loading screen background",
  invite: "“You are invited” background",
  envLeft: "Loading screen — Month card",
  envCenter: "Loading screen — Day card",
  envRight: "Loading screen — Year card",
} as const;
export type PhotoSlotKey = keyof typeof photoSlotInfo;

export type Wedding = typeof defaultWedding;

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function findInvite(w: Wedding, slug: string | null) {
  if (!slug) return undefined;
  return w.invites.find((i) => slugify(i.name) === slugify(slug));
}

/** Content for the browser: the RSVP guest list stays on the server (guests search it through /api/rsvp). */
export const forClient = <T extends Wedding>(w: T): T => ({ ...w, rsvp: { ...w.rsvp, guestList: [] } });

// Saved content wins; objects merge key by key so fields added later still get their defaults.
export function mergeContent<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (base && typeof base === "object") {
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(saved as Record<string, unknown>)) {
      out[k] = k in out ? mergeContent(out[k], v) : v;
    }
    return out as T;
  }
  return (saved === undefined || saved === null ? base : saved) as T;
}
