/**
 * JS mirrors of the motion tokens in src/styles/globals.css, for Motion
 * (framer-motion) transitions. Keep the two in sync.
 */
export const EASE_OUT_QUINT = [0.22, 1, 0.36, 1] as const; // --ease-out-quint
export const EASE_CINEMATIC = [0.65, 0, 0.35, 1] as const; // --ease-cinematic

export const DURATION_REVEAL_S = 0.8; // --duration-reveal
export const DURATION_CINEMATIC_S = 1.4; // --duration-cinematic

/** Matches Tailwind's `lg` breakpoint (64rem). */
export const DESKTOP_MEDIA_QUERY = '(min-width: 64rem)';
