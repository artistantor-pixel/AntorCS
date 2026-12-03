"use client";

import { useEffect, useRef, useState } from "react";
import type { DriveVideoItem } from "@/lib/driveData";

interface DriveAutoplayVideoProps {
  video: DriveVideoItem;
  /** Shows native video player controls when true (project detail view). */
  interactive?: boolean;
  /** Optional max height class for preview containers (e.g. "max-h-[400px]"). */
  maxHeightClass?: string;
  /** Rounded corners / border styling on media element. */
  className?: string;
  /** Called once natural aspect ratio is detected from video or thumbnail. */
  onRatioDetected?: (ratio: number) => void;
}

export default function DriveAutoplayVideo({
  video,
  interactive = false,
  maxHeightClass = "",
  className = "",
  onRatioDetected,
}: DriveAutoplayVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [useIframeFallback, setUseIframeFallback] = useState(false);

  const directStreamUrl = `https://drive.google.com/uc?export=download&id=${video.id}`;
  const iframeAutoplayUrl = video.embedUrl.includes("?")
    ? `${video.embedUrl}&autoplay=1`
    : `${video.embedUrl}?autoplay=1`;

  const reportRatio = (width: number, height: number) => {
    if (width > 0 && height > 0) {
      const nextRatio = width / height;
      setRatio((prev) => prev ?? nextRatio);
      onRatioDetected?.(nextRatio);
    }
  };

  // Observe visibility to lazily load and reliably autoplay/pause when scrolled into view on mobile
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setShouldLoad(true);
          const v = videoRef.current;
          if (v) {
            v.muted = true;
            v.play().catch(() => {
              // Autoplay blocked by browser policy; user can still tap play natively
            });
          }
        } else {
          const v = videoRef.current;
          if (v && !v.paused) {
            v.pause();
          }
        }
      },
      { rootMargin: "200px 0px", threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#141311] ${maxHeightClass} ${className}`}
      style={{ aspectRatio: ratio ? String(ratio) : "16 / 9" }}
    >
      {/* Preload thumbnail invisibly to lock true video aspect ratio immediately with zero overlay */}
      {!ratio && video.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={video.thumbnailUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onLoad={(e) => reportRatio(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-0"
        />
      )}

      {!useIframeFallback ? (
        <video
          ref={videoRef}
          src={shouldLoad ? directStreamUrl : undefined}
          poster={video.thumbnailUrl}
          autoPlay
          loop
          muted
          playsInline
          controls={interactive}
          controlsList="nodownload"
          preload={shouldLoad ? "metadata" : "none"}
          onLoadedMetadata={(e) => {
            const { videoWidth, videoHeight } = e.currentTarget;
            reportRatio(videoWidth, videoHeight);
            e.currentTarget.muted = true;
            e.currentTarget.play().catch(() => {});
          }}
          onCanPlay={(e) => {
            if (e.currentTarget.paused) {
              e.currentTarget.muted = true;
              e.currentTarget.play().catch(() => {});
            }
          }}
          onError={() => {
            if (shouldLoad) setUseIframeFallback(true);
          }}
          className="w-full h-full object-contain block"
        />
      ) : (
        <iframe
          src={iframeAutoplayUrl}
          title={video.title}
          className={`absolute inset-0 w-full h-full border-0 ${
            interactive ? "" : "pointer-events-none"
          }`}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      )}
    </div>
  );
}
