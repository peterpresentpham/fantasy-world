import { THistoryEventKind } from 'src/types/lore';

/** Year the world map shows today; history is told in the years before it. */
export const PRESENT_YEAR = 1000;
/** Years between two frames while the timeline plays. */
export const TIMELINE_STEP = 10;
export const TIMELINE_FRAME_MS = 120;

export const HISTORY_EVENT_COLORS: Record<THistoryEventKind, string> = {
  founding: '#5fa777',
  expansion: '#d2a54a',
  war: '#c4473a',
  collapse: '#8d7bb5',
};

export const RULER_TITLES = [
  'King',
  'Queen',
  'Emperor',
  'Empress',
  'High Prince',
  'Regent',
  'Warlord',
  'Archduke',
] as const;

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

export const EPITHETS = [
  'the Patient',
  'the Twice-Crowned',
  'the Lantern',
  'the Unbowed',
  'Oathkeeper',
  'the Quiet',
  'Ironhand',
  'the Last Heir',
  'the Star-Reader',
  'Stormborn',
  'the Merciful',
  'the Sleepless',
  'Wolfsbane',
  'the Young',
  'Salt-Beard',
  'the Bridge-Builder',
] as const;

export type TFaithTheme = 'sea' | 'mountain' | 'desert' | 'forest' | 'cold' | 'plain';

export const FAITHS: Record<TFaithTheme, readonly { name: string; tenet: string }[]> = {
  sea: [
    { name: 'the Tidebound', tenet: 'What the sea takes, it only borrows.' },
    { name: 'the Drowned Choir', tenet: 'The faithful sing so that the deep will not wake.' },
  ],
  mountain: [
    { name: 'the Order of the High Stone', tenet: 'A vow is only true when spoken on a summit.' },
    { name: 'the Deep Forge', tenet: 'The world is unfinished, and every smith helps finish it.' },
  ],
  desert: [
    { name: 'the Burning Eye', tenet: 'The sun sees every lie told before noon.' },
    { name: 'the Well-Keepers', tenet: 'No traveller may be refused water, not even a foe.' },
  ],
  forest: [
    { name: 'the Green Rite', tenet: 'For each tree felled, a child is given its name.' },
    { name: 'the Antlered Court', tenet: 'The old king of the woods still judges the living.' },
  ],
  cold: [
    { name: 'the Long Night', tenet: 'A fire must burn in every home until the sun returns.' },
    { name: 'the White Silence', tenet: 'The dead walk north, and must not be called back.' },
  ],
  plain: [
    { name: 'the Golden Sheaf', tenet: 'The first harvest belongs to the poorest house.' },
    { name: 'the Open Sky', tenet: 'No roof may be higher than the shrine of the winds.' },
  ],
};

export const COLLAPSE_CAUSES = [
  'after three harvests failed in a row',
  'when its heirs turned their banners on each other',
  'in a single winter of plague',
  'when the river it lived by changed its bed',
  'after its own generals refused to march',
] as const;

export const RUIN_PLACES = ['Halls', 'Watchtower', 'Gate', 'Vaults', 'Temple', 'Bridge'] as const;
export const RUIN_STORIES = [
  'Shepherds say its bells still ring before a storm.',
  'No map shows the stairs that lead below it.',
  'Every door in it was walled up from the inside.',
  'Coins found here carry a face nobody can name.',
  'Birds will not nest anywhere on its walls.',
] as const;

export const RIVAL_REASONS = [
  'over the toll on the border road',
  'over a wedding that was promised and never held',
  'over who first settled the marches between them',
  'over a relic both temples claim',
  'over a river both call their own',
] as const;
