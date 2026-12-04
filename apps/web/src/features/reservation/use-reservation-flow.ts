import { DUPLICATE_RESERVATION_CODE, findDialRegion, type CabinTier, type ReservationRecord } from '@veyra/shared';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { ApiClientError, apiClient } from '@/lib/api-client';
import {
  clampGuests,
  createInitialDraft,
  firstStepWithErrors,
  isDraftField,
  validateDraft,
  validateStep,
  type DraftField,
  type FieldErrors,
  type GuestField,
  type ReservationDraft,
  type StepIndex,
} from './reservation-model';

/** Give up on a hung request after this long and offer a retry. */
const SUBMIT_TIMEOUT_MS = 20_000;

export type Submission =
  | { status: 'idle' }
  | { status: 'submitting' }
  /** `fields`: the fields the server flagged (empty for transport/server failures). */
  | { status: 'error'; message: string; fields: DraftField[] }
  | { status: 'success'; record: ReservationRecord };

interface FlowState {
  step: StepIndex;
  draft: ReservationDraft;
  /** Per input step: has the visitor tried to continue? Errors show only after. */
  attempted: [boolean, boolean, boolean];
  /** Field errors returned by the API, cleared as each field is edited. */
  serverErrors: FieldErrors;
  submission: Submission;
}

type FlowAction =
  | { type: 'setField'; field: GuestField; value: string }
  | { type: 'setDate'; value: NonNullable<ReservationDraft['missionDate']> }
  | { type: 'setTier'; value: CabinTier }
  | { type: 'setGuests'; value: number }
  | { type: 'goTo'; step: StepIndex }
  | { type: 'attempt'; steps: StepIndex[] }
  | { type: 'submitStart' }
  | { type: 'submitSuccess'; record: ReservationRecord }
  | { type: 'submitFailure'; message: string; fieldErrors: FieldErrors };

function withoutServerError(errors: FieldErrors, field: DraftField): FieldErrors {
  if (!errors[field]) return errors;
  const next = { ...errors };
  delete next[field];
  return next;
}

function reducer(state: FlowState, action: FlowAction): FlowState {
  // Once the reservation exists, the draft is frozen.
  if (state.submission.status === 'success') return state;

  switch (action.type) {
    case 'setField': {
      const draft = { ...state.draft, [action.field]: action.value };
      let serverErrors = withoutServerError(state.serverErrors, action.field);
      if (action.field === 'phoneRegion') {
        // A new dial code makes a new number; and it is a fair guess at the
        // country of residence when that is still empty.
        serverErrors = withoutServerError(serverErrors, 'phone');
        const entry = findDialRegion(action.value);
        if (entry && draft.country.trim() === '') draft.country = entry.country;
      }
      return { ...state, draft, serverErrors };
    }
    case 'setDate':
      return {
        ...state,
        draft: { ...state.draft, missionDate: action.value },
        serverErrors: withoutServerError(state.serverErrors, 'missionDate'),
      };
    case 'setTier':
      return {
        ...state,
        // A smaller cabin may not fit the current party: clamp, never reject.
        draft: {
          ...state.draft,
          cabinTier: action.value,
          guestCount: clampGuests(state.draft.guestCount, action.value),
        },
        serverErrors: withoutServerError(
          withoutServerError(state.serverErrors, 'cabinTier'),
          'guestCount',
        ),
      };
    case 'setGuests':
      return {
        ...state,
        draft: { ...state.draft, guestCount: clampGuests(action.value, state.draft.cabinTier) },
        serverErrors: withoutServerError(state.serverErrors, 'guestCount'),
      };
    case 'goTo':
      return { ...state, step: action.step };
    case 'attempt': {
      const attempted: FlowState['attempted'] = [...state.attempted];
      for (const step of action.steps) if (step < 3) attempted[step as 0 | 1 | 2] = true;
      return { ...state, attempted };
    }
    case 'submitStart':
      return { ...state, submission: { status: 'submitting' } };
    case 'submitSuccess':
      return { ...state, step: 3, submission: { status: 'success', record: action.record } };
    case 'submitFailure': {
      const errorStep = firstStepWithErrors(action.fieldErrors);
      return {
        ...state,
        step: errorStep ?? state.step,
        serverErrors: action.fieldErrors,
        submission: {
          status: 'error',
          message: action.message,
          fields: Object.keys(action.fieldErrors).filter(isDraftField),
        },
      };
    }
  }
}

/** Turns any submission failure into visitor-facing copy plus field errors. */
function describeFailure(error: unknown, timedOut: boolean): { message: string; fieldErrors: FieldErrors } {
  const retry = 'Your details are kept, so you can simply try again.';
  if (timedOut) {
    return { message: `The reservation service is taking too long to respond. ${retry}`, fieldErrors: {} };
  }
  if (error instanceof ApiClientError) {
    const fieldErrors: FieldErrors = {};
    for (const detail of error.details ?? []) {
      if (isDraftField(detail.field) && !fieldErrors[detail.field]) fieldErrors[detail.field] = detail.message;
    }
    if (Object.keys(fieldErrors).length > 0) {
      if (error.code === DUPLICATE_RESERVATION_CODE) {
        return { message: 'We already hold a reservation with these contact details.', fieldErrors };
      }
      return { message: 'Some details need another look before we can hold your window.', fieldErrors };
    }
    if (error.status === 0) {
      return { message: `We couldn’t reach the reservation service. Check your connection. ${retry}`, fieldErrors };
    }
    if (error.status === 429) {
      return { message: 'Too many attempts in a short time. Please wait a minute, then try again.', fieldErrors };
    }
    if (error.status === 409) {
      // Conflicts carry domain-specific, visitor-safe copy from the API.
      return { message: error.message, fieldErrors };
    }
  }
  return {
    message: `Something went wrong on our side and the reservation was not saved. ${retry}`,
    fieldErrors: {},
  };
}

/**
 * All state for the four-step reservation flow, in one reducer so moving back
 * and forth between steps never loses what the visitor entered.
 */
export function useReservationFlow(initialTier: CabinTier | null) {
  const [state, dispatch] = useReducer(reducer, initialTier, (tier): FlowState => ({
    step: 0,
    draft: createInitialDraft(tier),
    attempted: [false, false, false],
    serverErrors: {},
    submission: { status: 'idle' },
  }));

  const inFlight = useRef<AbortController | null>(null);
  useEffect(() => () => inFlight.current?.abort(), []);

  const { step, draft, attempted, serverErrors } = state;
  const clientErrors = step < 3 && attempted[step as 0 | 1 | 2] ? validateStep(draft, step) : {};
  /** Errors to show on the current step: live client errors, then API ones. */
  const errors: FieldErrors = { ...serverErrors, ...clientErrors };

  /** Validates the current step; moves on if valid, otherwise returns its errors. */
  const next = useCallback((): FieldErrors | null => {
    const stepErrors = validateStep(draft, step);
    if (Object.keys(stepErrors).length > 0) {
      dispatch({ type: 'attempt', steps: [step] });
      return stepErrors;
    }
    if (step < 2) dispatch({ type: 'goTo', step: (step + 1) as StepIndex });
    return null;
  }, [draft, step]);

  const goTo = useCallback((target: StepIndex) => dispatch({ type: 'goTo', step: target }), []);

  /** Final validation of every step, then POST. Returns errors if invalid. */
  const submit = useCallback(async (): Promise<FieldErrors | null> => {
    if (inFlight.current) return null; // already submitting

    const result = validateDraft(draft);
    if (result.errors) {
      dispatch({ type: 'attempt', steps: [0, 1, 2] });
      const errorStep = firstStepWithErrors(result.errors);
      if (errorStep !== null && errorStep !== step) dispatch({ type: 'goTo', step: errorStep });
      return result.errors;
    }

    const controller = new AbortController();
    inFlight.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SUBMIT_TIMEOUT_MS);

    dispatch({ type: 'submitStart' });
    try {
      const record = await apiClient.createReservation(result.data, controller.signal);
      dispatch({ type: 'submitSuccess', record });
    } catch (error) {
      // Aborted because the page went away: nothing left to update.
      if (controller.signal.aborted && !timedOut) return null;
      const failure = describeFailure(error, timedOut);
      dispatch({ type: 'submitFailure', ...failure });
      return Object.keys(failure.fieldErrors).length > 0 ? failure.fieldErrors : null;
    } finally {
      window.clearTimeout(timer);
      inFlight.current = null;
    }
    return null;
  }, [draft, step]);

  return {
    step,
    draft,
    errors,
    /** Field errors from the last submission, still unresolved. */
    serverErrors,
    submission: state.submission,
    setField: useCallback((field: GuestField, value: string) => dispatch({ type: 'setField', field, value }), []),
    setDate: useCallback((value: NonNullable<ReservationDraft['missionDate']>) => dispatch({ type: 'setDate', value }), []),
    setTier: useCallback((value: CabinTier) => dispatch({ type: 'setTier', value }), []),
    setGuests: useCallback((value: number) => dispatch({ type: 'setGuests', value }), []),
    next,
    goTo,
    submit,
  };
}

export type ReservationFlow = ReturnType<typeof useReservationFlow>;
