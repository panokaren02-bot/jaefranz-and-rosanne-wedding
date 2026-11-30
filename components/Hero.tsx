"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWedding, useHiddenSections } from "./WeddingProvider";
import { weddingDate, weekdayOf } from "@/lib/date";
import { defaultWedding, type PhotoSlot, type Wedding } from "@/lib/wedding";

const SLIDE_MS = 6500;
const MIN_SLIDES = 3; // fewer saved slides than this are topped up from the other photos on the site

const key = (u?: string) => { try { return u ? decodeURI(u) : ""; } catch { return u ?? ""; } };

/** The hero slideshow, always complete: the owner's slides (minus photos shown in Save the Date), each given the phone
 *  (portrait) or computer (landscape) photo it lacks, then topped up to MIN_SLIDES — all from photos not used yet. */
function heroSlides(w: Wedding): PhotoSlot[] {
  const sd = w.photos.slots.savedate ?? {};
  const taken = new Set([...(w.photos.savedateSlides ?? []), sd.m, sd.d].filter(Boolean).map(key));
  const slides = (w.photos.heroSlides ?? [])
    .map((s): PhotoSlot => ({ m: taken.has(key(s.m)) ? undefined : s.m, d: taken.has(key(s.d)) ? undefined : s.d }))
    .filter((s) => s.m || s.d);

  // spare photos, best first: the hero photo, the built-in slideshow, then other full-screen backgrounds
  const slots = w.photos.slots;
  const spare = [slots.hero, ...defaultWedding.photos.heroSlides, slots.loader, slots.invite, slots.rsvp, slots.thanks, slots.entourage, slots.dresscode];
  const used = new Set([...taken, ...slides.flatMap((s) => [s.m, s.d]).filter(Boolean).map(key)]);
  const next = (side: "m" | "d") => {
    for (const p of spare) {
      const src = p?.[side];
      if (src && !used.has(key(src))) { used.add(key(src)); return src; }
    }
  };

  for (const s of slides) { s.m ??= next("m"); s.d ??= next("d"); }
  while (slides.length < MIN_SLIDES) {
    const add = { m: next("m"), d: next("d") };
    if (!add.m && !add.d) break;
    slides.push(add);
  }
  if (!slides.length) slides.push(slots.hero ?? defaultWedding.photos.slots.hero);
  return slides;
}

function diff(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now());
  const s = Math.floor(ms / 1000);
  return { done: ms === 0, units: { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Minutes: Math.floor((s % 3600) / 60), Seconds: s % 60 } };
}

export default function Hero() {
  const wedding = useWedding();
  const ref = useRef<HTMLElement>(null);
  const [t, setT] = useState<ReturnType<typeof diff> | null>(null);
  const [play, setPlay] = useState(false);
  const [slide, setSlide] = useState(0);
  // slides whose photo failed to load are left out (the slideshow never shows a broken image)
  const [broken, setBroken] = useState<Set<string>>(() => new Set());

  const all = useMemo(() => heroSlides(wedding), [wedding]);
  const ok = all.filter((s) => !broken.has(key(s.m ?? s.d)));
  const slides = ok.length ? ok : all.slice(0, 1);
  const shown = slide % slides.length;
  const onBroken = (s: PhotoSlot) => setBroken((b) => new Set(b).add(key(s.m ?? s.d)));

  useEffect(() => {
    const target = weddingDate(wedding);
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [wedding]);

  // Start the entrance once the envelope intro has finished and the page unlocks.
  useEffect(() => {
    const check = () => !document.body.classList.contains("locked") && (setPlay(true), true);
    let mo: MutationObserver | undefined;
    const t0 = setTimeout(() => {
      if (check()) return;
      mo = new MutationObserver(() => { if (check()) mo?.disconnect(); });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }, 50);
    // or earlier: "View Invitation" reveals the hero while the envelope is still fading out
    const reveal = () => setPlay(true);
    window.addEventListener("wedding:reveal", reveal);
    return () => { clearTimeout(t0); mo?.disconnect(); window.removeEventListener("wedding:reveal", reveal); };
  }, []);

  // Crossfade loop (paused for reduced motion).
  useEffect(() => {
    if (!play || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setSlide((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [play, slides.length]);

  // Gentle scroll parallax.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty("--p", Math.min(1, Math.max(0, window.scrollY / el.offsetHeight)).toFixed(4)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);

  const rsvpOn = !useHiddenSections().includes("rsvp");
  const units = Object.entries(t?.units ?? { Days: 0, Hours: 0, Minutes: 0, Seconds: 0 });

  return (
    <section id="home" ref={ref} className="hero" data-play={play} style={{ "--slide-ms": `${SLIDE_MS}ms` } as React.CSSProperties}>
      <div className="hero-bg">
        {slides.map((s, i) => (
          <picture key={key(s.m ?? s.d)} className={`hero-slide ${i === shown ? "on" : ""}`}>
            {s.m && s.d && <source media="(min-width: 760px)" srcSet={s.d} />}
            <img src={s.m ?? s.d} alt={i === 0 ? `${wedding.groom} and ${wedding.bride}` : ""}
              loading={i < 2 ? "eager" : "lazy"} decoding="async" fetchPriority={i === 0 ? "high" : "auto"}
              onError={() => slides.length > 1 && onBroken(s)} />
          </picture>
        ))}
      </div>
      <div className="shade" />

      <div className="hero-inner">
        <p className="hero-eyebrow">We&rsquo;re getting married!</p>
        <h1>{wedding.groom} <span className="amp">&amp;</span> {wedding.bride}</h1>

        <p className="hero-date">{weekdayOf(wedding)}, {wedding.dateLabel}</p>
        <p className="hero-meta">
          <span className="hm-time">{wedding.ceremony.time}</span>
          <span className="hm-dot">·</span>
          <span className="hm-venue">{wedding.ceremony.name}</span>
        </p>

        {t?.done ? (
          <p className="hero-today">Today, we say &ldquo;I do&rdquo;</p>
        ) : (
          <div className="countdown" role="timer" aria-label="Countdown to the wedding">
            {units.map(([label, n]) => (
              <div key={label} className="unit">
                <div className="num" suppressHydrationWarning>{t ? String(n).padStart(2, "0") : "--"}</div>
                <div className="lbl">{label}</div>
              </div>
            ))}
          </div>
        )}

        {rsvpOn && (
          <div className="hero-cta">
            <a className="hero-btn" href="#rsvp">
              Kindly RSVP
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <div className="hero-dots" aria-hidden>
          {slides.map((_, i) => <i key={i} className={i === shown ? "on" : ""} />)}
        </div>
      )}
    </section>
  );
}
