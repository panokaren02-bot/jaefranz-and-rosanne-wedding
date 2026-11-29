"use client";
// Background music source: an uploaded MP3/M4A, or a YouTube link (played by a hidden YouTube player on the site,
// see components/YouTubeMusic.tsx). Both are stored in the same `music` field; a YouTube link is recognised by its URL.
import { useState } from "react";
import { PhotoPicker, Text } from "./fields";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

type Mode = "file" | "youtube";

export default function MusicSource({ value, onChange, enabled }: { value: string; onChange: (v: string) => void; enabled: boolean }) {
  const savedYt = !!youtubeId(value);
  const [mode, setMode] = useState<Mode>(savedYt ? "youtube" : "file");
  const [link, setLink] = useState(savedYt ? value : "");
  const id = youtubeId(link);
  const live = mode === "youtube" ? savedYt && youtubeId(value) === id : !savedYt;

  return (
    <div className="db-music-src">
      <span className="db-label">Play from</span>
      <div className="db-seg db-music-mode" role="radiogroup" aria-label="Background music source">
        {([["file", "Upload MP3"], ["youtube", "YouTube link"]] as const).map(([m, t]) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{t}</button>
        ))}
      </div>

      {mode === "file" ? (
        <PhotoPicker label="Song (MP3 or M4A, up to 4 MB)" audio accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
          value={savedYt ? "" : value} enabled={enabled} onChange={onChange}
          hint={savedYt ? "The site is playing your YouTube link. Upload a song to use it instead." : "TikTok links can't be played — download the song as an MP3 first."} />
      ) : (
        <>
          <Text label="YouTube link" value={link} placeholder="https://youtu.be/…  or  https://www.youtube.com/watch?v=…"
            onChange={(v) => { setLink(v); const ok = youtubeId(v); if (ok) onChange(v.trim()); }}
            hint="Plays the video's sound only — the player stays hidden. It starts when the guest taps the envelope and loops." />
          {link && !id && <p className="db-hint db-music-bad">⚠ That isn&rsquo;t a YouTube video link.</p>}
          {id && (
            <div className="db-music-yt">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={youtubeThumb(id)} alt="" />
              <div>
                <b>{live ? "✓ Playing on the site" : "✓ YouTube video found"}</b>
                <p className="db-hint">If the owner doesn&rsquo;t allow playing it on other websites, it stays silent — try another upload of the song, or use an MP3. On some iPhones the song starts on the guest&rsquo;s next tap.</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
