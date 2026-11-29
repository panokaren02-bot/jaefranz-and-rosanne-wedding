"use client";
// Background music from a YouTube link (chosen in the dashboard's Music tab). A hidden YouTube player plays the sound
// only. It is driven through the same small interface as an <audio> element (play / pause / volume / paused), so the
// opening screen, the playlist "hold" and the Save the Date video pause work exactly as they do for an MP3.
import { useEffect, useRef } from "react";

/** What Opening.tsx needs from a music source; an HTMLAudioElement already fits it. */
export type MusicEl = { play(): Promise<void>; pause(): void; volume: number; readonly paused: boolean };

type YTPlayer = {
  playVideo(): void; pauseVideo(): void; seekTo(s: number, allow: boolean): void;
  setVolume(v: number): void; getPlayerState(): number; destroy(): void;
};
type YTNamespace = { Player: new (el: HTMLElement, opts: object) => YTPlayer; PlayerState: { PLAYING: number; ENDED: number; PAUSED: number } };
type YTWindow = Window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

// the IFrame API script is loaded once per page
let apiReady: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  const w = window as YTWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  apiReady ??= new Promise((resolve) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(w.YT!); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  });
  return apiReady;
}

export default function YouTubeMusic({ id, playerRef, onPlay, onPause }: {
  id: string; playerRef: React.RefObject<MusicEl | null>; onPlay?: () => void; onPause?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef({ onPlay, onPause });
  cb.current = { onPlay, onPause };

  useEffect(() => {
    let player: YTPlayer | null = null, ready = false, wantPlay = false, vol = 0.7, dead = false;
    let playing = false;
    const waiters: ((ok: boolean) => void)[] = [];
    const settle = (ok: boolean) => waiters.splice(0).forEach((f) => f(ok));

    const el: MusicEl = {
      // must be called from the guest's tap: playVideo() runs right away when the player is ready
      play() {
        wantPlay = true;
        if (ready && player) { player.setVolume(Math.round(vol * 100)); player.playVideo(); }
        return new Promise<void>((resolve, reject) => {
          if (playing) return resolve();
          const t = setTimeout(() => reject(new Error("YouTube did not start")), ready ? 2500 : 8000);
          waiters.push((ok) => { clearTimeout(t); if (ok) resolve(); else reject(new Error("YouTube did not start")); });
        });
      },
      pause() { wantPlay = false; player?.pauseVideo(); },
      get volume() { return vol; },
      set volume(v: number) { vol = Math.max(0, Math.min(1, v)); player?.setVolume(Math.round(vol * 100)); },
      get paused() { return !playing; },
    };
    playerRef.current = el;

    loadApi().then((YT) => {
      if (dead || !host.current) return;
      const mount = document.createElement("div");
      host.current.appendChild(mount);
      player = new YT.Player(mount, {
        host: "https://www.youtube-nocookie.com",
        width: 1, height: 1, videoId: id,
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3 },
        events: {
          onReady: () => {
            ready = true;
            player!.setVolume(Math.round(vol * 100));
            if (wantPlay) player!.playVideo(); // the guest tapped before the player finished loading
          },
          onStateChange: (e: { data: number }) => {
            if (e.data === YT.PlayerState.PLAYING) { playing = true; settle(true); cb.current.onPlay?.(); }
            else if (e.data === YT.PlayerState.ENDED) { player!.seekTo(0, true); player!.playVideo(); } // loop
            else if (e.data === YT.PlayerState.PAUSED) { playing = false; cb.current.onPause?.(); }
          },
          onError: () => { playing = false; settle(false); }, // e.g. the owner doesn't allow playing it on other sites
        },
      });
    });

    return () => { dead = true; settle(false); player?.destroy(); if (playerRef.current === el) playerRef.current = null; };
  }, [id, playerRef]);

  // kept on the page but out of sight (a 1×1 player, not display:none, so browsers still let it play)
  return <div ref={host} aria-hidden style={{ position: "fixed", left: -9999, top: 0, width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }} />;
}
