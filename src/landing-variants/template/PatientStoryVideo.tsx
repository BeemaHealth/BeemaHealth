import { useLayoutEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { PATIENT_STORY_POSTER } from "./story";

type FrameSize = { width: number; height: number };

function readFrameSize(frame: HTMLDivElement | null): FrameSize {
  if (!frame) return { width: 0, height: 0 };
  const rect = frame.getBoundingClientRect();
  const width = Math.max(0, Math.round(frame.clientWidth || rect.width));
  const measuredHeight = Math.round(frame.clientHeight || rect.height);
  const height =
    measuredHeight > 0 ? measuredHeight : Math.round((width * 9) / 16);
  return { width, height: Math.max(0, height) };
}

/**
 * Click-to-load YouTube embed: no YouTube JS or cookies load until the
 * visitor taps play, which keeps the page fast on mobile.
 *
 * iOS Safari initializes the YouTube player at the default 300x150 box when
 * the iframe only has percentage sizes. Keep a 16:9 spacer in the frame,
 * measure that box, and give the iframe matching pixel width and height so
 * the picture fills the rounded frame. Keep this player out of transformed
 * or content-visibility ancestors for the same reason.
 */
export function PatientStoryVideo({
  videoId,
  poster = PATIENT_STORY_POSTER,
}: {
  videoId: string;
  poster?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [frameSize, setFrameSize] = useState<FrameSize>({
    width: 0,
    height: 0,
  });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const updateSize = () => {
      const next = readFrameSize(frame);
      if (next.width > 0 && next.height > 0) setFrameSize(next);
    };
    updateSize();

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateSize);
    observer?.observe(frame);
    window.addEventListener("resize", updateSize);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const ready = frameSize.width > 0 && frameSize.height > 0;
  const showPlayer = playing && ready;

  return (
    <div
      ref={frameRef}
      className="relative w-full overflow-hidden rounded-3xl bg-foreground shadow-lift ring-1 ring-border/60"
    >
      <div aria-hidden className="w-full" style={{ paddingBottom: "56.25%" }} />
      {showPlayer ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`}
          title="Beema Health patient and founder story"
          width={frameSize.width}
          height={frameSize.height}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute left-0 top-0 border-0"
          style={{
            width: frameSize.width,
            height: frameSize.height,
          }}
          onLoad={() => {
            const next = readFrameSize(frameRef.current);
            if (next.width > 0 && next.height > 0) setFrameSize(next);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            const next = readFrameSize(frameRef.current);
            if (next.width > 0 && next.height > 0) setFrameSize(next);
            setPlaying(true);
          }}
          aria-label="Play the Beema Health patient and founder story"
          className="group absolute inset-0 size-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src={poster}
            alt="Still frame from the Beema Health patient and founder story video"
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-foreground/20 transition-colors group-hover:bg-foreground/30">
            <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift transition-transform group-hover:scale-105 md:size-20">
              <Play className="size-7 fill-current md:size-8" aria-hidden />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
