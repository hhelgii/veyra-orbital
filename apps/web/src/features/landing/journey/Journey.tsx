import { lazy, Suspense, useRef } from 'react';
import { Container } from '@/components/Container';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SectionHeading } from '@/components/SectionHeading';
import { useDeferredMount } from '@/hooks/use-deferred-mount';
import { JOURNEY_CHAPTERS } from './journey-content';

// Motion (~45 kB gzip) lives only in this chunk. It is requested only when the
// section nears the viewport or the page is idle after load (useDeferredMount),
// so it never competes with the hero's critical requests.
const JourneySequence = lazy(() => import('./JourneySequence'));

/** Plain-text chapters, used if the animated sequence fails to load or render. */
function JourneyTextOnly() {
  return (
    <Container className="mt-16">
      {JOURNEY_CHAPTERS.map((chapter) => (
        <article key={chapter.id} aria-labelledby={`journey-${chapter.id}`} className="border-t border-line py-12">
          <p className="font-mono text-eyebrow tracking-eyebrow uppercase">
            <span className="text-solar tabular-nums">{chapter.index}</span>
            <span className="ml-3 text-titanium">{chapter.label}</span>
          </p>
          <h3 id={`journey-${chapter.id}`} className="mt-5 font-display text-display-md text-balance text-ivory">
            {chapter.title}
          </h3>
          <p className="mt-5 max-w-[40ch] text-body-lg text-pretty text-titanium">{chapter.body}</p>
        </article>
      ))}
    </Container>
  );
}

/**
 * Launch → Orbit → Station → Return. The section shell and heading render
 * immediately (so #journey and the page outline exist at once); the
 * animated sequence streams in as a separate, deferred chunk.
 */
export function Journey() {
  // Observe where the sequence will appear (below the heading), not the whole
  // section, whose top sits right under the hero on first load.
  const slotRef = useRef<HTMLDivElement>(null);
  const mountSequence = useDeferredMount(slotRef, { rootMargin: '25% 0px' });
  const placeholder = <div ref={slotRef} className="min-h-svh" aria-hidden="true" />;

  return (
    <section id="journey" aria-labelledby="journey-title" className="border-t border-line pt-section pb-section">
      <Container>
        <SectionHeading
          id="journey-title"
          eyebrow="The mission"
          title="A week, in four movements."
          lede="Launch, orbit, seven days aboard, and the long bright fall home."
        />
      </Container>
      {mountSequence ? (
        <ErrorBoundary fallback={<JourneyTextOnly />}>
          <Suspense fallback={placeholder}>
            <JourneySequence />
          </Suspense>
        </ErrorBoundary>
      ) : (
        placeholder
      )}
    </section>
  );
}
