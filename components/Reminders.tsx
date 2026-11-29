"use client";
import { useEffect, useRef, useState } from "react";
import { defaultWedding } from "@/lib/wedding";
import { useWedding } from "./WeddingProvider";

const SPOTLIGHT_MS = 2800;

// A small line icon for each note, picked from its title (reminders added in the dashboard get one too; a heart otherwise).
const ICONS: [RegExp, React.ReactNode][] = [
  [/arriv|time|early|punctual|schedule/i, <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>],
  [/dress|attire|wear|outfit|color|colour/i, <path d="M12 6.2a1.8 1.8 0 1 0-1.8-1.8M12 6.2v1.6L3.6 14.3a1 1 0 0 0 .6 1.8h15.6a1 1 0 0 0 .6-1.8L12 7.8" />],
  [/phone|unplug|camera|photo|flash|silent/i, <><path d="M8.5 6.5 9.8 4.5h4.4l1.3 2H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18.5H5A1.5 1.5 0 0 1 3.5 17V8A1.5 1.5 0 0 1 5 6.5Z" /><circle cx="12" cy="12.3" r="3.3" /><path d="M3.5 3.5 20.5 20.5" /></>],
  [/seat|guest|plus|invit|reserv|kid|child/i, <><path d="M7 11V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5V11" /><path d="M5.5 11h13v3h-13zM7 14v6M17 14v6" /></>],
  [/stay|celebrat|exit|party|danc|reception|fun/i, <path d="M12 3.5l1.6 4.9 4.9 1.6-4.9 1.6L12 16.5l-1.6-4.9L5.5 10l4.9-1.6ZM18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" />],
  [/gift|present|envelope/i, <><path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13" /><path d="M12 7C10 3 7 4.2 8.2 6.2 9 7 12 7 12 7Zm0 0c2-4 5-2.8 3.8-.8C15 7 12 7 12 7Z" /></>],
  [/park|car|transport|drive/i, <><path d="M5 16.5V12l1.8-4.6A1.5 1.5 0 0 1 8.2 6.5h7.6a1.5 1.5 0 0 1 1.4.9L19 12v4.5z" /><path d="M5 12h14M7.5 19v-2.5M16.5 19v-2.5" /></>],
];
const HEART = <path d="M12 19.5s-7-4.3-7-9.5A4 4 0 0 1 12 7.5 4 4 0 0 1 19 10c0 5.2-7 9.5-7 9.5Z" />;
const iconFor = (title: string) => ICONS.find(([re]) => re.test(title))?.[1] ?? HEART;

/** "Gentle Reminders": a fanned row of small photos, a title, and the notes as small paper cards, each with a line icon. */
export default function Reminders() {
  const wedding = useWedding();
  const r = { ...defaultWedding.reminders, ...wedding.reminders };
  const items = (r.items ?? []).filter((it) => it.title || it.text);
  const photos = (r.photos ?? []).filter(Boolean).slice(0, 6);

  // The photos are dealt out of a stack once the row scrolls into view, then a "spotlight" moves from photo to photo:
  // the lit one rises, straightens and catches a sheen of light. Hover / tap a photo to bring it forward yourself.
  const row = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(-1);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { setInView(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!inView || held || photos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // first spotlight after the deal has finished
    const start = setTimeout(() => setActive((a) => (a + 1) % photos.length), active < 0 ? 900 + photos.length * 110 : SPOTLIGHT_MS);
    return () => clearTimeout(start);
  }, [inView, held, active, photos.length]);
  return (
    <section id="reminders" className="section sec-ivory reminders grain">
      <div className="container gr">
        {photos.length > 0 && (
          <div ref={row} className={`gr-photos ${seen ? "is-dealt" : ""}`} aria-hidden onMouseLeave={() => setHeld(false)}>
            {photos.map((src, i) => (
              <span key={src + i} className={`gr-photo ${i === active ? "is-lit" : ""}`}
                style={{ "--i": i - (photos.length - 1) / 2, "--k": i } as React.CSSProperties}
                onMouseEnter={() => { setHeld(true); setActive(i); }} onClick={() => setActive(i)}>
                <span className="gr-photo-in"><img src={src} alt="" loading="lazy" decoding="async" /></span>
              </span>
            ))}
          </div>
        )}
        <header className="gr-head reveal">
          <h2 className="gr-title">{r.title || "Gentle Reminders"}</h2>
          {r.intro && <p className="gr-intro">{r.intro}</p>}
        </header>
        <div className="gr-list">
          {items.map((it, i) => (
            <article key={i} className={`gr-item reveal d${Math.min(i, 3) + 1}`}>
              <span className="gr-icon" aria-hidden><svg viewBox="0 0 24 24">{iconFor(it.title)}</svg></span>
              {it.title && <h3 className="gr-item-title">{it.title}</h3>}
              {it.text && <p className="gr-item-text">{it.text}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
