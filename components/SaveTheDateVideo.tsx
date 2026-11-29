"use client";
// Save the Date film: shows the chosen thumbnail with a play button; the YouTube player is only loaded after a tap.
import { useState } from "react";
import { useWedding } from "./WeddingProvider";
import { youtubeEmbed, youtubeId, youtubeThumb } from "@/lib/youtube";

export default function SaveTheDateVideo() {
  const wedding = useWedding();
  const [playing, setPlaying] = useState(false);
  const video = wedding.video;
  const id = youtubeId(video?.url);
  if (!id) return null;

  const play = () => {
    // let the background song step aside while the film plays
    window.dispatchEvent(new Event("wedding:pause-music"));
    setPlaying(true);
  };

  return (
    <section id="video" className="section sec-dark std-video">
      <div className="container">
        <header className="sec-head reveal">
          <p className="eyebrow">{video.eyebrow || "A little film for you"}</p>
          <h2 className="title">{video.title || "Save the Date"} <em>Film</em></h2>
          <div className="rule" />
        </header>

        <div className="vid-frame reveal d1">
          {playing ? (
            <iframe
              src={youtubeEmbed(id)}
              title={`${wedding.groom} & ${wedding.bride} — Save the Date`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <button type="button" className="vid-poster" onClick={play} aria-label="Play the Save the Date video">
              <img src={video.thumbnail || youtubeThumb(id)} alt="" loading="lazy" decoding="async" />
              <span className="vid-shade" />
              <span className="vid-play" aria-hidden>
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
