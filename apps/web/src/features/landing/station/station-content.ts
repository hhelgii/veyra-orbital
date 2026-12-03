import { CABIN_TIER_CATALOG, type CabinTier } from '@veyra/shared';
import { TIER_PRESENTATION } from '../tier-content';

/*
 * Station modules, in diagram order (left → right, crown module after the
 * deck it sits on). Tier-specific sizes and windows are read from
 * TIER_PRESENTATION and CABIN_TIER_CATALOG so the explorer and the mission
 * tiers can never disagree.
 */

export type ModuleId = 'node' | 'cabins' | 'deck' | 'zenith' | 'suites' | 'table' | 'wellness';

export interface StationModule {
  id: ModuleId;
  index: string;
  name: string;
  /** Short descriptor shown above the name, e.g. "Shared · Earth-facing". */
  kind: string;
  body: string;
  specs: ReadonlyArray<readonly [label: string, value: string]>;
  /** Set when the module is the private home of one tier. */
  tier?: CabinTier;
}

function tierSpecs(tier: CabinTier, unitsLabel: string, units: number) {
  const copy = TIER_PRESENTATION[tier];
  return [
    [unitsLabel, String(units)],
    ['Living space', copy.livingSpace],
    ['Window', copy.window],
    ['Guests', `Up to ${CABIN_TIER_CATALOG[tier].maxGuests} per ${unitsLabel.toLowerCase().replace(/s$/, '')}`],
  ] as const;
}

export const STATION_MODULES: readonly StationModule[] = [
  {
    id: 'node',
    index: '01',
    name: 'Arrival Node',
    kind: 'Docking & airlock',
    body: 'Where your capsule docks and the hatch swings open. A quiet antechamber to float, find your bearings and meet your mission host.',
    specs: [
      ['Docking ports', '2'],
      ['Access', 'All guests'],
    ],
  },
  {
    id: 'cabins',
    index: '02',
    name: CABIN_TIER_CATALOG.ORBITAL.name.replace(/Cabin$/, 'Cabins'),
    kind: 'Private cabins',
    body: 'Six private cabins arranged along the quiet side of the station, each with its own viewport and a sleep station that holds you gently in place.',
    specs: tierSpecs('ORBITAL', 'Cabins', 6),
    tier: 'ORBITAL',
  },
  {
    id: 'deck',
    index: '03',
    name: 'Observation Deck',
    kind: 'Shared · Earth-facing',
    body: 'The heart of the station: a long Earth-facing window wall where guests gather for sunrises, passing storms and the slow drift of continents.',
    specs: [
      ['Window', '4 m panoramic wall'],
      ['Capacity', '12 guests'],
      ['Access', 'All guests'],
    ],
  },
  {
    id: 'zenith',
    index: '04',
    name: CABIN_TIER_CATALOG.ZENITH.name,
    kind: 'Private residence · crown module',
    body: 'The station’s crown: a two-level residence that faces the stars above and the planet through its own cupola, with a dedicated host on call.',
    specs: tierSpecs('ZENITH', 'Residences', 1),
    tier: 'ZENITH',
  },
  {
    id: 'suites',
    index: '05',
    name: CABIN_TIER_CATALOG.HORIZON.name.replace(/Suite$/, 'Suites'),
    kind: 'Private suites · Earth-facing',
    body: 'Four suites along the station’s underside, each built around one long panoramic window that frames the planet as you wake.',
    specs: tierSpecs('HORIZON', 'Suites', 4),
    tier: 'HORIZON',
  },
  {
    id: 'table',
    index: '06',
    name: 'The Table',
    kind: 'Dining · Shared',
    body: 'A galley designed with award-winning chefs for weightlessness: seasonal tasting menus, a chef’s table, and conversation that drifts as freely as you do.',
    specs: [
      ['Seats', '12 at one table'],
      ['Access', 'All guests'],
    ],
  },
  {
    id: 'wellness',
    index: '07',
    name: 'Wellness Module',
    kind: 'Fitness & recovery',
    body: 'Resistance training, guided breathing and a hydro-mist shower keep body and mind in balance through a week without weight.',
    specs: [
      ['Sessions', 'Daily, guided'],
      ['Access', 'All guests'],
    ],
  },
];

/** The private module of each tier (used by the tier filter). */
export const TIER_MODULE: Record<CabinTier, ModuleId> = {
  ORBITAL: 'cabins',
  HORIZON: 'suites',
  ZENITH: 'zenith',
};

export interface DayAboardEntry {
  time: string;
  title: string;
  body: string;
}

/** A representative day, in station time (GMT). */
export const DAY_ABOARD: readonly DayAboardEntry[] = [
  {
    time: '06:40',
    title: 'First light over the Pacific',
    body: 'Breakfast at the deck window as the line between night and day slides across the ocean below.',
  },
  {
    time: '09:00',
    title: 'Earth observation',
    body: 'The crew’s observation lead helps you find your home city, a coral reef and a desert storm, all before mid-morning.',
  },
  {
    time: '12:30',
    title: 'Lunch at The Table',
    body: 'A tasting menu built for microgravity. Every plate is designed to stay put; every guest is not.',
  },
  {
    time: '15:00',
    title: 'Stillness',
    body: 'Guided breathing in the wellness module, or an unhurried hour alone at your own window.',
  },
  {
    time: '18:15',
    title: 'Aurora watch',
    body: 'On high-latitude passes, curtains of green and violet ripple beneath the station. The deck goes quiet.',
  },
  {
    time: '21:00',
    title: 'The day’s sixteenth sunrise',
    body: 'A call home, a last look at the planet, and sleep that comes easily once you stop expecting to fall.',
  },
];
