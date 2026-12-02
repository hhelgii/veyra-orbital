import { LandingPage } from '@/features/landing/LandingPage';
import { ReservationPlaceholder } from '@/features/reservation/ReservationPlaceholder';
import { RESERVE_PATH } from '@/features/reservation/reserve-link';

export function App() {
  // Minimal path switch; Phase 6 replaces it (and the placeholder) with the real flow.
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === RESERVE_PATH ? <ReservationPlaceholder /> : <LandingPage />;
}
