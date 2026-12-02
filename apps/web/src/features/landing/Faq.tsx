import { Accordion } from '@/components/Accordion';
import { Container } from '@/components/Container';
import { SectionHeading } from '@/components/SectionHeading';
import { FAQ_ENTRIES } from './faq-content';

const ACCORDION_ITEMS = FAQ_ENTRIES.map((entry) => ({
  id: entry.id,
  title: entry.question,
  content: <p>{entry.answer}</p>,
}));

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-section">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading
            id="faq-title"
            eyebrow="Questions"
            title="Before you fly."
            size="md"
            lede="The practical side of a week in orbit. Anything else, our reservations team answers personally."
            className="lg:sticky lg:top-32"
          />
        </div>
        <Accordion items={ACCORDION_ITEMS} className="lg:col-span-7 lg:col-start-6" />
      </Container>
    </section>
  );
}
