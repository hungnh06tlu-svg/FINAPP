export interface PuzzleDefinition {
  id: string;
  title: string;
  clue: string;
  start: string;
  solution: readonly [string, string, string, string];
  goal: string;
}

/**
 * Hand-curated 5-step word-chain puzzles (Start -> 4 Bridge Steps -> Goal).
 * Every puzzle has shortest ladder distance === 5 in VALID_WORDS and uses
 * everyday English words.
 */
export const PUZZLES: readonly PuzzleDefinition[] = [
  {
    id: 'cool-warm',
    title: 'Fireside Shift',
    clue: 'Turn chilly air into glowing embers.',
    start: 'COOL',
    solution: ['WOOL', 'WOOD', 'WORD', 'WARD'],
    goal: 'WARM',
  },
  {
    id: 'blue-gray',
    title: 'Overcast Sky',
    clue: 'Blend clear azure into soft storm cloud.',
    start: 'BLUE',
    solution: ['GLUE', 'GLUM', 'GLAM', 'GRAM'],
    goal: 'GRAY',
  },
  {
    id: 'star-moon',
    title: 'Celestial Drift',
    clue: 'Cross the night sky toward lunar light.',
    start: 'STAR',
    solution: ['SEAR', 'SEAN', 'MEAN', 'MOAN'],
    goal: 'MOON',
  },
  {
    id: 'ship-port',
    title: 'Harbor Bound',
    clue: 'Guide the vessel safely back to dock.',
    start: 'SHIP',
    solution: ['SHOP', 'SHOT', 'SOOT', 'SORT'],
    goal: 'PORT',
  },
  {
    id: 'silk-wool',
    title: 'Loom & Fleece',
    clue: 'Trade sleek thread for warm winter yarn.',
    start: 'SILK',
    solution: ['SILL', 'PILL', 'POLL', 'POOL'],
    goal: 'WOOL',
  },
  {
    id: 'loud-mute',
    title: 'Quiet Fall',
    clue: 'Dial roaring volume all the way down.',
    start: 'LOUD',
    solution: ['LORD', 'LORE', 'MORE', 'MOTE'],
    goal: 'MUTE',
  },
  {
    id: 'bird-nest',
    title: 'Homeward Flight',
    clue: 'Return through twigs and canopy to rest.',
    start: 'BIRD',
    solution: ['BIND', 'BEND', 'BENT', 'BEST'],
    goal: 'NEST',
  },
  {
    id: 'hand-foot',
    title: 'Reach to Step',
    clue: 'Move from palm to grounded stride.',
    start: 'HAND',
    solution: ['BAND', 'BOND', 'FOND', 'FOOD'],
    goal: 'FOOT',
  },
  {
    id: 'leaf-bark',
    title: 'Forest Canopy',
    clue: 'Trace the branch from green blade to trunk.',
    start: 'LEAF',
    solution: ['LEAK', 'BEAK', 'BECK', 'BACK'],
    goal: 'BARK',
  },
  {
    id: 'wave-surf',
    title: 'Coastal Swell',
    clue: 'Ride the ocean crest onto the break.',
    start: 'WAVE',
    solution: ['CAVE', 'CARE', 'CURE', 'SURE'],
    goal: 'SURF',
  },
  {
    id: 'zero-five',
    title: 'Count Up',
    clue: 'Climb from nothing to a full hand.',
    start: 'ZERO',
    solution: ['HERO', 'HERE', 'HIRE', 'FIRE'],
    goal: 'FIVE',
  },
  {
    id: 'plum-pear',
    title: 'Orchard Harvest',
    clue: 'Swap purple stone fruit for crisp gold.',
    start: 'PLUM',
    solution: ['SLUM', 'SLAM', 'SEAM', 'SEAR'],
    goal: 'PEAR',
  },
  {
    id: 'rice-corn',
    title: 'Grain Silo',
    clue: 'Shift paddy harvest over to golden kernels.',
    start: 'RICE',
    solution: ['MICE', 'MIRE', 'MORE', 'CORE'],
    goal: 'CORN',
  },
  {
    id: 'king-pawn',
    title: 'Board Reversal',
    clue: 'Step down from crown to opening rank.',
    start: 'KING',
    solution: ['PING', 'PANG', 'PANS', 'PAWS'],
    goal: 'PAWN',
  },
  {
    id: 'cake-pies',
    title: 'Bakery Row',
    clue: 'Trade frosting tiers for baked crusts.',
    start: 'CAKE',
    solution: ['CANE', 'PANE', 'PINE', 'PINS'],
    goal: 'PIES',
  },
  {
    id: 'ring-gold',
    title: 'Precious Band',
    clue: 'Distill a circle down to pure ore.',
    start: 'RING',
    solution: ['WING', 'WIND', 'WILD', 'GILD'],
    goal: 'GOLD',
  },
  {
    id: 'ship-crew',
    title: 'All Hands',
    clue: 'Step from wooden hull to the sailors aboard.',
    start: 'SHIP',
    solution: ['CHIP', 'CHOP', 'CROP', 'CROW'],
    goal: 'CREW',
  },
  {
    id: 'snow-melt',
    title: 'Spring Thaw',
    clue: 'Warm crisp drifts into flowing streams.',
    start: 'SNOW',
    solution: ['SNOT', 'SOOT', 'MOOT', 'MOLT'],
    goal: 'MELT',
  },
  {
    id: 'dusk-moon',
    title: 'Nightfall',
    clue: 'Follow fading twilight up to lunar rise.',
    start: 'DUSK',
    solution: ['MUSK', 'MUST', 'MOST', 'MOOT'],
    goal: 'MOON',
  },
  {
    id: 'rain-mist',
    title: 'Cloud Veil',
    clue: 'Soften heavy downpour into morning haze.',
    start: 'RAIN',
    solution: ['WAIN', 'WAIT', 'WAST', 'MAST'],
    goal: 'MIST',
  },
  {
    id: 'dusk-dawn',
    title: 'Through the Night',
    clue: 'Journey from twilight to morning sun.',
    start: 'DUSK',
    solution: ['DUNK', 'DANK', 'DARK', 'DARN'],
    goal: 'DAWN',
  },
  {
    id: 'card-deck',
    title: 'Full Hand',
    clue: 'Build one dealt face into the whole pack.',
    start: 'CARD',
    solution: ['HARD', 'HARK', 'HACK', 'HECK'],
    goal: 'DECK',
  },
  {
    id: 'rose-lily',
    title: 'Petal Shift',
    clue: 'Bloom from thorn red to pond white.',
    start: 'ROSE',
    solution: ['LOSE', 'LOST', 'LIST', 'LILT'],
    goal: 'LILY',
  },
  {
    id: 'safe-risk',
    title: 'Leap of Faith',
    clue: 'Step out of shelter toward bold chance.',
    start: 'SAFE',
    solution: ['SANE', 'SINE', 'SINK', 'RINK'],
    goal: 'RISK',
  },
  {
    id: 'warm-cool',
    title: 'Evening Breeze',
    clue: 'Ease midday heat into crisp shade.',
    start: 'WARM',
    solution: ['WORM', 'WORD', 'WOOD', 'WOOL'],
    goal: 'COOL',
  },
  {
    id: 'wolf-deer',
    title: 'Timber Trail',
    clue: 'Cross from forest hunter to quiet grazers.',
    start: 'WOLF',
    solution: ['WOLD', 'WELD', 'WEED', 'DEED'],
    goal: 'DEER',
  },
  {
    id: 'wall-roof',
    title: 'Up the House',
    clue: 'Climb from foundation brick to rafters.',
    start: 'WALL',
    solution: ['PALL', 'POLL', 'POOL', 'POOF'],
    goal: 'ROOF',
  },
  {
    id: 'camp-tent',
    title: 'Night in the Pines',
    clue: 'Pitch canvas shelter under open stars.',
    start: 'CAMP',
    solution: ['TAMP', 'TAMS', 'TANS', 'TENS'],
    goal: 'TENT',
  },
];

const EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86_400_000;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKeyToDayIndex(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return 0;
  const utc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  return Math.floor((utc - EPOCH_UTC_MS) / MS_PER_DAY);
}

export function getDailyNumber(dateKey: string = getLocalDateKey()): number {
  return Math.max(1, parseDateKeyToDayIndex(dateKey) + 1);
}

export function getDailyPuzzle(
  dateKey: string = getLocalDateKey()
): PuzzleDefinition {
  const dayNum = getDailyNumber(dateKey);
  const idx = ((dayNum - 1) % PUZZLES.length + PUZZLES.length) % PUZZLES.length;
  return PUZZLES[idx];
}

export function getPracticePuzzle(
  index: number,
  excludeId?: string
): PuzzleDefinition {
  const pool = excludeId
    ? PUZZLES.filter((p) => p.id !== excludeId)
    : PUZZLES;
  const safePool = pool.length > 0 ? pool : PUZZLES;
  const idx = ((index % safePool.length) + safePool.length) % safePool.length;
  return safePool[idx];
}
