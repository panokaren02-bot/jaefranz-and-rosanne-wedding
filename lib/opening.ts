// Colours of the opening envelope (dashboard → Opening → Envelope colors). The SVG artwork in components/IntroScene.tsx
// is drawn from the palette built here; light and dark tones are derived from the chosen colours.

export const OPENING_COLORS: { key: string; label: string; hint: string; def: string }[] = [
  { key: "envelope", label: "Envelope", hint: "The paper of the envelope and its flap", def: "#f2c79a" },
  { key: "stripe1", label: "Liner sky (top)", hint: "Top of the sunrise sky inside the envelope", def: "#c96c42" },
  { key: "stripe2", label: "Liner sky (middle)", hint: "Middle of the sunrise sky, above the sun", def: "#f0a26a" },
  { key: "petal", label: "Liner sun & flowers", hint: "The sun, dunes, peonies and leaves on the liner", def: "#fbd0b4" },
  { key: "ink", label: "Liner outlines", hint: "Line drawing of the sun rings, dunes and flowers", def: "#c9643f" },
  { key: "seal", label: "Wax seal", hint: "The seal that cracks open", def: "#a24b3b" },
];

const HEX = /^#[0-9a-f]{6}$/i;

// Bouquets included with the site (public/decoration). Tall ones hang down the envelope's side automatically.
export const BOUQUETS: [src: string, name: string, tall: boolean][] = [
  ["/decoration/sunflower-peach.webp", "Sunflower & peach roses", false],
];
/** Bouquets that were removed from /public/decoration (and the old default that early dashboard saves stored without
 *  anyone choosing it): a saved one of these means "the default", so the envelope never shows a missing image. */
const RETIRED = new Set(["/decoration/peony-corner.webp", "/decoration/orchid-calla.webp", "/decoration/peony-bouquet.webp"]);
export const bouquetSrc = (v: string | undefined, def: string) => (v === undefined || RETIRED.has(v) ? def : v);

/** Blend a #rrggbb colour toward white (t > 0) or black (t < 0). */
export function tint(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = t > 0 ? 255 : 0, k = Math.abs(t);
  const ch = (v: number) => Math.round(v + (to - v) * k).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** Multiply a #rrggbb colour's channels (keeps a red a red when lightening it, unlike blending with white). */
const scale = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.min(255, Math.round(v * f)).toString(16).padStart(2, "0");
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
};

export type OpeningPalette = ReturnType<typeof openingPalette>;

/** Colours for the envelope artwork; light and dark tones are derived from the chosen (or default) colours. */
export function openingPalette(colors: Record<string, string> | undefined) {
  const set = (k: string) => { const v = colors?.[k]; return v && HEX.test(v) ? v.toLowerCase() : null; };
  const def = (k: string) => OPENING_COLORS.find((c) => c.key === k)!.def;
  const env = set("envelope") ?? def("envelope"), petal = set("petal") ?? def("petal"), seal = set("seal") ?? def("seal");
  return {
    env,
    envLight: tint(env, 0.05),
    envLighter: tint(env, 0.08),
    envShade: tint(env, -0.07),
    envDeep: tint(env, -0.11),
    edge: tint(env, 0.45),
    stripe1: set("stripe1") ?? def("stripe1"),
    stripe2: set("stripe2") ?? def("stripe2"),
    petal,
    petalLight: tint(petal, 0.2),
    ink: set("ink") ?? def("ink"),
    waxHi: scale(seal, 1.48),
    wax: seal,
    waxDark: scale(seal, 0.52),
    waxIn1: scale(seal, 0.74),
    waxIn2: scale(seal, 1.05),
  };
}
