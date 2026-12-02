import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { DESKTOP_MEDIA_QUERY } from '@/lib/motion-tokens';
import { JourneyPinned } from './JourneyPinned';
import { JourneyStacked } from './JourneyStacked';

/**
 * The animated part of the Journey section, loaded as its own chunk (see
 * Journey.tsx) so Motion never blocks the hero.
 *
 * Desktop with motion: pinned scroll-scrubbed sequence. Otherwise: stacked
 * chapters (revealing once with motion, fully static under reduced motion).
 */
export default function JourneySequence() {
  const reducedMotion = useReducedMotion();
  const desktop = useMediaQuery(DESKTOP_MEDIA_QUERY);

  return (
    // LazyMotion + `m` components ship only Motion's DOM animation features
    // (`strict` rejects full `motion.*` components). MotionConfig makes Motion
    // honour prefers-reduced-motion as a safety net.
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {desktop && !reducedMotion ? (
          <JourneyPinned />
        ) : (
          <JourneyStacked motionEnabled={!reducedMotion} />
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
