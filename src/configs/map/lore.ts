import { TCollapseCause, THistoryEventKind } from 'src/types/lore';

/** Year the world map shows today; history is told in the years before it. */
export const PRESENT_YEAR = 1000;
/** Years between two frames while the timeline plays. */
export const TIMELINE_STEP = 10;

/** Same order as `lore.collapseCauses` in src/configs/i18n. */
export const COLLAPSE_CAUSES: readonly TCollapseCause[] = [
  'famine',
  'civilWar',
  'plague',
  'riverShift',
  'mutiny',
];
export const TIMELINE_FRAME_MS = 120;

export const HISTORY_EVENT_COLORS: Record<THistoryEventKind, string> = {
  founding: '#5fa777',
  expansion: '#d2a54a',
  war: '#c4473a',
  collapse: '#8d7bb5',
  religion: '#e0d6a8',
  invention: '#4fa3c7',
};

export const RULER_STARTS = ['Ald', 'Bran', 'Cael', 'Dra', 'Ery', 'Fen', 'Gwyn', 'Hal', 'Isol'] //
  .concat([
    'Jor',
    'Kael',
    'Lys',
    'Mor',
    'Nym',
    'Os',
    'Per',
    'Rhea',
    'Syl',
    'Tav',
    'Ul',
    'Ves',
    'Ys',
  ]);
export const RULER_ENDS = ['a', 'an', 'ara', 'dis', 'en', 'eth', 'ian', 'ic', 'ilde'] //
  .concat(['is', 'mir', 'na', 'or', 'ra', 'ric', 'rin', 'th', 'wen', 'wyn']);

/** Lists of titles, faiths and other words of lore are texts, in `lore` of src/configs/i18n. */
export type TFaithTheme = 'sea' | 'mountain' | 'desert' | 'forest' | 'cold' | 'plain';

/** How people grow and suffer through history (see services/lore/populationHistory.ts). */
export const POPULATION_HISTORY = {
  /** share of today's people living on land before any realm holds it: scattered tribes */
  tribal: 0.12,
  /** share of a fallen realm's people lost to the cause of its fall */
  collapseDrop: { famine: 0.3, civilWar: 0.2, plague: 0.4, riverShift: 0.15, mutiny: 0.1 },
  /** cells on a river lose this much more when the river changes its bed */
  riverShiftExtra: 0.4,
  collapseRecovery: 110,
  /** a plague also reaches the lands within this many steps of the realm */
  plagueReach: 6,
  plagueNeighbourDrop: 0.15,
  /** cells within this many steps of the enemy suffer in a war */
  warReach: 2,
  warDrop: 0.15,
  warRecovery: 40,
} as const;

/** Years between two points of the world population chart on the timeline. */
export const POPULATION_SERIES_STEP = 10;

/** Years between two points of a nation's population chart. */
export const NATION_SERIES_STEP = 20;
