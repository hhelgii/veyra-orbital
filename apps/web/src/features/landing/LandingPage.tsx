import { Navigation } from '@/components/Navigation';
import { reserveHref } from '@/features/reservation/reserve-link';
import { Faq } from './Faq';
import { Hero } from './Hero';
import { Journey } from './journey/Journey';
import { MissionTiers } from './MissionTiers';
import { LANDING_NAV_LINKS } from './nav-links';
import { SiteFooter } from './SiteFooter';
import { Station } from './station/Station';

export function LandingPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navigation links={LANDING_NAV_LINKS} cta={{ href: reserveHref(), label: 'Reserve' }} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Journey />
        <Station />
        <MissionTiers />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
