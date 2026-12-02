/*
 * ============================================================================
 *  TEMPORARY — stands in for the reservation flow until Phase 6.
 *  Proves the CTA → /reserve?tier=… plumbing. Delete when the flow lands.
 * ============================================================================
 */
import { CABIN_TIER_CATALOG } from '@veyra/shared';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { SectionHeading } from '@/components/SectionHeading';
import { parseTierParam } from './reserve-link';

export function ReservationPlaceholder() {
  const tier = parseTierParam(window.location.search);

  return (
    <main className="flex min-h-dvh items-center">
      <Container>
        <SectionHeading
          as="h1"
          eyebrow="Reservations"
          title="The reservation flow is being built."
          lede={
            tier
              ? `Preselected tier: ${CABIN_TIER_CATALOG[tier].name}.`
              : 'No tier preselected.'
          }
        />
        <Button href="/#missions" variant="secondary" className="mt-10">
          Back to mission tiers
        </Button>
      </Container>
    </main>
  );
}
