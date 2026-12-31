import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { PATIENT_STORY_POSTER } from "./story";

type FrameSize = { width: number; height: number };

function readFrameSize(frame: HTMLDivElement | null): FrameSize {
  if (!frame) return { width: 0, height: 0 };
  const rect = frame.getBoundingClientRect();
  return {
    width: Math.max(0, Math.round(rect.width)),
    height: Math.max(0, Math.round(rect.height)),
  };
}

/**
 * Click-to-load YouTube embed: no YouTube JS or cookies load until the
 * visitor taps play, which keeps the page fast on mobile.
 *
 * iOS Safari can initialize the YouTube player at the default 300x150 box
 * when the iframe only has percentage sizes. Measure the rounded frame and
 * give the iframe matching pixel width and height so the picture fills it.
 * Keep this player out of transformed or content-visibility ancestors for
 * the same reason.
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

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const updateSize = () => setFrameSize(readFrameSize(frame));
    updateSize();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const iframeWidth = frameSize.width > 0 ? String(frameSize.width) : "100%";
  const iframeHeight = frameSize.height > 0 ? String(frameSize.height) : "100%";

  return (
    <div
      ref={frameRef}
      className="relative aspect-video w-full overflow-hidden rounded-3xl bg-foreground shadow-lift ring-1 ring-border/60"
    >
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`}
          title="Beema Health patient and founder story"
          width={iframeWidth}
          height={iframeHeight}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
          style={{
            width: iframeWidth === "100%" ? "100%" : `${iframeWidth}px`,
            height: iframeHeight === "100%" ? "100%" : `${iframeHeight}px`,
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setFrameSize(readFrameSize(frameRef.current));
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
