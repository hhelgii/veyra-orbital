import type { MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { cx } from '@/lib/cx';
import { createJourneyScene } from './create-journey-scene';
import { readScenePalette } from './palette';

export interface JourneySceneProps {
  /** Mission progress, 0–1 (scroll-driven). */
  progress: MotionValue<number>;
  /** 'wide': scene centred right of the copy (desktop). 'compact': centred band (mobile). */
  framing: 'wide' | 'compact';
  /** Called if WebGL is unavailable or the GPU context is lost. */
  onUnavailable: () => void;
  className?: string;
}

const FRAMING = {
  wide: { centerX: 0.66, maxDpr: 1.25 },
  compact: { centerX: 0.5, maxDpr: 1.5 },
} as const;

/**
 * Three.js view of the mission: Earth, tilted orbital rings and the flown
 * trajectory, choreographed by `progress`. Renders only while on screen and
 * the tab is visible, and only until the damped motion settles. Decorative:
 * the chapter text and telemetry carry the content.
 */
export default function JourneyScene({ progress, framing, onUnavailable, className }: JourneySceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const palette = readScenePalette();
    const scene = palette
      ? createJourneyScene(canvas, palette, {
          ...FRAMING[framing],
          animate: true,
          onContextLost: () => onUnavailableRef.current(),
        })
      : null;
    if (!scene) {
      onUnavailableRef.current();
      return undefined;
    }

    scene.resize();
    scene.setProgress(progress.get());
    const unsubscribe = progress.on('change', (value) => scene.setProgress(value));

    let onScreen = true;
    const sync = () => scene.setActive(onScreen && !document.hidden);
    const intersection = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      sync();
    });
    intersection.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    const resizeObserver = new ResizeObserver(() => scene.resize());
    resizeObserver.observe(canvas);

    return () => {
      unsubscribe();
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      scene.dispose();
    };
  }, [progress, framing]);

  return <canvas ref={canvasRef} aria-hidden="true" className={cx('block size-full', className)} />;
}
