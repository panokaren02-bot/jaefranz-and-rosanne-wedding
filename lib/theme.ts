// Fonts & colours chosen in the dashboard ("Fonts & Colors"). Turned into a small <style> in app/layout.tsx
// that overrides the CSS variables in app/globals.css. Everything saved is re-validated here before it reaches CSS.

import { SECTIONS } from "./sections";

export type FontRole = "display" | "body" | "script";
export type CustomFont = { name: string; url: string };
export type SizeRole = "h" | "s" | "t";
/** Text sizes in percent per part of the site ("all" applies everywhere, multiplied with a part's own setting). */
export type Sizes = Record<string, Partial<Record<SizeRole, number>>>;
export type Theme = { fonts: Partial<Record<FontRole, string>>; customFonts: CustomFont[]; colors: Record<string, string>; sizes?: Sizes };

export const defaultTheme: Theme = { fonts: { display: "", body: "", script: "" }, customFonts: [], colors: {}, sizes: {} };

export const FONT_ROLES: { key: FontRole; label: string; hint: string; fallback: string; sample: string }[] = [
  { key: "display", label: "Headings", hint: "Names, titles, dates and venue names", fallback: "Georgia, serif", sample: "Save the Date" },
  { key: "body", label: "Body text", hint: "Paragraphs, letters and forms", fallback: "Georgia, serif", sample: "Together with our families, we invite you to celebrate our wedding." },
  { key: "script", label: "Script (calligraphy)", hint: "Handwritten accents such as “Save the Date” and “The Entourage”", fallback: "cursive", sample: "Forever & Always" },
];

/** The site's original fonts (loaded by next/font in app/layout.tsx); "" in the theme means "keep this one". */
export const DEFAULT_FONT_NAME: Record<FontRole, string> = { display: "Playfair Display", body: "EB Garamond", script: "Pinyon Script" };

type Preset = { id: string; name: string; file: string; kind: "script" | "serif" | "sans"; weight?: string; personal?: boolean };
// Files live in /public/fonts. `personal`: demo / personal-use licence — fine for a private wedding site, not for commercial use.
export const FONT_PRESETS: Preset[] = [
  { id: "great-vibes", name: "Great Vibes", file: "GreatVibes-Regular.woff2", kind: "script" },
  { id: "imperial-script", name: "Imperial Script", file: "ImperialScript-Regular.woff2", kind: "script" },
  { id: "anastasia-script", name: "Anastasia Script", file: "anastasia-script.ttf", kind: "script", personal: true },
  { id: "above-the-beyond", name: "Above the Beyond", file: "above-the-beyond.otf", kind: "script", personal: true },
  { id: "brittany-signature", name: "Brittany Signature", file: "brittany-signature.ttf", kind: "script", personal: true },
  { id: "playlist-script", name: "Playlist Script", file: "playlist-script.otf", kind: "script", personal: true },
  { id: "whitestar", name: "Whitestar", file: "whitestar.ttf", kind: "script", personal: true },
  { id: "beautiful-malera", name: "Beautiful Malera", file: "beautiful-malera.ttf", kind: "script", personal: true },
  { id: "the-seasons", name: "The Seasons", file: "the-seasons.otf", kind: "serif", personal: true },
  { id: "playlist-caps", name: "Playlist Caps", file: "playlist-caps.otf", kind: "serif", personal: true },
  { id: "cinzel", name: "Cinzel", file: "Cinzel-Variable.woff2", kind: "serif", weight: "400 900" },
  { id: "cormorant-garamond", name: "Cormorant Garamond", file: "CormorantGaramond-Variable.woff2", kind: "serif", weight: "300 700" },
  { id: "inter", name: "Inter", file: "Inter-Variable.woff2", kind: "sans", weight: "100 900" },
];

// Free Google Fonts (SIL Open Font Licence — free for any use), loaded from fonts.googleapis.com only when chosen.
export const GOOGLE_FONTS: Record<"script" | "serif" | "sans", string[]> = {
  script: ["Alex Brush", "Allura", "Arizonia", "Ballet", "Bilbo Swash Caps", "Birthstone", "Carattere", "Corinthia", "Dancing Script", "Ephesis", "Euphoria Script", "Herr Von Muellerhoff", "Italianno", "Lavishly Yours", "Love Light", "Luxurious Script", "Mea Culpa", "Monsieur La Doulaise", "Mrs Saint Delafield", "Ms Madi", "Parisienne", "Petit Formal Script", "Qwigley", "Rouge Script", "Sacramento", "Satisfy", "Send Flowers", "Style Script", "Tangerine", "The Nautigal", "WindSong"],
  serif: ["Abril Fatface", "Bellefair", "Bodoni Moda", "Cardo", "Castoro", "Cinzel Decorative", "Cormorant", "Cormorant Infant", "Crimson Pro", "DM Serif Display", "Della Respira", "Forum", "Fraunces", "Gilda Display", "Gloock", "Instrument Serif", "Italiana", "Libre Baskerville", "Libre Caslon Display", "Libre Caslon Text", "Lora", "Marcellus", "Marcellus SC", "Newsreader", "Old Standard TT", "Prata", "Rozha One", "Spectral", "Yeseva One", "Young Serif"],
  sans: ["Didact Gothic", "Josefin Sans", "Jost", "Lato", "Montserrat", "Mulish", "Nunito Sans", "Outfit", "Poppins", "Questrial", "Quicksand", "Raleway", "Tenor Sans", "Work Sans"],
};
export const GOOGLE_PREFIX = "g:";
const GOOGLE_SET = new Set(Object.values(GOOGLE_FONTS).flat());
/** Stylesheet URL for Google families (regular, semi-bold and italic where the family has them). */
export const googleCssUrl = (names: string[], full = true) =>
  `https://fonts.googleapis.com/css2?${names.map((n) => `family=${n.replace(/ /g, "+")}${full ? ":ital,wght@0,400;0,600;1,400" : ""}`).join("&")}&display=swap`;

export const COLOR_VARS: { key: string; label: string; hint: string; def: string }[] = [
  { key: "brown", label: "Main dark color", hint: "Headings, buttons, footer and dark panels", def: "#8a6a50" },
  { key: "wine", label: "Wine accent", hint: "Script titles and letter ink", def: "#9a6b52" },
  { key: "olive-dark", label: "Deep accent", hint: "Buttons, borders and the envelope shade", def: "#8c6f52" },
  { key: "olive", label: "Accent", hint: "Envelope and decorative lines", def: "#c9ab86" },
  { key: "gold", label: "Highlight", hint: "Small ornaments and dividers", def: "#b89a72" },
  { key: "gold-soft", label: "Soft highlight", hint: "Soft tan accents and countdown text", def: "#d6bc9a" },
  { key: "blush-soft", label: "Blush", hint: "Soft beige backgrounds", def: "#f3e7d8" },
  { key: "ivory", label: "Page background", hint: "The main background of the site", def: "#f6efe5" },
  { key: "cream", label: "Light background", hint: "Cards and alternate sections", def: "#efe4d5" },
  { key: "ink", label: "Text", hint: "Main text color", def: "#4a3d33" },
  { key: "ink-soft", label: "Soft text", hint: "Secondary text", def: "#6e5e51" },
  { key: "muted", label: "Muted text", hint: "Small captions and notes", def: "#9a8676" },
];

const HEX = /^#[0-9a-f]{6}$/i;
const SAFE_URL = /^\/(api\/photo\/[A-Za-z0-9_-]{20,80}|fonts\/[A-Za-z0-9_.-]+)$/;
const COLOR_KEYS = new Set(COLOR_VARS.map((c) => c.key));
export const CUSTOM_PREFIX = "custom:";

/** A font's display name, kept to characters that are safe inside a CSS string. */
export const cleanFontName = (s: string) => s.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60);

type Face = { family: string; url: string; weight?: string; google?: boolean };

/** The @font-face a theme font value ("great-vibes" or "custom:My Font") points to, or null for the default / unknown. */
export function resolveFont(value: string | undefined, custom: CustomFont[] = []): Face | null {
  if (!value) return null;
  if (value.startsWith(GOOGLE_PREFIX)) {
    const name = value.slice(GOOGLE_PREFIX.length);
    return GOOGLE_SET.has(name) ? { family: name, url: googleCssUrl([name]), google: true } : null;
  }
  if (value.startsWith(CUSTOM_PREFIX)) {
    const name = value.slice(CUSTOM_PREFIX.length);
    const f = custom.find((c) => c.name === name);
    if (!f || !SAFE_URL.test(f.url) || !cleanFontName(f.name)) return null;
    return { family: `wf-c-${cleanFontName(f.name)}`, url: f.url };
  }
  const p = FONT_PRESETS.find((x) => x.id === value);
  return p ? { family: `wf-${p.id}`, url: `/fonts/${p.file}`, weight: p.weight } : null;
}

export const fontFace = ({ family, url, weight }: Face) =>
  `@font-face{font-family:"${family}";src:url("${url}");font-display:swap;${weight ? `font-weight:${weight};` : ""}}`;

/** CSS for the live site: @font-face for the chosen fonts and overrides of the colour/font variables. "" when nothing changed. */
export function themeCss(theme: Partial<Theme> | undefined): string {
  if (!theme) return "";
  const faces: string[] = [];
  const google = new Set<string>();
  const vars: string[] = [];
  for (const r of FONT_ROLES) {
    const f = resolveFont(theme.fonts?.[r.key], theme.customFonts);
    if (!f) continue;
    if (f.google) google.add(f.family); else faces.push(fontFace(f));
    vars.push(`--font-${r.key}:"${f.family}",${r.fallback}`);
  }
  const colors = theme.colors ?? {};
  for (const [k, v] of Object.entries(colors)) if (COLOR_KEYS.has(k) && HEX.test(v)) vars.push(`--${k}:${v}`);
  if (HEX.test(colors.olive ?? "") || HEX.test(colors["gold-soft"] ?? ""))
    vars.push("--gold-grad:linear-gradient(120deg,var(--olive) 0%,color-mix(in srgb,var(--gold-soft) 45%,#fff) 45%,var(--gold-soft) 100%)");
  const sizes = sizesCss(theme.sizes);
  if (!faces.length && !vars.length) return sizes;
  // @import has to come first in the stylesheet. html:root beats the class next/font puts on <html> for its --font-* variables.
  return `${google.size ? `@import url("${googleCssUrl([...google])}");` : ""}${faces.join("")}${vars.length ? `html:root{${vars.join(";")}}` : ""}${sizes}`;
}

/* ───────── text sizes ───────── */

export const SIZE_ROLES: { key: SizeRole; label: string; hint: string }[] = [
  { key: "h", label: "Headings", hint: "Section titles and names" },
  { key: "s", label: "Subheadings", hint: "Small capitals above titles, item titles, dates" },
  { key: "t", label: "Text", hint: "Paragraphs, notes and lists" },
];
export const SIZE_MIN = 70, SIZE_MAX = 150;
/** Parts of the site whose text sizes can be set: the hero, every movable section, the footer. key → element id on the page. */
export const SIZE_PARTS: { key: string; label: string; anchor: string }[] = [
  { key: "hero", label: "Hero (top of the page)", anchor: "home" },
  ...SECTIONS.map((s) => ({ key: s.key as string, label: s.label, anchor: s.anchor as string })),
  { key: "footer", label: "Footer", anchor: "footer" },
];
// What counts as each kind of text. Text is any paragraph / list item / quote that isn't a heading or subheading
// (and not inside another one, so sizes never multiply twice).
const H_SEL = "h1,h2,.title,.sd-title,.invite-names,.footer-names";
const S_SEL = "h3,h4,.eyebrow,[class*='eyebrow'],.sd-sub,.rsvp-script,.gifts-script,.hero-date,.footer-date,.story-when";
const ROLE_SEL: Record<SizeRole, string> = {
  h: `:is(${H_SEL})`,
  s: `:is(${S_SEL}):not(:is(${H_SEL}))`,
  t: `:is(p,li,blockquote):not(:is(${H_SEL},${S_SEL})):not(:is(li,blockquote) *)`,
};
const cleanPct = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(v))) : 100);

/** CSS for the text sizes: `zoom` on the matching elements of each part (scales the text with its spacing; keeps each
 *  element's own responsive size). Never applies to the dashboard. */
export function sizesCss(sizes: Sizes | undefined): string {
  if (!sizes) return "";
  const all = sizes.all ?? {};
  const out: string[] = [];
  for (const part of SIZE_PARTS) {
    const own = sizes[part.key] ?? {};
    for (const r of SIZE_ROLES) {
      const k = (cleanPct(all[r.key]) / 100) * (cleanPct(own[r.key]) / 100);
      if (Math.abs(k - 1) < 0.001) continue;
      out.push(`html:not(:has(.db)) #${part.anchor} ${ROLE_SEL[r.key]}{zoom:${k.toFixed(3)}}`);
    }
  }
  return out.join("");
}

/** Font file → MIME type for the upload (browsers often leave File.type empty for fonts). */
export function fontMime(fileName: string): string | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "ttf" ? "font/ttf" : ext === "otf" ? "font/otf" : ext === "woff" ? "font/woff" : ext === "woff2" ? "font/woff2" : null;
}
