import { lazy, Suspense, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

// Split out of the entry chunk: the hero copy paints first, the orb follows.
const Orb = lazy(() => import("./Orb"));

/** Deep violet, solar orange, indigo twilight. */
const ECLIPSE_COLORS = ["#37066f", "#f09a1d", "#4044cc"];

/**
 * Orb framing per layout. The disc is many times the viewport and centred
 * beyond the bottom-right corner, so only its glowing limb sweeps across the
 * lower right: an eclipse seen close up, never a small centred circle.
 * (Ring radius ≈ 0.4 × min(width, height) × size; offsets are CSS px.)
 */
const FRAMING = {
  mobile: {
    size: 3.6,
    originX: 1.08,
    originY: 1.34,
    offsetX: -20,
    offsetY: 50,
    maxDpr: 1.5,
  },
  desktop: {
    size: 2.6,
    originX: 1.02,
    originY: 1.3,
    offsetX: -190,
    offsetY: 20,
    maxDpr: 1.25,
  },
} as const;

/**
 * The hero's backdrop: an oversized React Bits Orb behind a left-side scrim
 * that keeps the copy on near-void. Purely decorative and click-through: the
 * orb listens for the pointer on window, so hover and follow still respond.
 * Reduced motion → a single still frame. No WebGL2 → the CSS horizon.
 */
export function HeroOrbBackdrop() {
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery("(min-width: 640px)");
  const [unavailable, setUnavailable] = useState(false);
  const framing = wide ? FRAMING.desktop : FRAMING.mobile;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {unavailable ? (
        <div className="absolute top-[64%] left-[92%] aspect-square w-[240%] -translate-x-1/2 sm:top-[42%] sm:left-[96%] sm:w-[150%]">
          <div className="size-full horizon-planet" />
        </div>
      ) : (
        <Suspense fallback={null}>
          <Orb
            colors={ECLIPSE_COLORS}
            backgroundColor="#06070A"
            hoverIntensity={1}
            trail={1.25}
            rotateOnHover
            followCursor
            glow={1.2}
            bleed={1}
            highlight={0.4}
            wobble={0.8}
            tiltX={-9}
            tiltY={0}
            speed={0.5}
            clickPulse
            intro
            paused={reducedMotion}
            size={framing.size}
            originX={framing.originX}
            originY={framing.originY}
            offsetX={framing.offsetX}
            offsetY={framing.offsetY}
            maxDpr={framing.maxDpr}
            onUnavailable={() => setUnavailable(true)}
          />
        </Suspense>
      )}

      {/* Scrim: keeps everything behind the headline and CTAs near void. */}
      <div className="absolute inset-0 bg-linear-to-b from-void from-45% to-transparent to-75% sm:bg-linear-to-r sm:from-void sm:from-25% sm:via-void/70 sm:via-45% sm:to-transparent sm:to-70%" />
    </div>
  );
}
