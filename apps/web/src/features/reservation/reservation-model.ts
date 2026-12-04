import {
  CABIN_TIER_CATALOG,
  PHONE_MESSAGES,
  composePhone,
  createReservationSchema,
  findDialRegion,
  normalizePhone,
  type CabinTier,
  type CreateReservationInput,
  type MissionLaunchDate,
} from '@veyra/shared';

/**
 * The reservation flow's data model: the steps, the draft the visitor builds
 * across them, and per-step validation. Validation always runs the single
 * shared createReservationSchema (the same one the API uses); each step only
 * reports the issues for the fields it owns.
 */

export const STEPS = [
  { id: 'date', label: 'Launch window' },
  { id: 'cabin', label: 'Cabin & guests' },
  { id: 'details', label: 'Guest details' },
  { id: 'confirmation', label: 'Confirmation' },
] as const;

export type StepIndex = 0 | 1 | 2 | 3;

export interface ReservationDraft {
  missionDate: MissionLaunchDate | null;
  cabinTier: CabinTier | null;
  guestCount: number;
  firstName: string;
  lastName: string;
  email: string;
  /** Region of the selected dial code (e.g. "GB"); '' until chosen. Form-only. */
  phoneRegion: string;
  /** The local number as typed, without the dial code. */
  phone: string;
  country: string;
  specialRequests: string;
}

export type DraftField = keyof ReservationDraft;
export type GuestField = Exclude<DraftField, 'missionDate' | 'cabinTier' | 'guestCount'>;
export type FieldErrors = Partial<Record<DraftField, string>>;

/** Which input step owns each field (the confirmation step owns none). */
const FIELD_STEP: Record<DraftField, StepIndex> = {
  missionDate: 0,
  cabinTier: 1,
  guestCount: 1,
  firstName: 2,
  lastName: 2,
  email: 2,
  phoneRegion: 2,
  phone: 2,
  country: 2,
  specialRequests: 2,
};

/** Display order of the fields, used to focus the first invalid one. */
export const FIELD_ORDER = Object.keys(FIELD_STEP) as DraftField[];

/** DOM id of a field's control (for groups, the first option): focus target on errors. */
export function fieldId(field: DraftField): string {
  return `reservation-${field}`;
}

export function isDraftField(value: string): value is DraftField {
  return value in FIELD_STEP;
}

export function stepOfField(field: DraftField): StepIndex {
  return FIELD_STEP[field];
}

export function createInitialDraft(cabinTier: CabinTier | null): ReservationDraft {
  return {
    missionDate: null,
    cabinTier,
    guestCount: 1,
    firstName: '',
    lastName: '',
    email: '',
    phoneRegion: '',
    phone: '',
    country: '',
    specialRequests: '',
  };
}

/** Guest count clamped to what a tier can host (1 when no tier is chosen). */
export function clampGuests(guestCount: number, cabinTier: CabinTier | null): number {
  const max = cabinTier ? CABIN_TIER_CATALOG[cabinTier].maxGuests : 1;
  return Math.min(Math.max(1, guestCount), max);
}

/** Dial code + local number → one international number for the API. */
function composeDraftPhone(draft: ReservationDraft): string {
  const entry = findDialRegion(draft.phoneRegion);
  return entry ? composePhone(entry, draft.phone) : normalizePhone(draft.phone);
}

/** The draft as the API payload shape (empty optional text → omitted). */
function toCandidate(draft: ReservationDraft) {
  const { phoneRegion: _phoneRegion, ...fields } = draft;
  return {
    ...fields,
    missionDate: draft.missionDate ?? undefined,
    cabinTier: draft.cabinTier ?? undefined,
    phone: composeDraftPhone(draft),
    specialRequests: draft.specialRequests.trim() || undefined,
  };
}

/** Form-only phone rules: the dial code comes from the selector, never the input. */
function phoneFormErrors(draft: ReservationDraft, errors: FieldErrors): void {
  if (errors.phone === PHONE_MESSAGES.dialCode) delete errors.phone;
  if (!findDialRegion(draft.phoneRegion)) errors.phoneRegion = PHONE_MESSAGES.dialCode;
  const local = normalizePhone(draft.phone);
  if (local.startsWith('+')) errors.phone = PHONE_MESSAGES.localHasCode;
}

/** Validates the whole draft. On success returns the parsed, trimmed payload. */
export function validateDraft(
  draft: ReservationDraft,
): { data: CreateReservationInput; errors: null } | { data: null; errors: FieldErrors } {
  const result = createReservationSchema.safeParse(toCandidate(draft));
  const errors: FieldErrors = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? '');
      if (isDraftField(field) && !errors[field]) errors[field] = issue.message;
    }
  }
  phoneFormErrors(draft, errors);
  if (result.success && Object.keys(errors).length === 0) return { data: result.data, errors: null };
  return { data: null, errors };
}

/** Errors for the fields one step owns (empty object when the step is valid). */
export function validateStep(draft: ReservationDraft, step: StepIndex): FieldErrors {
  const { errors } = validateDraft(draft);
  if (!errors) return {};
  const own: FieldErrors = {};
  for (const field of FIELD_ORDER) {
    if (FIELD_STEP[field] === step && errors[field]) own[field] = errors[field];
  }
  return own;
}

/** The earliest step holding any of the given errors, if any. */
export function firstStepWithErrors(errors: FieldErrors): StepIndex | null {
  const field = FIELD_ORDER.find((name) => errors[name]);
  return field ? FIELD_STEP[field] : null;
}
