import { animate, m, useInView, useMotionValue, useScroll } from 'motion/react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Container } from '@/components/Container';
import { useDeferredMount } from '@/hooks/use-deferred-mount';
import { DURATION_CINEMATIC_S, DURATION_REVEAL_S, EASE_CINEMATIC, EASE_OUT_QUINT } from '@/lib/motion-tokens';
import { JOURNEY_CHAPTERS, type JourneyChapter } from './journey-content';
import { JourneyTelemetry } from './JourneyTelemetry';
import { MissionDiagram } from './MissionDiagram';

const JourneyScene = lazy(() => import('./scene/JourneyScene'));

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

function StackedChapter({
  chapter,
  motionEnabled,
  showDiagram,
}: {
  chapter: JourneyChapter;
  motionEnabled: boolean;
  /** false while the shared 3D scene above the chapters stands in for it. */
  showDiagram: boolean;
}) {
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
      {showDiagram && (
        <div className="md:col-span-5">
          <MissionDiagram progress={progress} className="mx-auto aspect-[3/2] w-full max-w-lg" />
        </div>
      )}
      <div className={showDiagram ? 'mt-10 md:col-span-7 md:mt-0' : 'md:col-span-8'}>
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
 * normal document flow. With motion allowed, one compact 3D scene stays pinned
 * under the header and follows scroll through the chapters (each chapter's SVG
 * returns if WebGL is unavailable). Under reduced motion every chapter shows
 * its static SVG diagram.
 */
export function JourneyStacked({ motionEnabled }: { motionEnabled: boolean }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState(true);
  const showScene = motionEnabled && webgl;
  // Three.js (~135 kB gzip) loads only as the chapters near the viewport, never on idle.
  const sceneNear = useDeferredMount(listRef, { rootMargin: '0px 0px 10% 0px', whenIdle: false });
  // 0 as the first chapter reaches mid-screen, 1 as the last one does.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 0.6', 'end 0.8'] });

  return (
    <Container className="mt-16">
      <div ref={listRef} className="relative">
        {showScene && (
          <div aria-hidden="true" className="pointer-events-none sticky top-16 z-10 h-[36svh] bg-void">
            {sceneNear && (
              <Suspense fallback={null}>
                <JourneyScene progress={scrollYProgress} framing="compact" onUnavailable={() => setWebgl(false)} />
              </Suspense>
            )}
            {/* Chapters fade out as they slide under the scene. */}
            <div className="absolute inset-x-0 top-full h-10 bg-linear-to-b from-void to-transparent" />
          </div>
        )}
        {JOURNEY_CHAPTERS.map((chapter) => (
          <StackedChapter key={chapter.id} chapter={chapter} motionEnabled={motionEnabled} showDiagram={!showScene} />
        ))}
      </div>
    </Container>
  );
}
