import { lazy, Suspense } from 'react';
import { Container } from '@/components/Container';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SectionHeading } from '@/components/SectionHeading';
import { JOURNEY_CHAPTERS } from './journey-content';

// Motion (~45 kB gzip) lives only in this chunk, off the hero's critical path.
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
 * animated sequence streams in as a separate chunk.
 */
export function Journey() {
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
      <ErrorBoundary fallback={<JourneyTextOnly />}>
        <Suspense fallback={<div className="min-h-svh" aria-hidden="true" />}>
          <JourneySequence />
        </Suspense>
      </ErrorBoundary>
    </section>
  );
}
