import { lazy, Suspense } from 'react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LandingPage } from '@/features/landing/LandingPage';
import { RESERVE_PATH } from '@/features/reservation/reserve-link';

// Code-split: the landing page never downloads the form or Zod.
const ReservationPage = lazy(() => import('@/features/reservation/ReservationPage'));

function ReservationLoading() {
  return (
    <main className="grid min-h-dvh place-items-center" aria-busy="true">
      <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">Loading reservations…</p>
    </main>
  );
}

/** Shown if the reservation chunk fails to load (e.g. offline) or crashes. */
function ReservationUnavailable() {
  return (
    <main className="flex min-h-dvh items-center">
      <Container>
        <h1 className="font-display text-display-md text-ivory">Reservations couldn’t load.</h1>
        <p className="mt-5 max-w-lede text-body-lg text-titanium">
          Check your connection and reload the page. Nothing has been submitted.
        </p>
        <div className="mt-10 flex flex-wrap gap-6">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Button href="/" variant="ghost">
            Back to VEYRA ORBITAL
          </Button>
        </div>
      </Container>
    </main>
  );
}

export function App() {
  // Two routes only, so a path switch beats a router dependency. The host
  // must rewrite /reserve to index.html (SPA fallback) in production.
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path !== RESERVE_PATH) return <LandingPage />;

  return (
    <ErrorBoundary fallback={<ReservationUnavailable />}>
      <Suspense fallback={<ReservationLoading />}>
        <ReservationPage />
      </Suspense>
    </ErrorBoundary>
  );
}
