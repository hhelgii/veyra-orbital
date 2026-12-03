import type { Ref } from 'react';
import type { ReservationFlow } from '../use-reservation-flow';

/** What the page hands each input step. */
export interface StepProps {
  flow: ReservationFlow;
  /** Attach to the step heading: focused when the step changes. */
  headingRef: Ref<HTMLHeadingElement>;
  /** Validate and continue (focuses the first invalid field on failure). */
  onNext: () => void;
  onBack: () => void;
}
