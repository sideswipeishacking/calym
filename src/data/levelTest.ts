/**
 * The Calym level test: a short questionnaire plus physical and athletic stats.
 * Scores are 0–100 per attribute; each path's level (1–10) is a weighted mix.
 * Skills the answers prove you already have are offered as "already done".
 */
export type Answer = number | string | string[];
export type Answers = Record<string, Answer>;

export interface Option {
  value: string;
  label: string;
}

export interface Question {
  id: string;
  section: 'about' | 'cali' | 'gym';
  kind: 'choice' | 'multi' | 'number';
  label: string;
  help?: string;
  unit?: string;
  options?: Option[];
  max?: number;
}

const o = (value: string, label: string): Option => ({ value, label });

export const SECTIONS = [
  { id: 'about', name: 'About you', blurb: 'How you train now. This sets the pace and the safety notes, not your level.' },
  {
    id: 'cali',
    name: 'Strength stats',
    blurb: 'Test each one fresh, after the warm-up, with strict form. Count only clean reps. Skip anything you have no equipment for.',
  },
  {
    id: 'gym',
    name: 'Movement stats',
    blurb: 'Only answer with what you can do today on a normal floor or mat. Do not try a flip for the first time to answer this.',
  },
] as const;

export const QUESTIONS: Question[] = [
  // ---- about
  {
    id: 'experience',
    section: 'about',
    kind: 'choice',
    label: 'How long have you trained bodyweight skills?',
    options: [o('none', 'Not yet'), o('lt6m', 'Under 6 months'), o('6to24m', '6 months to 2 years'), o('2y', 'More than 2 years')],
  },
  {
    id: 'frequency',
    section: 'about',
    kind: 'choice',
    label: 'How many sessions a week can you do?',
    options: [o('1', 'One or fewer'), o('2-3', 'Two or three'), o('4+', 'Four or more')],
  },
  {
    id: 'background',
    section: 'about',
    kind: 'multi',
    label: 'Any of these in your background?',
    options: [
      o('gymnastics', 'Gymnastics'),
      o('martial', 'Martial arts'),
      o('dance', 'Dance or breaking'),
      o('parkour', 'Parkour or tricking'),
      o('climbing', 'Climbing'),
      o('sports', 'Team or ball sports'),
      o('weights', 'Weight training'),
    ],
  },
  {
    id: 'inversion',
    section: 'about',
    kind: 'choice',
    label: 'How do you feel upside down?',
    options: [o('never', "I've never tried"), o('nervous', 'Nervous'), o('wall', 'Fine against a wall'), o('free', 'Fine freestanding')],
  },
  {
    id: 'injuries',
    section: 'about',
    kind: 'multi',
    label: 'Anything that hurts or has been injured recently?',
    help: 'Only used for safety notes. It stays in this browser.',
    options: [o('wrists', 'Wrists'), o('elbows', 'Elbows'), o('shoulders', 'Shoulders'), o('neck', 'Neck'), o('back', 'Lower back'), o('knees', 'Knees'), o('ankles', 'Ankles')],
  },
  {
    id: 'equipment',
    section: 'about',
    kind: 'multi',
    label: 'What can you train with?',
    options: [
      o('bar', 'Pull-up bar'),
      o('rings', 'Rings'),
      o('parallettes', 'Parallettes'),
      o('dip-bars', 'Dip bars or two chairs'),
      o('wall', 'A clear wall'),
      o('mat', 'Mat or soft floor'),
      o('trampoline', 'Trampoline'),
    ],
  },

  // ---- calisthenics stats
  { id: 'pushups', section: 'cali', kind: 'number', unit: 'reps', max: 200, label: 'Push-ups in one set', help: 'Chest to a fist height off the floor, body straight, full lockout.' },
  { id: 'pullups', section: 'cali', kind: 'number', unit: 'reps', max: 60, label: 'Pull-ups in one set', help: 'From a dead hang, chin over the bar, no kipping. Enter 0 if none.' },
  { id: 'dips', section: 'cali', kind: 'number', unit: 'reps', max: 100, label: 'Dips in one set', help: 'Parallel bars or two sturdy chairs, shoulders to elbow height.' },
  { id: 'hang', section: 'cali', kind: 'number', unit: 's', max: 300, label: 'Dead hang', help: 'Hang from a bar with straight arms for as long as you can.' },
  { id: 'hollow', section: 'cali', kind: 'number', unit: 's', max: 300, label: 'Hollow body hold', help: 'Lower back pressed into the floor, arms by your ears, legs straight and low.' },
  {
    id: 'lsit',
    section: 'cali',
    kind: 'choice',
    label: 'L-sit on the floor or parallettes',
    options: [o('none', "Can't lift off"), o('tuck', 'Tuck L-sit, 10 s or more'), o('one', 'One leg straight'), o('full', 'Full L-sit, 10 s or more')],
  },
  {
    id: 'handstand',
    section: 'cali',
    kind: 'choice',
    label: 'Handstand',
    options: [o('none', 'Not yet'), o('wall', 'Against a wall, 30 s'), o('free5', 'Freestanding, a few seconds'), o('free30', 'Freestanding, 30 s or more')],
  },
  {
    id: 'balance',
    section: 'cali',
    kind: 'choice',
    label: 'Hand balance on bent or straight arms',
    options: [o('none', 'Not yet'), o('frog', 'Frog stand or crow, 10 s'), o('elbow', 'Elbow lever, 5 s'), o('tuck', 'Tuck planche, 5 s')],
  },
  {
    id: 'lever',
    section: 'cali',
    kind: 'choice',
    label: 'Front lever',
    options: [o('none', 'Not yet'), o('tuck', 'Tuck front lever, 5 s'), o('adv', 'Advanced tuck, 5 s'), o('straddle', 'Straddle or full')],
  },
  {
    id: 'pistol',
    section: 'cali',
    kind: 'choice',
    label: 'Pistol squat',
    options: [o('none', 'Not yet'), o('assisted', 'Holding onto something'), o('one', '1–4 each leg'), o('five', '5 or more each leg')],
  },

  // ---- gymnastics / athletic stats
  {
    id: 'rolls',
    section: 'gym',
    kind: 'choice',
    label: 'Rolls',
    options: [o('none', 'Neither'), o('forward', 'Forward roll only'), o('both', 'Forward and backward roll')],
  },
  {
    id: 'cartwheel',
    section: 'gym',
    kind: 'choice',
    label: 'Cartwheel',
    options: [o('none', 'Not yet'), o('messy', 'Bent legs or crooked'), o('clean', 'Straight, in a line')],
  },
  {
    id: 'bridge',
    section: 'gym',
    kind: 'choice',
    label: 'Bridge from lying on your back',
    options: [o('none', "Can't push up"), o('bent', 'Up, but arms stay bent'), o('straight', 'Straight arms, 10 s')],
  },
  {
    id: 'pike',
    section: 'gym',
    kind: 'choice',
    label: 'Standing toe touch, legs straight',
    options: [o('knees', 'Hands reach knees'), o('shins', 'Shins'), o('toes', 'Toes'), o('palms', 'Palms flat on the floor')],
  },
  {
    id: 'split',
    section: 'gym',
    kind: 'choice',
    label: 'Front split, best side',
    options: [o('far', 'Hips well off the floor'), o('close', 'A hand-width away'), o('flat', 'Flat')],
  },
  { id: 'tuckjumps', section: 'gym', kind: 'number', unit: 'reps', max: 50, label: 'Tuck jumps in a row', help: 'Knees up to the chest, land softly, no pause between jumps.' },
  { id: 'broad', section: 'gym', kind: 'number', unit: 'cm', max: 400, label: 'Standing long jump', help: 'Two-foot take-off, measure to the heels. Enter 0 to skip.' },
  {
    id: 'kipup',
    section: 'gym',
    kind: 'choice',
    label: 'Kip-up',
    options: [o('none', 'Not yet'), o('hands', 'With hands'), o('nohands', 'Without hands')],
  },
  {
    id: 'tumble',
    section: 'gym',
    kind: 'choice',
    label: 'Round-off and handsprings',
    options: [o('none', 'Not yet'), o('roundoff', 'Round-off'), o('bhs', 'Back handspring on the floor')],
  },
  {
    id: 'backflip',
    section: 'gym',
    kind: 'choice',
    label: 'Backflip',
    options: [o('none', 'Not yet'), o('assisted', 'Only on a trampoline or with a spot'), o('ground', 'On flat ground')],
  },
  {
    id: 'otherflips',
    section: 'gym',
    kind: 'multi',
    label: 'Other flips you can land on flat ground',
    options: [o('front', 'Front flip'), o('side', 'Side flip'), o('webster', 'Webster'), o('gainer', 'Gainer'), o('aerial', 'Aerial'), o('twist', 'Any twist (B-twist, full, cork)')],
  },
];

// ---------------------------------------------------------------- scoring
const num = (a: Answers, id: string) => (typeof a[id] === 'number' ? (a[id] as number) : 0);
const pick = (a: Answers, id: string) => (typeof a[id] === 'string' ? (a[id] as string) : '');
const many = (a: Answers, id: string) => (Array.isArray(a[id]) ? (a[id] as string[]) : []);
/** map a value onto 0–100 with a soft cap (early reps count a little more than later ones) */
const curve = (v: number, full: number) => Math.round(100 * Math.min(1, Math.pow(Math.max(0, v) / full, 0.7)));

/** level 1–10 → the tier name it corresponds to */
const LEVEL_TIER = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6];
export const levelTier = (level: number) => LEVEL_TIER[Math.min(10, Math.max(1, level)) - 1];
const scale = (v: string, order: string[]) => Math.round((100 * Math.max(0, order.indexOf(v))) / (order.length - 1));

export interface Attr {
  id: string;
  name: string;
  path: 'cali' | 'gym';
  score: number;
}

export interface TestOutcome {
  attrs: Attr[];
  levels: { cali: number; gym: number };
  credited: string[];
  notes: string[];
}

export function scoreTest(a: Answers): TestOutcome {
  const push = Math.round(curve(num(a, 'pushups'), 50) * 0.6 + curve(num(a, 'dips'), 25) * 0.4);
  const pull = Math.round(curve(num(a, 'pullups'), 20) * 0.75 + curve(num(a, 'hang'), 90) * 0.25);
  const core = Math.round(curve(num(a, 'hollow'), 90) * 0.5 + scale(pick(a, 'lsit'), ['none', 'tuck', 'one', 'full']) * 0.5);
  const bal = Math.round(
    scale(pick(a, 'handstand'), ['none', 'wall', 'free5', 'free30']) * 0.65 + scale(pick(a, 'balance'), ['none', 'frog', 'elbow', 'tuck']) * 0.35,
  );
  const lever = scale(pick(a, 'lever'), ['none', 'tuck', 'adv', 'straddle']);
  const legs = scale(pick(a, 'pistol'), ['none', 'assisted', 'one', 'five']);
  const flex = Math.round(
    scale(pick(a, 'pike'), ['knees', 'shins', 'toes', 'palms']) * 0.4 +
      scale(pick(a, 'split'), ['far', 'close', 'flat']) * 0.3 +
      scale(pick(a, 'bridge'), ['none', 'bent', 'straight']) * 0.3,
  );
  const power = Math.round(curve(num(a, 'tuckjumps'), 20) * 0.5 + curve(Math.max(0, num(a, 'broad') - 120), 140) * 0.5);
  const tumbling = Math.round(
    scale(pick(a, 'rolls'), ['none', 'forward', 'both']) * 0.25 +
      scale(pick(a, 'cartwheel'), ['none', 'messy', 'clean']) * 0.25 +
      scale(pick(a, 'kipup'), ['none', 'hands', 'nohands']) * 0.2 +
      scale(pick(a, 'tumble'), ['none', 'roundoff', 'bhs']) * 0.3,
  );
  const flips = many(a, 'otherflips');
  const air = Math.min(
    100,
    Math.round(scale(pick(a, 'backflip'), ['none', 'assisted', 'ground']) * 0.55 + Math.min(flips.length, 4) * 11.25),
  );

  const attrs: Attr[] = [
    { id: 'push', name: 'Push', path: 'cali', score: push },
    { id: 'pull', name: 'Pull', path: 'cali', score: pull },
    { id: 'core', name: 'Core', path: 'cali', score: core },
    { id: 'balance', name: 'Balance', path: 'cali', score: bal },
    { id: 'lever', name: 'Levers', path: 'cali', score: lever },
    { id: 'legs', name: 'Legs', path: 'cali', score: legs },
    { id: 'tumbling', name: 'Tumbling', path: 'gym', score: tumbling },
    { id: 'air', name: 'Air', path: 'gym', score: air },
    { id: 'power', name: 'Power', path: 'gym', score: power },
    { id: 'flex', name: 'Flexibility', path: 'gym', score: flex },
  ];

  const lvl = (s: number) => Math.max(1, Math.min(10, Math.round(1 + s / 11)));
  const caliMix = push * 0.22 + pull * 0.22 + core * 0.16 + bal * 0.18 + lever * 0.1 + legs * 0.12;
  const gymMix = tumbling * 0.35 + air * 0.35 + power * 0.15 + flex * 0.15;

  // skills the answers prove
  const c = new Set<string>();
  const add = (...ids: string[]) => ids.forEach((i) => c.add(i));
  const pu = num(a, 'pushups');
  if (pu >= 10) add('incline-pushup', 'pushup');
  if (pu >= 25) add('diamond-pushup');
  if (num(a, 'dips') >= 1) add('bench-dip');
  if (num(a, 'dips') >= 8) add('dip');
  if (num(a, 'hang') >= 30) add('dead-hang');
  if (num(a, 'pullups') >= 1) add('dead-hang', 'australian-row', 'scapular-pullup', 'negative-pullup');
  if (num(a, 'pullups') >= 8) add('pullup');
  if (num(a, 'hollow') >= 30) add('hollow-body', 'plank');
  if (['tuck', 'one', 'full'].includes(pick(a, 'lsit'))) add('tuck-lsit');
  if (pick(a, 'lsit') === 'full') add('lsit');
  if (['wall', 'free5', 'free30'].includes(pick(a, 'handstand'))) add('wall-handstand');
  if (pick(a, 'handstand') === 'free30') add('freestanding-handstand');
  if (['frog', 'elbow', 'tuck'].includes(pick(a, 'balance'))) add('frog-stand');
  if (['elbow', 'tuck'].includes(pick(a, 'balance'))) add('elbow-lever');
  if (pick(a, 'balance') === 'tuck') add('planche-lean', 'tuck-planche');
  if (['tuck', 'adv', 'straddle'].includes(pick(a, 'lever'))) add('tuck-front-lever');
  if (['adv', 'straddle'].includes(pick(a, 'lever'))) add('adv-tuck-front-lever');
  if (['one', 'five'].includes(pick(a, 'pistol'))) add('squat', 'split-squat');
  if (pick(a, 'pistol') === 'five') add('pistol-squat');
  if (pick(a, 'rolls') !== '' && pick(a, 'rolls') !== 'none') add('forward-roll');
  if (pick(a, 'rolls') === 'both') add('backward-roll');
  if (pick(a, 'cartwheel') === 'clean') add('cartwheel');
  if (pick(a, 'bridge') === 'straight') add('bridge');
  if (pick(a, 'pike') === 'palms') add('pike-stretch');
  if (pick(a, 'split') === 'flat') add('front-split');
  if (num(a, 'tuckjumps') >= 5) add('tuck-jump');
  if (['hands', 'nohands'].includes(pick(a, 'kipup'))) add('kip-up');
  if (pick(a, 'kipup') === 'nohands') add('no-hands-kip-up');
  if (['roundoff', 'bhs'].includes(pick(a, 'tumble'))) add('round-off');
  if (pick(a, 'tumble') === 'bhs') add('back-handspring');
  if (pick(a, 'backflip') === 'ground') add('backflip');
  if (flips.includes('front')) add('front-flip');
  if (flips.includes('side')) add('side-flip');
  if (flips.includes('webster')) add('webster');
  if (flips.includes('gainer')) add('cheat-gainer');
  if (flips.includes('aerial')) add('aerial');

  const notes: string[] = [];
  const hurt = many(a, 'injuries');
  const where: Record<string, string> = {
    wrists: 'Your wrists carry every handstand, planche and handspring. Do the wrist part of the warm-up every session and add load slowly.',
    elbows: 'Go easy on straight-arm work (planche, levers) and dips; they load the elbow tendons.',
    shoulders: 'Build hangs, scapular work and shoulder prep before muscle-ups, dips and skin the cat.',
    neck: 'Skip headstands, rolls and flips until your neck is pain-free. Rolls and failed flips load the neck.',
    back: 'Build the hollow and arch holds first. Bridges, walkovers and back handsprings bend the lower back hard.',
    knees: 'Pistols, landings and tuck jumps load the knees; work through the squat steps slowly.',
    ankles: 'Every flip ends on your ankles. Land on soft surfaces and build calf strength first.',
  };
  for (const h of hurt) if (where[h]) notes.push(where[h]);
  if (hurt.length) notes.push('Anything that hurts during training: stop, and get it checked before you load it again.');
  if (pick(a, 'inversion') === 'never' || pick(a, 'inversion') === 'nervous')
    notes.push('Start with wall handstands and rolls on a mat. Getting comfortable upside down comes before any flip.');
  if (pick(a, 'frequency') === '1') notes.push('With one session a week, pick one skill per path and repeat it. Fewer skills, more often, works best.');

  return {
    attrs,
    levels: { cali: lvl(caliMix), gym: lvl(gymMix) },
    credited: [...c],
    notes,
  };
}
