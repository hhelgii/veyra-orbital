import { Container } from '@/components/Container';
import { SectionHeading } from '@/components/SectionHeading';
import { DayAboard } from './DayAboard';
import { StationExplorer } from './StationExplorer';

export function Station() {
  return (
    <section id="station" aria-labelledby="station-title" className="border-t border-line py-section">
      <Container>
        <SectionHeading
          id="station-title"
          eyebrow="The station"
          title="A residence in low Earth orbit."
          lede="Seven modules, one quiet house above the weather. Explore the station, or choose a tier to see where you would stay."
        />
        <StationExplorer className="mt-16 lg:mt-20" />
        <DayAboard className="mt-section" />
      </Container>
    </section>
  );
}
