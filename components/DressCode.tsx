"use client";
import { Fragment } from "react";
import { useWedding } from "./WeddingProvider";
import Photo from "./Photo";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// What to Wear: every attire group (dashboard → Dress Code → Attire by group) as an editorial "page":
// numbered heading, framed illustration, gentlemen / ladies split by a hairline, palette and a closing note.
export default function DressCode() {
  const wedding = useWedding();
  const { intro, groups } = wedding.dressCode;

  return (
    <section id="dress-code" className="sec-cream">
      <div className="dress-hero">
        <div className="bg-photo"><Photo name="dresscode" alt="" /></div>
        <div className="shade" />
        <div className="inner reveal">
          <p className="eyebrow">Dress Code</p>
          <h2 className="title">What to <em>Wear</em></h2>
          <div className="rule" />
        </div>
      </div>
      <div className="section dress-body" style={{ paddingTop: 30 }}>
        <div className="narrow">
          <p className="lead center reveal">{intro}</p>
          {wedding.motif.length > 0 && (
            <div className="motif reveal d1">
              {wedding.motif.map((c) => (
                <div key={c.hex} className="motif-item">
                  <span className="motif-dot" style={{ background: c.hex }} />
                  <span className="motif-name">{c.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="attire-list">
          {groups.map((g, i) => (
            <Fragment key={g.title + i}>
              {i > 0 && <div className="attire-sep" aria-hidden="true"><span /></div>}
              <article className="attire-page">
                <header className="attire-head reveal">
                  {groups.length > 1 && <span className="attire-num">{NUMERALS[i] ?? i + 1}</span>}
                  <h3 className="attire-title">{g.title}</h3>
                </header>
                {g.image && (
                  <figure className="attire-art reveal d1">
                    <img src={g.image} alt={`${g.title} attire illustration`} loading="lazy" decoding="async" />
                  </figure>
                )}
                <div className="attire reveal d1">
                  <div className="attire-col">
                    <h4>Gentlemen</h4>
                    <p>{g.gentlemen}</p>
                  </div>
                  <div className="attire-col">
                    <h4>Ladies</h4>
                    <p>{g.ladies}</p>
                  </div>
                </div>
                {g.colors.length > 0 && (
                  <div className="attire-palette reveal d2">
                    <small>The Palette</small>
                    <div className="swatches">
                      {g.colors.map((c, k) => <span key={c + k} className="swatch" style={{ background: c }} title={c} />)}
                    </div>
                  </div>
                )}
                {g.note && <p className="attire-note reveal d2">{g.note}</p>}
              </article>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
