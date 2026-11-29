"use client";
// Love story: a timeline of chapters (when · title · text · photo), edited in the dashboard's Love Story tab.
// Scroll animation: each chapter card swings in from its own side (left, then right…) every time it scrolls
// into view. Only the card moves; its photo and words stay still inside it.
import { useEffect, useRef } from "react";
import Image from "next/image";
import { useWedding } from "./WeddingProvider";
import { photoSide } from "@/lib/wedding";

export default function LoveStory() {
  const { loveStory } = useWedding();
  const chapters = (loveStory?.chapters ?? []).filter((c) => c.title || c.text || c.image);
  const line = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const ol = line.current;
    if (!ol) return;
    const items = Array.from(ol.querySelectorAll<HTMLElement>(".story-item"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach((el) => el.classList.add("seen"));
      return;
    }
    // reveal when a card comes on screen; reset once it is fully off screen, so it plays again next time
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.intersectionRatio >= 0.08) e.target.classList.add("seen");
      else if (!e.isIntersecting) e.target.classList.remove("seen");
    }), { threshold: [0, 0.08] });

    // wait until the envelope intro is gone, so no card plays its reveal behind it
    let mo: MutationObserver | undefined;
    const start = () => items.forEach((el) => io.observe(el));
    if (document.body.classList.contains("locked")) {
      mo = new MutationObserver(() => {
        if (!document.body.classList.contains("locked")) { mo?.disconnect(); start(); }
      });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    } else start();
    return () => { io.disconnect(); mo?.disconnect(); };
  }, [chapters.length]);

  if (!chapters.length) return null;

  return (
    <section id="love-story" className="section sec-cream grain story">
      <div className="container">
        <header className="sec-head reveal">
          <p className="eyebrow">{loveStory.eyebrow}</p>
          <h2 className="title">{loveStory.title}</h2>
          <div className="rule" />
          {loveStory.intro && <p className="lead story-intro">{loveStory.intro}</p>}
        </header>

        <ol ref={line} className="story-line">
          {chapters.map((c, i) => (
            <li key={i} className={`story-item ${photoSide(c, i) === "right" ? "flip" : ""} ${c.image ? "" : "no-photo"}`}>
              {/* chapter number on the thread that runs through the timeline */}
              <span className="story-node" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              {c.image && (
                <figure className="story-photo">
                  <span className="story-shot">
                    {/* Library photos are 2000×3000 originals but show at ≤340px: serve a resized copy so it
                        downloads and decodes fast. Fetch early (eager, low priority) so it is ready before the card
                        swings in. Uploaded/remote photos pass through untouched. */}
                    <Image src={c.image} alt={c.title} fill sizes="(max-width: 759px) 46vw, 340px" quality={78}
                      loading="eager" fetchPriority="low" unoptimized={!c.image.startsWith("/")} />
                  </span>
                </figure>
              )}
              <div className="story-text">
                {c.when && <p className="story-when">{c.when}</p>}
                {c.title && <h3 className="story-title">{c.title}</h3>}
                {c.text && <p className="story-body">{c.text}</p>}
              </div>
            </li>
          ))}
        </ol>
        {/* the thread ends in a small heart: the story continues */}
        <div className="story-end" aria-hidden>
          <svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
        </div>
      </div>
    </section>
  );
}
