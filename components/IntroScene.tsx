"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWedding } from "./WeddingProvider";
import { weekdayOf } from "@/lib/date";
import Monogram from "./Monogram";
import { defaultWedding } from "@/lib/wedding";
import { BOUQUETS, bouquetSrc, openingPalette, type OpeningPalette } from "@/lib/opening";

// closed → opening (seal + flap) → rising (card drawn out) → ready (card stays in the envelope, photos fan out,
// "View Invitation" button) → leaving → open
export type Stage = "closed" | "opening" | "rising" | "ready" | "leaving" | "open";

// Card geometry, in envelope heights (H). Keep in sync with .env-card-wrap / .env-card in globals.css.
const CARD_TOP = 0.04;   // card's top edge sits just inside the envelope
const CARD_H = 2.1;      // card is taller than the envelope (the rest is hidden in the pocket)
const RISE = 1.7;        // how far it is pulled out — its bottom stays tucked inside (CARD_TOP + CARD_H - RISE = 0.44H)
const SPREAD = 1.06;      // width of envelope + photos, in envelope widths (the photos stay inside the envelope's width)
const ctaSpace = (vh: number) => (vh < 760 ? 124 : 150); // px kept free below the envelope for the countdown + button (tighter on short phones, see globals.css)

// Deterministic "random" dust (same on server and client → no hydration mismatch)
const rand = (i: number, n: number) => { const x = Math.sin(i * 91.37 + n * 12.9) * 43758.5453; return +(x - Math.floor(x)).toFixed(3); };
const dust = Array.from({ length: 26 }, (_, i) => ({
  left: rand(i, 1) * 100, delay: -rand(i, 2) * 18, dur: 12 + rand(i, 3) * 14,
  size: 2 + rand(i, 4) * 3.5, drift: Math.round((rand(i, 5) - 0.5) * 120), op: 0.3 + rand(i, 6) * 0.5,
}));

// Background collage: c1..c12 from scripts/optimize-images.mjs. Positions live in CSS (.c1 … .c12).
// Captions are edited in the dashboard (opening.captions); only polaroids show one.
const collage: { kind: "pola" | "print"; tape?: "l" | "r" }[] = [
  { kind: "pola" }, { kind: "print", tape: "r" }, { kind: "pola" },
  { kind: "print", tape: "l" }, { kind: "pola" }, { kind: "print" },
  { kind: "pola", tape: "l" }, { kind: "pola" }, { kind: "print", tape: "r" },
  { kind: "pola" }, { kind: "print" }, { kind: "pola" },
];


export default function IntroScene({ stage, onOpen, onView }: { stage: Stage; guest?: string; onOpen: () => void; onView: () => void }) {
  const wedding = useWedding();
  const weekday = weekdayOf(wedding);
  const slots = wedding.photos.slots;
  const o = { ...defaultWedding.opening, ...wedding.opening };
  o.bouquet = bouquetSrc(o.bouquet, defaultWedding.opening.bouquet);
  const pal = useMemo(() => openingPalette(o.colors), [o.colors]);
  const cardPhoto = slots.card.d ?? slots.card.m;
  const sidePhotos = ([["l", slots.envLeft], ["r", slots.envRight], ["c", slots.envCenter]] as const)
    .map(([side, s]) => [side, s?.m ?? s?.d] as const).filter(([, src]) => !!src);
  const cta = useRef<HTMLButtonElement>(null);
  // "48 days to go" above the button (worked out in the browser, so the server render never disagrees)
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => { setDays(Math.floor((new Date(wedding.dateISO).getTime() - Date.now()) / 86_400_000)); }, [wedding.dateISO]);
  const scene = useRef<HTMLDivElement>(null);
  // tall, cascading bouquets hang down the envelope's side; wide ones sit in the corner (see .env-deco-tall)
  const decoImg = useRef<HTMLImageElement>(null);
  // included bouquets are known up front (so the bouquet arrives with the envelope, already in place); an uploaded one is
  // measured when it loads and stays invisible until then (no jump from the corner to the side)
  const knownTall = BOUQUETS.find(([src]) => src === o.bouquet)?.[2];
  const [measuredTall, setMeasuredTall] = useState<boolean | null>(null);
  const tallDeco = knownTall ?? measuredTall;
  const checkDeco = useCallback(() => { const i = decoImg.current; if (i?.naturalWidth) setMeasuredTall(i.naturalHeight > i.naturalWidth * 1.5); }, []);
  useEffect(() => { setMeasuredTall(null); checkDeco(); }, [o.bouquet, checkDeco]);
  const envRef = useRef<HTMLButtonElement>(null);

  const stageNow = useRef(stage);
  stageNow.current = stage;
  const hasPics = sidePhotos.length > 0;

  // Fit everything to the screen the guest actually has. Measured from the scene itself (not window.innerHeight),
  // and again whenever it changes size: phone toolbars showing/hiding, rotation, in-app browsers, late-loading fonts.
  const fit = useCallback(() => {
    const sc = scene.current, env = envRef.current;
    if (!sc || !env) return;
    const content = env.parentElement as HTMLElement; // .intro-content
    const vw = sc.clientWidth, vh = Math.min(sc.clientHeight, window.visualViewport?.height ?? Infinity);
    const st = stageNow.current;

    if (st === "closed") {
      // closed: shrink the envelope if the title + envelope + "Tap the seal" hint would not fit (short screens)
      env.style.width = "";
      const others = content.offsetHeight - env.offsetHeight;
      const maxW = ((vh - others - 12) * 600) / 440;
      if (env.offsetWidth > maxW) env.style.width = `${Math.max(170, Math.floor(maxW))}px`;
    }
    // 1% of the card's width, for phones without container-query units (see .env-card in globals.css)
    env.style.setProperty("--cq-px", `${((env.offsetWidth * 0.92) / 100).toFixed(2)}px`);

    if (st !== "rising" && st !== "ready") return;
    // open: fit envelope + pulled-out card + fanned photos above the button: scale down if needed and re-centre.
    // Untransformed position (offsetTop ignores the transform this sets, so it can be re-run while open)
    const H = env.offsetHeight, W = env.offsetWidth;
    const envTop = content.offsetTop + env.offsetTop;
    const top = envTop + (CARD_TOP - RISE) * H;
    const bottom = envTop + H + 0.06 * H;
    const CTA_SPACE = ctaSpace(vh);
    const room = vh - CTA_SPACE - vh * 0.035;
    const s = Math.min(1, room / (bottom - top), (vw * 0.98) / (W * (hasPics ? SPREAD : 1.04)));
    // centre envelope + button together, the button just below the envelope
    const groupH = (bottom - top) * s;
    const blockTop = Math.max(vh * 0.02, (vh - groupH - CTA_SPACE) / 2);
    const cy = envTop + H / 2;
    const ty = blockTop - cy - (top - cy) * s;
    sc.style.setProperty("--cta-b", `${Math.max(16, sc.clientHeight - blockTop - groupH - CTA_SPACE + 20).toFixed(1)}px`);
    sc.style.setProperty("--rs", s.toFixed(4));
    sc.style.setProperty("--rty", `${ty.toFixed(1)}px`);
    // "View Invitation": the card pops up (lifted by 5% of its 5H-tall wrap) and then comes forward until it covers the
    // screen. Its on-screen box after the pop → the zoom's origin, offset to the screen centre and scale.
    const cardTop = cy + (envTop + (CARD_TOP - RISE) * H - cy) * s + ty - 0.25 * H * s;
    const cardH = CARD_H * H * s, cardW = 0.92 * W * s;
    const cx = content.offsetLeft + env.offsetLeft + W / 2, cardCy = cardTop + cardH / 2;
    const k = Math.max(vw / cardW, vh / cardH) * 1.12;
    sc.style.setProperty("--zx", `${(cx - content.offsetLeft).toFixed(1)}px`);
    sc.style.setProperty("--zy", `${(cardCy - content.offsetTop).toFixed(1)}px`);
    sc.style.setProperty("--ztx", `${(vw / 2 - cx).toFixed(1)}px`);
    sc.style.setProperty("--zty", `${(sc.clientHeight / 2 - cardCy).toFixed(1)}px`);
    sc.style.setProperty("--zk", k.toFixed(3));
    sc.style.setProperty("--bx", `${(vw / 2).toFixed(1)}px`);
    sc.style.setProperty("--by", `${(sc.clientHeight / 2).toFixed(1)}px`);
  }, [hasPics]);

  useLayoutEffect(() => { if (stage === "closed" || stage === "rising") fit(); }, [stage, fit]);

  useEffect(() => {
    let raf = 0;
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    window.addEventListener("resize", again);
    window.addEventListener("orientationchange", again);
    window.visualViewport?.addEventListener("resize", again);
    document.fonts?.ready.then(again).catch(() => {});
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", again);
      window.removeEventListener("orientationchange", again);
      window.visualViewport?.removeEventListener("resize", again);
    };
  }, [fit]);

  useEffect(() => { if (stage === "ready") cta.current?.focus({ preventScroll: true }); }, [stage]);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !scene.current) return;
    scene.current.style.setProperty("--px", ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
    scene.current.style.setProperty("--py", ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
  };

  return (
    <div ref={scene} className={`intro stage-${stage}`} onPointerMove={onMove}>
      <div className="intro-bg" />

      {/* photo collage on the "table" */}
      <div className="collage" aria-hidden>
        {collage.map((c, i) => (
          <figure key={i} className={`cl ${c.kind} c${i + 1}`} style={{ animationDelay: `${0.05 + i * 0.07}s` }}>
            <img src={wedding.photos.collage[i] ?? `/images/c${i + 1}.webp`} alt="" decoding="async" />
            {c.kind === "pola" && o.captions?.[i] && <figcaption>{o.captions[i]}</figcaption>}
            {c.tape && <span className={`tape tape-${c.tape}`} />}
          </figure>
        ))}
      </div>

      <div className="intro-shade" />
      <div className="intro-linen" />
      <div className="intro-leak" />

      {o.dust !== false && <div className="intro-dust" aria-hidden>
        {dust.map((d, i) => (
          <span key={i} style={{
            left: `${d.left}%`, width: d.size, height: d.size, opacity: d.op,
            animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s`, ["--drift" as string]: `${d.drift}px`,
          }} />
        ))}
      </div>}

      <div className="intro-content">
        <header className="intro-head">
          {o.eyebrow && <p className="intro-eyebrow">{o.eyebrow}</p>}
          <h1 className="intro-names">{wedding.groom} <span className="amp">&amp;</span> {wedding.bride}</h1>
          <p className="intro-date">{weekday} <i /> {wedding.dateLabel}</p>
        </header>

        <button ref={envRef} className={`env ${sidePhotos.some(([side]) => side === "c") ? "env-3" : ""}`} onClick={onOpen} aria-label="Open the invitation">
          <span className="env-shadow" />
          <span className="env-back"><EnvelopeLiner id="back" p={pal} /></span>

          {/* photos tucked in behind the card; they fan out to the left and right once it is drawn out */}
          <span className="env-card-wrap">
            <span className="env-card">
              {/* full-width photo, monogram medallion pressed over its lower edge */}
              <span className="card-photo">
                <img src={cardPhoto} alt="" />
                <span className="card-medal"><Monogram /></span>
              </span>
              <span className="card-body">
                {o.invited && <span className="card-invited">{o.invited}</span>}
                {o.to && <span className="card-to">{o.to}</span>}
                <span className="card-names">{wedding.groom} <i>&amp;</i> {wedding.bride}</span>
                <span className="card-when">
                  <span>{weekday.slice(0, 3)}</span>
                  <b>{Number(wedding.dateISO.slice(8, 10))}</b>
                  <span>{wedding.dateLabel.split(" ")[0].slice(0, 3)} {wedding.dateISO.slice(0, 4)}</span>
                </span>
                {o.showTime !== false && wedding.ceremony.time && <span className="card-time">at {wedding.ceremony.time}</span>}
                {o.showVenue !== false && wedding.ceremony.name && (
                  <span className="card-venue">
                    {wedding.ceremony.name}
                    {wedding.ceremony.address && <small>{wedding.ceremony.address}</small>}
                  </span>
                )}
                {/* lower part of the card: an ornament + reception right under the text (in view while the card is drawn out,
                    before the photos rise), and a closing line at the very bottom (seen when the card pops up) */}
                <span className="card-orn" aria-hidden><Flourish /></span>
                {(o.cardNote || (o.showReception !== false && wedding.reception.name)) && (
                  <span className="card-foot">
                    {o.cardNote && <span className="card-note">{o.cardNote}</span>}
                    {o.showReception !== false && wedding.reception.name && <span className="card-rec">{wedding.reception.name}</span>}
                  </span>
                )}
                <span className="card-end">
                  <span className="card-sprig" aria-hidden><Flourish sprig /></span>
                  {o.cardClosing && <span className="card-closing">{o.cardClosing}</span>}
                  {o.showHashtag !== false && wedding.hashtag && <span className="card-tag">{wedding.hashtag}</span>}
                </span>
              </span>
            </span>
          </span>

          {/* in front of the card, behind the envelope's front. Clipped so a photo can only reach past the envelope's sides
              above its opening — it comes out of the envelope */}
          {sidePhotos.length > 0 && (
            <span className="env-pics" aria-hidden>
              {sidePhotos.map(([side, src]) => (
                <span key={side} className={`env-pic env-pic-${side}`}><img src={src} alt="" decoding="async" /></span>
              ))}
            </span>
          )}

          <span className="env-pocket">
            <EnvelopeFront p={pal} />
          </span>

          <span className="env-flap">
            <span className="flap-out"><FlapOuter p={pal} /></span>
            <span className="flap-in"><FlapInner p={pal} /></span>
          </span>

          {/* bouquet tucked over a bottom corner (mirrored for the right corner) */}
          {o.bouquet && (
            <span className={`env-deco ${o.bouquetSide === "right" ? "env-deco-r" : ""} ${tallDeco ? "env-deco-tall" : ""} ${tallDeco === null ? "env-deco-wait" : ""}`} aria-hidden>
              <img ref={decoImg} src={o.bouquet} alt="" fetchPriority="high" onLoad={checkDeco} />
            </span>
          )}

          <span className="env-seal">
            <span className="seal-half seal-l"><SealBody id="l" p={pal} /></span>
            <span className="seal-half seal-r"><SealBody id="r" p={pal} /></span>
          </span>
        </button>

        {o.hint && <p className="intro-hint"><span className="hint-dot" /> {o.hint}</p>}
      </div>

      <div className="intro-cta-wrap" aria-hidden={stage !== "ready"}>
        {o.countdown !== false && days !== null && days >= 0 && (
          <p className="intro-count">
            {days === 0 ? <span className="intro-count-txt">{o.todayText}</span>
              : <><b>{days}</b><span className="intro-count-txt">{days === 1 ? "day" : "days"} {o.countText}</span></>}
          </p>
        )}
        <button ref={cta} type="button" className="intro-cta" onClick={onView} tabIndex={stage === "ready" ? 0 : -1}>
          <span className="intro-cta-label">{o.button || "View Invitation"}</span>
          <span className="intro-cta-arrow" aria-hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </button>
      </div>
    </div>
  );
}

/* thin flourish for the card: a centred diamond with leaves and fading rules (`sprig`: a small leafy branch) */
function Flourish({ sprig }: { sprig?: boolean }) {
  if (sprig) return (
    <svg viewBox="0 0 80 26" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round">
      <path d="M8 20 C 26 12, 54 12, 72 20" />
      {[16, 26, 36, 44, 54, 64].map((x, i) => (
        <path key={x} d={i % 2 ? `M${x} 14.5 q 3 -7 9 -8 q -2 6 -9 8 Z` : `M${x} 15.5 q -3 -7 -9 -8 q 2 6 9 8 Z`} fill="currentColor" fillOpacity=".18" />
      ))}
      <circle cx="40" cy="9" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
  return (
    <svg viewBox="0 0 160 14" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round">
      <defs><linearGradient id="orn-fade-l" x1="0" x2="1"><stop offset="0" stopOpacity="0" stopColor="currentColor" /><stop offset="1" stopColor="currentColor" /></linearGradient></defs>
      <path d="M6 7 H62" stroke="url(#orn-fade-l)" /><path d="M98 7 H154" stroke="url(#orn-fade-l)" transform="rotate(180 126 7)" />
      <path d="M80 2 L85 7 L80 12 L75 7 Z" fill="currentColor" fillOpacity=".25" />
      <path d="M74 7 q -6 -6 -12 -3 q 5 4 12 3 Z M86 7 q 6 -6 12 -3 q -5 4 -12 3 Z" fill="currentColor" fillOpacity=".2" />
    </svg>
  );
}

/* ───────── envelope artwork (SVG) ───────── */
// Matte envelope, sunrise liner with line-drawn peonies, wax seal. Colours come from the dashboard (lib/opening.ts).

const SHADOW = "#3a1c12"; // warm umber, so shadows never read olive
type P = { p: OpeningPalette };

// matte paper: fine tooth + soft mottling, multiplied over the flat colour
function PaperDefs({ id }: { id: string }) {
  return (
    <>
      <filter id={`grain-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.09  0 0 0 0 0.05  0 0 0 0.11 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id={`mottle-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="3" seed="11" result="m" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.26  0 0 0 0 0.15  0 0 0 0 0.08  0 0 0 0.09 -0.02" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      {/* paper tooth lit from the top-left: tiny highlights and pits */}
      <filter id={`tooth-${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="t" />
        <feDiffuseLighting in="t" surfaceScale="0.9" lightingColor="#fff" result="l"><feDistantLight azimuth="225" elevation="58" /></feDiffuseLighting>
        <feColorMatrix in="l" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.16 0 0 0 -0.1" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
    </>
  );
}

const Paper = ({ d, id }: { d: string; id: string }) => (
  <>
    <path d={d} fill="#fff" filter={`url(#mottle-${id})`} />
    <path d={d} fill="#fff" filter={`url(#tooth-${id})`} />
    <path d={d} fill="#fff" filter={`url(#grain-${id})`} />
  </>
);

function EnvelopeFront({ p }: P) {
  // side flaps meet under the bottom flap; the bottom flap rises in a soft curved V to a rounded point
  const left = "M0 6 Q0 0 6 2 L292 214 Q300 222 292 230 L6 412 Q0 414 0 408 Z";
  const right = "M600 6 Q600 0 594 2 L308 214 Q300 222 308 230 L594 412 Q600 414 600 408 Z";
  const bottomEdge = "M0 398 C 96 336, 196 268, 270 214 Q300 190 330 214 C 404 268, 504 336, 600 398";
  const bottom = `${bottomEdge} L600 408 Q600 414 594 414 L6 414 Q0 414 0 408 Z`;
  return (
    <svg className="env-svg" viewBox="0 0 600 414" preserveAspectRatio="none" aria-hidden>
      <defs>
        <PaperDefs id="front" />
        <linearGradient id="sideL" x1="0" y1="0" x2="1" y2=".3">
          <stop offset="0" stopColor={p.env} /><stop offset=".7" stopColor={p.envShade} /><stop offset="1" stopColor={p.envDeep} />
        </linearGradient>
        <linearGradient id="sideR" x1="1" y1="0" x2="0" y2=".3">
          <stop offset="0" stopColor={p.env} /><stop offset=".7" stopColor={p.envShade} /><stop offset="1" stopColor={p.envDeep} />
        </linearGradient>
        <linearGradient id="bottomG" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={p.env} /><stop offset=".75" stopColor={p.envLight} /><stop offset="1" stopColor={p.envLighter} />
        </linearGradient>
        {/* the bottom flap sits on top of the side flaps: soft contact shadow just above its edge */}
        <filter id="foldShadow" x="-10%" y="-30%" width="120%" height="160%">
          <feDropShadow dx="0" dy="-1.5" stdDeviation="2.2" floodColor={SHADOW} floodOpacity="0.3" />
        </filter>
        <filter id="sideShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor={SHADOW} floodOpacity="0.22" />
        </filter>
      </defs>
      <path d={left} fill="url(#sideL)" filter="url(#sideShadow)" />
      <path d={right} fill="url(#sideR)" filter="url(#sideShadow)" />
      <Paper d={left} id="front" />
      <Paper d={right} id="front" />
      <path d={bottom} fill="url(#bottomG)" filter="url(#foldShadow)" />
      <Paper d={bottom} id="front" />
      {/* crisp folded edge: bright lip, then a hairline shadow under it */}
      <path d={bottomEdge} fill="none" stroke={p.edge} strokeOpacity=".75" strokeWidth="1.1" transform="translate(0 1)" />
      <path d={bottomEdge} fill="none" stroke={SHADOW} strokeOpacity=".22" strokeWidth=".8" transform="translate(0 -.6)" />
      {/* slight crease where the side flaps fold at the outer edges */}
      <path d="M1.5 8 L1.5 406 M598.5 8 L598.5 406" stroke={p.edge} strokeOpacity=".35" strokeWidth="1" />
    </svg>
  );
}

function FlapOuter({ p }: P) {
  const edge = "M0 4 C 104 72, 214 158, 270 204 Q300 230 330 204 C 386 158, 496 72, 600 4";
  const shape = `M0 4 Q0 0 6 0 L594 0 Q600 0 600 4 C 496 72, 386 158, 330 204 Q300 230 270 204 C 214 158, 104 72, 0 4 Z`;
  return (
    <svg className="env-svg flap-svg" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden>
      <defs>
        <PaperDefs id="flap" />
        <linearGradient id="flapG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.envShade} /><stop offset=".45" stopColor={p.env} /><stop offset="1" stopColor={p.envLighter} />
        </linearGradient>
        <filter id="flapShadow" x="-5%" y="-5%" width="110%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.4" floodColor={SHADOW} floodOpacity="0.3" />
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor={SHADOW} floodOpacity="0.14" />
        </filter>
      </defs>
      <path d={shape} fill="url(#flapG)" filter="url(#flapShadow)" />
      <Paper d={shape} id="flap" />
      <path d={edge} fill="none" stroke={p.edge} strokeOpacity=".7" strokeWidth="1.1" transform="translate(0 -.8)" />
      <path d="M0 1 L600 1" stroke={p.edge} strokeOpacity=".4" strokeWidth="1.2" />
    </svg>
  );
}

function FlapInner({ p }: P) {
  const d = "M0 240 L600 240 L600 236 C 496 168, 386 82, 330 36 Q300 10 270 36 C 214 82, 104 168, 0 236 Z";
  return (
    <svg className="env-svg flap-svg" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden>
      <defs><LinerPattern id="flapin" p={p} /></defs>
      <path d={d} fill={p.env} />
      {/* liner sits inside a paper border, like a lined envelope */}
      <path d={d} fill="url(#liner-flapin)" transform="translate(300 240) scale(.9) translate(-300 -240)" />
    </svg>
  );
}

// ruffled ring of n petals around radius r (wobble makes it look hand-drawn)
function ruffle(r: number, n: number, rot: number, wobble = 0.12) {
  const pt = (a: number, rr: number) => `${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2, b = rot + ((i + 1) / n) * Math.PI * 2;
    const k = 1 + Math.sin(i * 2.3 + r) * wobble;
    d += `${i ? "" : `M${pt(a, r * 0.8)}`} C${pt(a + 0.08, r * 1.12 * k)} ${pt(b - 0.08, r * 1.12 * k)} ${pt(b, r * 0.8)} `;
  }
  return d + "Z";
}

function Leaf({ x, y, a, s = 1, p }: P & { x: number; y: number; a: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} stroke={p.ink} strokeWidth={1 / s} strokeLinecap="round">
      <path d="M0 0 C 18 -20, 62 -22, 92 0 C 62 20, 18 18, 0 0 Z" fill={p.petal} />
      <path d="M2 0 Q 46 -3 88 0" fill="none" />
      {[18, 34, 50, 66].map((v) => <path key={v} d={`M${v} -1 Q ${v + 8} -8 ${v + 14} -12 M${v} 1 Q ${v + 8} 8 ${v + 14} 11`} fill="none" />)}
    </g>
  );
}

// line-drawn peony: peach petals, coral outlines
function Peony({ x, y, s = 1, rot = 0, p }: P & { x: number; y: number; s?: number; rot?: number }) {
  const line = { stroke: p.ink, strokeWidth: 1.1 / s, strokeLinejoin: "round" as const };
  const rings: [number, number, string][] = [[64, 12, p.petal], [54, 11, p.petalLight], [44, 10, p.petal], [34, 9, p.petalLight], [24, 8, p.petal], [14, 6, p.petalLight]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {rings.map(([r, n, fill], i) => <path key={i} d={ruffle(r, n, i * 0.37)} fill={fill} {...line} />)}
      {/* petal creases */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + 0.2, r1 = 18 + (i % 3) * 12;
        return <path key={i} d={`M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} q ${(Math.cos(a + 1.2) * 6).toFixed(1)} ${(Math.sin(a + 1.2) * 6).toFixed(1)} ${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 9).toFixed(1)}`} fill="none" {...line} />;
      })}
    </g>
  );
}

// sunrise liner: dawn sky (stripe1 → stripe2 → petal), fine sun rays and a rising sun with drawn halo rings,
// sketched clouds and stars, and small line-drawn peonies tucked into the lower corners. Colours: lib/opening.ts.
const SUN = { x: 300, y: 372 };
const rays = Array.from({ length: 30 }, (_, i) => {
  const a = Math.PI + (i / 30) * Math.PI, b = a + Math.PI / 60, r = 640;
  const pt = (t: number) => `${(SUN.x + Math.cos(t) * r).toFixed(1)} ${(SUN.y + Math.sin(t) * r).toFixed(1)}`;
  return `M${SUN.x} ${SUN.y} L${pt(a)} L${pt(b)} Z`;
}).join(" ");
const stars: [number, number, number][] = [[72, 46, 1], [168, 92, 0.7], [236, 34, 0.8], [384, 58, 0.75], [470, 30, 1], [536, 98, 0.7], [118, 150, 0.6], [498, 168, 0.6]];
const Star = ({ x, y, s, p }: P & { x: number; y: number; s: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7 Z" fill={p.petalLight} fillOpacity=".9" />
);
const cloud = (x: number, y: number, w: number) =>
  `M${x} ${y} q ${w * 0.12} ${-w * 0.14} ${w * 0.26} ${-w * 0.05} q ${w * 0.1} ${-w * 0.16} ${w * 0.27} ${-w * 0.06} q ${w * 0.14} ${-w * 0.08} ${w * 0.22} ${w * 0.04} q ${w * 0.1} ${w * 0.01} ${w * 0.25} ${w * 0.07}`;

function LinerPattern({ id, p }: P & { id: string }) {
  return (
    <>
      <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.stripe1} /><stop offset=".55" stopColor={p.stripe2} /><stop offset="1" stopColor={p.petal} />
      </linearGradient>
      <radialGradient id={`sun-${id}`} cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#fff8ea" /><stop offset=".55" stopColor={p.petalLight} /><stop offset="1" stopColor={p.petal} />
      </radialGradient>
      <radialGradient id={`glow-${id}`} cx={SUN.x} cy={SUN.y} r="330" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#fff3dc" stopOpacity=".75" /><stop offset=".45" stopColor={p.petalLight} stopOpacity=".28" /><stop offset="1" stopColor={p.petalLight} stopOpacity="0" />
      </radialGradient>
      <pattern id={`liner-${id}`} width="600" height="414" patternUnits="userSpaceOnUse">
        <rect width="600" height="414" fill={`url(#sky-${id})`} />
        <path d={rays} fill={p.petalLight} fillOpacity=".16" />
        <rect width="600" height="414" fill={`url(#glow-${id})`} />
        {stars.map(([x, y, k]) => <Star key={`${x}-${y}`} x={x} y={y} s={k} p={p} />)}
        <g fill="none" stroke={p.petalLight} strokeOpacity=".7" strokeWidth="1.2" strokeLinecap="round">
          <path d={cloud(70, 236, 150)} /><path d={cloud(96, 252, 110)} />
          <path d={cloud(384, 214, 160)} /><path d={cloud(420, 232, 118)} />
        </g>
        {/* rising sun: drawn halo rings, then the disc sitting on the horizon */}
        <g fill="none" stroke={p.ink} strokeOpacity=".45" strokeWidth="1">
          <circle cx={SUN.x} cy={SUN.y} r="118" strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx={SUN.x} cy={SUN.y} r="102" />
        </g>
        <circle cx={SUN.x} cy={SUN.y} r="88" fill={`url(#sun-${id})`} stroke={p.ink} strokeOpacity=".55" strokeWidth="1.1" />
        {/* horizon: soft dune lines */}
        <path d="M0 360 C 120 340, 210 352, 300 348 C 400 344, 480 330, 600 350 L600 414 L0 414 Z" fill={p.petal} />
        <path d="M0 360 C 120 340, 210 352, 300 348 C 400 344, 480 330, 600 350" fill="none" stroke={p.ink} strokeOpacity=".5" strokeWidth="1.1" />
        <path d="M0 386 C 140 372, 250 384, 340 378 C 440 372, 520 366, 600 380" fill="none" stroke={p.ink} strokeOpacity=".3" strokeWidth="1" />
        {/* corner peonies */}
        <Leaf x={96} y={352} a={-30} s={0.62} p={p} /><Leaf x={80} y={362} a={200} s={0.55} p={p} />
        <Leaf x={504} y={352} a={210} s={0.62} p={p} /><Leaf x={520} y={362} a={-20} s={0.55} p={p} />
        <Peony x={52} y={372} s={0.72} rot={-18} p={p} />
        <Peony x={548} y={372} s={0.72} rot={22} p={p} />
        <Peony x={128} y={398} s={0.46} rot={40} p={p} />
        <Peony x={472} y={398} s={0.46} rot={-36} p={p} />
      </pattern>
    </>
  );
}

function EnvelopeLiner({ id, p }: P & { id: string }) {
  return (
    <svg className="env-svg" viewBox="0 0 600 414" preserveAspectRatio="none" aria-hidden>
      <defs><LinerPattern id={id} p={p} /></defs>
      <rect width="600" height="414" rx="5" fill={p.env} />
      <rect x="22" y="20" width="556" height="394" rx="3" fill={`url(#liner-${id})`} />
    </svg>
  );
}

function SealBody({ id, p }: P & { id: string }) {
  return (
    <>
      <WaxSeal id={id} p={p} />
      <span className="seal-mono seal-mono-shadow"><Monogram /></span>
      <span className="seal-mono seal-mono-light"><Monogram /></span>
      <span className="seal-mono"><Monogram /></span>
    </>
  );
}

// warm coral wax seal (no blue in the reds, so it never reads violet) with a soft gold rim and the stamped monogram
function WaxSeal({ id, p }: P & { id: string }) {
  return (
    <svg className="seal-svg" viewBox="0 0 120 120" aria-hidden>
      <defs>
        <radialGradient id={`waxG-${id}`} cx="36%" cy="30%" r="75%">
          <stop offset="0" stopColor={p.waxHi} /><stop offset=".45" stopColor={p.wax} /><stop offset="1" stopColor={p.waxDark} />
        </radialGradient>
        <radialGradient id={`waxInner-${id}`} cx="60%" cy="65%" r="70%">
          <stop offset="0" stopColor={p.waxIn1} /><stop offset="1" stopColor={p.waxIn2} />
        </radialGradient>
        <filter id={`waxShadow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="1" dy="4" stdDeviation="3.5" floodColor="#2a0f08" floodOpacity=".55" />
        </filter>
      </defs>
      {/* irregular poured-wax edge */}
      <path filter={`url(#waxShadow-${id})`} fill={`url(#waxG-${id})`}
        d="M60 4 C 74 3, 82 9, 92 12 C 104 16, 109 26, 113 37 C 118 48, 116 58, 117 68 C 118 82, 111 92, 102 101 C 93 110, 82 115, 68 116 C 55 118, 44 117, 33 111 C 21 105, 12 97, 7 85 C 2 73, 3 62, 4 51 C 5 39, 10 27, 19 19 C 29 10, 44 5, 60 4 Z" />
      {/* stamped recess */}
      <circle cx="60" cy="60" r="38" fill={`url(#waxInner-${id})`} />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#3a140b" strokeOpacity=".5" strokeWidth="2" />
      <circle cx="60" cy="60" r="40.5" fill="none" stroke="#d2a26f" strokeOpacity=".32" strokeWidth="1.5" />
      {/* glossy highlight */}
      <ellipse cx="40" cy="30" rx="16" ry="7" fill="#fff" fillOpacity=".16" transform="rotate(-30 40 30)" />
    </svg>
  );
}
