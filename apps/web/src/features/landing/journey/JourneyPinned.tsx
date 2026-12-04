import { m, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, useState } from 'react';
import { Container } from '@/components/Container';
import { cx } from '@/lib/cx';
import { JOURNEY_CHAPTERS, type JourneyChapter } from './journey-content';
import { JourneyTelemetry } from './JourneyTelemetry';
import { MissionDiagram } from './MissionDiagram';

/** Cross-fade half-width around each chapter boundary, in progress units. */
const FADE = 0.035;

function ChapterText({
  chapter,
  progress,
  isFirst,
  isLast,
}: {
  chapter: JourneyChapter;
  progress: MotionValue<number>;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [start, end] = chapter.range;
  // Offsets must stay within [0, 1] and increase: Motion runs scroll-linked
  // transforms on the Web Animations API, which rejects anything else.
  const { input, opacityOut, yOut } = isFirst
    ? { input: [0, end - FADE, end + FADE], opacityOut: [1, 1, 0], yOut: [0, 0, -24] }
    : isLast
      ? { input: [start - FADE, start + FADE, 1], opacityOut: [0, 1, 1], yOut: [24, 0, 0] }
      : {
          input: [start - FADE, start + FADE, end - FADE, end + FADE],
          opacityOut: [0, 1, 1, 0],
          yOut: [24, 0, 0, -24],
        };
  const opacity = useTransform(progress, input, opacityOut);
  const y = useTransform(progress, input, yOut);

  return (
    <m.article
      aria-labelledby={`journey-${chapter.id}`}
      style={{ opacity, y }}
      className="col-start-1 row-start-1 self-center"
    >
      <p className="font-mono text-eyebrow tracking-eyebrow uppercase">
        <span className="text-solar tabular-nums">{chapter.index}</span>
        <span className="ml-3 text-titanium">{chapter.label}</span>
      </p>
      <h3 id={`journey-${chapter.id}`} className="mt-6 font-display text-display-md text-balance text-ivory">
        {chapter.title}
      </h3>
      <p className="mt-6 max-w-[40ch] text-body-lg text-pretty text-titanium">{chapter.body}</p>
    </m.article>
  );
}

/**
 * Desktop sequence: a 400svh track with a sticky, full-height stage. Scroll
 * progress through the track (0 → 1) drives chapter text, the diagram and the
 * telemetry. Only the active-chapter index is React state (changes 4×).
 */
export function JourneyPinned() {
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setActive(Math.min(JOURNEY_CHAPTERS.length - 1, Math.floor(value * JOURNEY_CHAPTERS.length)));
  });

  function goToChapter(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = track.offsetHeight - window.innerHeight;
    // Land in the middle of the chapter, where its text is fully visible.
    const target = (index + 0.5) / JOURNEY_CHAPTERS.length;
    window.scrollTo({ top: trackTop + scrollable * target, behavior: 'smooth' });
  }

  return (
    <div ref={trackRef} className="relative h-[400svh]">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden pt-20">
        {/* The diagram is sized to the viewport, not the grid: the globe spans
            ~41% of the page width (capped by height), centred at 68vw so it
            sits near the right edge while its orbit reaches just under the copy.
            Below 1280px the copy column is narrower, so the globe shrinks and
            moves further right. */}
        <MissionDiagram
          progress={scrollYProgress}
          className="pointer-events-none absolute top-[calc(50%+2.5rem)] left-[70vw] aspect-[3/2] w-[min(60vw,126.9svh)] xl:left-[68vw] xl:w-[min(70.3vw,126.9svh)] -translate-x-1/2 -translate-y-[46.9%]"
        />

        <Container className="relative z-10 grid grid-cols-12 items-center gap-12">
          <div className="col-span-5 flex flex-col gap-14">
            <nav aria-label="Mission chapters">
              <ol className="flex gap-6">
                {JOURNEY_CHAPTERS.map((chapter, index) => (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      onClick={() => goToChapter(index)}
                      aria-current={index === active ? 'step' : undefined}
                      className={cx(
                        'flex min-h-11 flex-col items-start gap-2 font-mono text-micro tracking-eyebrow uppercase transition-colors duration-(--duration-ui) ease-standard',
                        index === active ? 'text-ivory' : 'text-titanium hover:text-ivory',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cx(
                          'h-px w-12 origin-left transition-[transform,background-color] duration-(--duration-ui) ease-out-quint',
                          index === active ? 'scale-x-100 bg-solar' : 'scale-x-50 bg-line-strong',
                        )}
                      />
                      {chapter.label}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="grid">
              {JOURNEY_CHAPTERS.map((chapter, index) => (
                <ChapterText
                  key={chapter.id}
                  chapter={chapter}
                  progress={scrollYProgress}
                  isFirst={index === 0}
                  isLast={index === JOURNEY_CHAPTERS.length - 1}
                />
              ))}
            </div>

            <JourneyTelemetry progress={scrollYProgress} className="w-full max-w-lg lg:grid-cols-2 xl:grid-cols-4" />
          </div>
        </Container>
      </div>
    </div>
  );
}
