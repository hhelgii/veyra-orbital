import { animate, m, useInView, useMotionValue } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Container } from '@/components/Container';
import { DURATION_CINEMATIC_S, DURATION_REVEAL_S, EASE_CINEMATIC, EASE_OUT_QUINT } from '@/lib/motion-tokens';
import { JOURNEY_CHAPTERS, type JourneyChapter } from './journey-content';
import { JourneyTelemetry } from './JourneyTelemetry';
import { MissionDiagram } from './MissionDiagram';

function Reveal({ motionEnabled, children }: { motionEnabled: boolean; children: ReactNode }) {
  if (!motionEnabled) return <div>{children}</div>;
  return (
    <m.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: DURATION_REVEAL_S, ease: EASE_OUT_QUINT }}
    >
      {children}
    </m.div>
  );
}

function StackedChapter({ chapter, motionEnabled }: { chapter: JourneyChapter; motionEnabled: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  // Static: frozen at the chapter's keyframe. Animated: plays its range once.
  const progress = useMotionValue(motionEnabled ? chapter.range[0] : chapter.keyframe);

  useEffect(() => {
    if (!motionEnabled) {
      progress.set(chapter.keyframe);
      return;
    }
    if (!inView) return;
    const controls = animate(progress, chapter.keyframe, {
      duration: DURATION_CINEMATIC_S * 1.2,
      ease: EASE_CINEMATIC,
    });
    return () => controls.stop();
  }, [motionEnabled, inView, progress, chapter.keyframe]);

  return (
    <article
      ref={ref}
      aria-labelledby={`journey-${chapter.id}`}
      className="border-t border-line py-14 md:grid md:grid-cols-12 md:items-center md:gap-10 md:py-20"
    >
      <div className="md:col-span-5">
        <MissionDiagram progress={progress} className="mx-auto aspect-[8/5] w-full max-w-sm" />
      </div>
      <div className="mt-10 md:col-span-7 md:mt-0">
        <Reveal motionEnabled={motionEnabled}>
          <p className="font-mono text-eyebrow tracking-eyebrow uppercase">
            <span className="text-solar tabular-nums">{chapter.index}</span>
            <span className="ml-3 text-titanium">{chapter.label}</span>
          </p>
          <h3 id={`journey-${chapter.id}`} className="mt-5 font-display text-display-md text-balance text-ivory">
            {chapter.title}
          </h3>
          <p className="mt-5 max-w-[40ch] text-body-lg text-pretty text-titanium">{chapter.body}</p>
          <JourneyTelemetry progress={progress} className="mt-10" />
        </Reveal>
      </div>
    </article>
  );
}

/**
 * Below 1024px, and at any width under reduced motion: the four chapters in
 * normal document flow. With motion allowed, each reveals once and plays its
 * stretch of the diagram; under reduced motion everything is static.
 */
export function JourneyStacked({ motionEnabled }: { motionEnabled: boolean }) {
  return (
    <Container className="mt-16">
      {JOURNEY_CHAPTERS.map((chapter) => (
        <StackedChapter key={chapter.id} chapter={chapter} motionEnabled={motionEnabled} />
      ))}
    </Container>
  );
}
