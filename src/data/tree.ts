import type { PathId } from './types';

/**
 * The shape of both skill trees: which skills exist, where they sit, what unlocks them.
 * The teaching content for each skill (steps, faults, drills, sources) lives in ./content/*.json,
 * merged from the creator videos; `match` lists the skill names used in research/extract so the
 * merge step knows which records belong to which node.
 */
export interface TreeNode {
  id: string;
  path: PathId;
  branch: string;
  tier: number;
  name: string;
  aka?: string[];
  prereqs: string[];
  pose: string;
  risk?: 'low' | 'medium' | 'high';
  match: string[];
}

const n = (
  path: PathId,
  branch: string,
  tier: number,
  id: string,
  name: string,
  prereqs: string[],
  pose: string,
  match: string[],
  extra: Partial<TreeNode> = {},
): TreeNode => ({ id, path, branch, tier, name, prereqs, pose, match, ...extra });

const c = (...a: Parameters<typeof n> extends [PathId, ...infer R] ? R : never) => n('cali', ...a);
const g = (...a: Parameters<typeof n> extends [PathId, ...infer R] ? R : never) => n('gym', ...a);

export const TREE: TreeNode[] = [
  // ───────────── calisthenics · pull
  c('pull', 0, 'dead-hang', 'Dead & active hang', [], 'dead-hang', ['Dead Hang', 'Active Hang']),
  c('pull', 0, 'australian-row', 'Australian row', [], 'australian-row', ['Australian Row'], { aka: ['Inverted row'] }),
  c('pull', 1, 'scapular-pullup', 'Scapular pull-up', ['dead-hang'], 'dead-hang', ['Scapular Pull-up']),
  c('pull', 1, 'negative-pullup', 'Negative pull-up', ['dead-hang', 'australian-row'], 'pullup', ['Negative Pull-up', 'Band-assisted Pull-up']),
  c('pull', 2, 'pullup', 'Pull-up', ['negative-pullup', 'scapular-pullup'], 'pullup', ['Pull-up', 'Chin-up']),
  c('pull', 3, 'chest-to-bar', 'Chest-to-bar pull-up', ['pullup'], 'pullup', ['Chest-to-bar Pull-up', 'Explosive Pull-up']),
  c('pull', 4, 'archer-pullup', 'Archer pull-up', ['pullup'], 'pullup', ['Archer Pull-up', 'Typewriter Pull-up']),
  c('pull', 4, 'muscle-up', 'Muscle-up', ['chest-to-bar', 'dip'], 'muscle-up', ['Muscle-up', 'Ring Muscle-up'], { risk: 'medium' }),
  c('pull', 6, 'one-arm-pullup', 'One-arm pull-up', ['archer-pullup'], 'pullup', ['One-arm Pull-up'], { risk: 'medium' }),

  // ───────────── calisthenics · push
  c('push', 0, 'incline-pushup', 'Incline & knee push-up', [], 'pushup', ['Incline Push-up', 'Knee Push-up']),
  c('push', 1, 'pushup', 'Push-up', ['incline-pushup'], 'pushup', ['Push-up', 'Wide Push-up']),
  c('push', 1, 'bench-dip', 'Bench dip', [], 'dip', ['Bench Dip']),
  c('push', 2, 'diamond-pushup', 'Diamond push-up', ['pushup'], 'pushup', ['Diamond Push-up']),
  c('push', 2, 'dip', 'Dip', ['bench-dip', 'pushup'], 'dip', ['Dip', 'Ring Dip', 'Korean Dip']),
  c('push', 3, 'archer-pushup', 'Archer push-up', ['diamond-pushup'], 'pushup', ['Archer Push-up']),
  c('push', 3, 'clap-pushup', 'Clapping push-up', ['pushup'], 'pushup', ['Clapping Push-up']),
  c('push', 4, 'one-arm-pushup', 'One-arm push-up', ['archer-pushup'], 'pushup', ['One-arm Push-up']),
  c('push', 5, 'superman-pushup', 'Superman & 360 push-up', ['clap-pushup'], 'pushup', ['Superman Push-up', '360 Push-up'], { risk: 'medium' }),

  // ───────────── calisthenics · planche & hand balance
  c('planche', 1, 'planche-lean', 'Planche lean', ['pushup', 'wrist-prep'], 'planche-lean', ['Planche Lean']),
  c('planche', 1, 'frog-stand', 'Frog stand', ['wrist-prep'], 'crow', ['Frog Stand', 'Crow Pose'], { aka: ['Crow pose'] }),
  c('planche', 2, 'pseudo-planche-pushup', 'Pseudo planche push-up', ['planche-lean'], 'planche-lean', ['Pseudo Planche Push-up']),
  c('planche', 2, 'elbow-lever', 'Elbow lever', ['frog-stand'], 'elbow-lever', ['Elbow Lever']),
  c('planche', 3, 'tuck-planche', 'Tuck planche', ['planche-lean', 'frog-stand'], 'tuck-planche', ['Tuck Planche', 'Tuck Planche Push-up']),
  c('planche', 3, 'one-arm-elbow-lever', 'One-arm elbow lever', ['elbow-lever'], 'elbow-lever', ['One-arm Elbow Lever', 'Tilted Elbow Lever']),
  c('planche', 3, 'bent-arm-planche', 'Bent-arm planche', ['elbow-lever', 'planche-lean'], 'tuck-planche', ['Bent-arm Planche']),
  c('planche', 4, 'adv-tuck-planche', 'Advanced tuck planche', ['tuck-planche', 'pseudo-planche-pushup'], 'adv-tuck-planche', ['Advanced Tuck Planche']),
  c('planche', 4, 'airchair', 'Airchair', ['one-arm-elbow-lever'], 'elbow-lever', ['Airchair', 'Baki Pose'], { risk: 'medium' }),
  c('planche', 5, 'ninety-degree-pushup', '90° push-up', ['bent-arm-planche', 'wall-hspu'], 'hspu', ['90-degree Push-up', 'Tiger Bend Handstand Push-up'], { risk: 'medium' }),
  c('planche', 5, 'straddle-planche', 'Straddle planche', ['adv-tuck-planche'], 'straddle-planche', ['Straddle Planche'], { risk: 'medium' }),
  c('planche', 6, 'full-planche', 'Full planche', ['straddle-planche'], 'planche', ['Full Planche', 'Planche Push-up'], { risk: 'medium' }),

  // ───────────── calisthenics · handstands
  c('invert', 1, 'headstand', 'Headstand & elbow stand', ['hollow-body'], 'headstand', ['Headstand', 'Elbow Stand']),
  c('invert', 1, 'pike-pushup', 'Pike push-up', ['pushup'], 'pike-pushup', ['Pike Push-up', 'Elevated Pike Push-up']),
  c('invert', 2, 'wall-handstand', 'Wall handstand', ['pike-pushup', 'hollow-body', 'wrist-prep'], 'wall-handstand', ['Wall Handstand', 'Chest-to-wall Handstand']),
  c('invert', 3, 'freestanding-handstand', 'Freestanding handstand', ['wall-handstand'], 'handstand', ['Freestanding Handstand']),
  c('invert', 3, 'wall-hspu', 'Wall handstand push-up', ['wall-handstand', 'pike-pushup'], 'hspu', ['Wall Handstand Push-up'], { risk: 'medium' }),
  c('invert', 4, 'handstand-walk', 'Handstand walk & hops', ['freestanding-handstand'], 'handstand', ['Handstand Walk', 'Handstand Hops', 'Handstand Skip']),
  c('invert', 4, 'handstand-shapes', 'Handstand shapes', ['freestanding-handstand'], 'handstand', [
    'Straddle Handstand', 'Diamond Handstand', 'Wide Handstand', 'Scorpion Handstand', 'Fingertip Handstand',
    'Bent-arm Handstand', 'Parallette Handstand', 'Bosu Handstand',
  ]),
  c('invert', 4, 'elbow-lever-to-handstand', 'Elbow lever to handstand', ['elbow-lever', 'freestanding-handstand'], 'handstand', ['Elbow Lever to Handstand', 'Elbow Stand to Handstand']),
  c('invert', 4, 'crow-to-handstand', 'Crow to handstand', ['frog-stand', 'freestanding-handstand'], 'press-handstand', ['Frog to Handstand', 'Crow Pose to Handstand']),
  c('invert', 4, 'tuck-press','Tuck press to handstand', ['freestanding-handstand', 'tuck-lsit'], 'press-handstand', ['Tuck Press to Handstand']),
  c('invert', 5, 'press-handstand', 'Press to handstand', ['tuck-press', 'pike-compression'], 'press-handstand', ['Press to Handstand', 'L-sit to Handstand']),
  c('invert', 5, 'freestanding-hspu', 'Freestanding handstand push-up', ['wall-hspu', 'freestanding-handstand'], 'hspu', ['Freestanding Handstand Push-up', 'Clapping Handstand Push-up'], { risk: 'medium' }),
  c('invert', 6, 'one-arm-handstand', 'One-arm handstand', ['handstand-walk'], 'one-arm-handstand', ['One-arm Handstand', 'Candlestick One-arm Handstand']),

  // ───────────── calisthenics · core
  c('core', 0, 'plank', 'Plank & side plank', [], 'plank', ['Plank', 'Side Plank']),
  c('core', 0, 'hollow-body', 'Hollow & arch hold', [], 'hollow', ['Hollow Body Hold', 'Arch Hold']),
  c('core', 1, 'tuck-lsit', 'Tuck L-sit', ['hollow-body'], 'l-sit', ['Tuck L-sit']),
  c('core', 2, 'lsit', 'L-sit', ['tuck-lsit'], 'l-sit', ['L-sit']),
  c('core', 3, 'dragon-flag', 'Dragon flag', ['hollow-body', 'lsit'], 'hollow', ['Dragon Flag'], { risk: 'medium' }),
  c('core', 4, 'vsit', 'V-sit', ['lsit', 'pike-compression'], 'v-sit', ['V-sit']),

  // ───────────── calisthenics · levers
  c('lever', 2, 'skin-the-cat', 'Skin the cat & German hang', ['dead-hang', 'shoulder-prep'], 'skin-the-cat', ['Skin the Cat', 'German Hang'], { risk: 'medium' }),
  c('lever', 3, 'tuck-back-lever', 'Tuck back lever', ['skin-the-cat'], 'back-lever', ['Tuck Back Lever', 'Advanced Tuck Back Lever']),
  c('lever', 3, 'tuck-front-lever', 'Tuck front lever', ['pullup', 'hollow-body'], 'tuck-front-lever', ['Tuck Front Lever']),
  c('lever', 4, 'back-lever', 'Back lever', ['tuck-back-lever'], 'back-lever', ['Back Lever', 'Straddle Back Lever'], { risk: 'medium' }),
  c('lever', 4, 'adv-tuck-front-lever', 'Advanced tuck front lever', ['tuck-front-lever'], 'adv-tuck-front-lever', ['Advanced Tuck Front Lever']),
  c('lever', 5, 'straddle-front-lever', 'Straddle front lever', ['adv-tuck-front-lever'], 'front-lever', ['Straddle Front Lever']),
  c('lever', 6, 'front-lever', 'Front lever', ['straddle-front-lever'], 'front-lever', ['Front Lever']),

  // ───────────── calisthenics · legs
  c('legs', 0, 'squat', 'Squat', [], 'squat', ['Squat', 'Deep Ball Squat']),
  c('legs', 1, 'split-squat', 'Bulgarian split squat', ['squat'], 'squat', ['Bulgarian Split Squat']),
  c('legs', 3, 'pistol-squat', 'Pistol squat', ['split-squat'], 'pistol', ['Pistol Squat']),
  c('legs', 4, 'nordic-curl', 'Nordic curl', ['split-squat'], 'squat', ['Nordic Curl']),
  c('legs', 5, 'dragon-squat', 'Dragon squat', ['pistol-squat'], 'pistol', ['Dragon Squat']),

  // ───────────── calisthenics · mobility
  c('mobility', 0, 'wrist-prep', 'Wrist prep', [], 'stand', ['Wrist Mobility', 'Wrist Extensor Roll-up (homemade tool)']),
  c('mobility', 0, 'shoulder-prep', 'Shoulder prep', [], 'stand', ['Shoulder Prehab']),
  c('mobility', 1, 'pike-compression', 'Pike compression', ['hollow-body'], 'pike-fold', ['Pike Flexibility']),

  // ───────────── gymnastics · ground
  g('ground', 0, 'forward-roll', 'Forward roll', [], 'forward-roll', ['Forward Roll']),
  g('ground', 0, 'backward-roll', 'Backward roll', [], 'backward-roll', ['Backward Roll']),
  g('ground', 1, 'safe-falling', 'Falling safely', [], 'backward-roll', ['Safe Falling'], { aka: ['Breakfalls'] }),
  g('ground', 1, 'bridge', 'Bridge', [], 'bridge', ['Bridge']),
  g('ground', 1, 'handstand-kickup', 'Handstand kick-up', ['forward-roll'], 'handstand', []),
  g('ground', 2, 'dive-roll', 'Dive roll', ['forward-roll'], 'forward-roll', ['Dive Roll']),
  g('ground', 3, 'back-roll-handstand', 'Back roll to handstand', ['backward-roll', 'handstand-kickup'], 'backward-roll', ['Backward Roll to Handstand']),
  g('ground', 3, 'macaco', 'Macaco', ['backward-roll', 'bridge'], 'back-walkover', ['Macaco'], { risk: 'medium' }),

  // ───────────── gymnastics · wheels
  g('wheel', 1, 'cartwheel', 'Cartwheel', ['forward-roll'], 'cartwheel', ['Cartwheel']),
  g('wheel', 2, 'round-off', 'Round-off', ['cartwheel'], 'round-off', ['Round-off']),
  g('wheel', 2, 'one-handed-cartwheel', 'One-handed cartwheel', ['cartwheel'], 'cartwheel', ['One-handed Cartwheel']),
  g('wheel', 4, 'aerial', 'Aerial', ['one-handed-cartwheel', 'round-off'], 'aerial', ['Aerial'], { risk: 'high' }),

  // ───────────── gymnastics · springs
  g('spring', 1, 'kip-up', 'Kip-up', ['backward-roll'], 'kip-up', ['Kip-up']),
  g('spring', 2, 'bridge-kickover', 'Bridge kickover', ['bridge'], 'bridge', ['Bridge Kickover']),
  g('spring', 3, 'headspring', 'Front headspring', ['dive-roll', 'bridge'], 'front-handspring', ['Front Headspring'], { risk: 'medium' }),
  g('spring', 3, 'no-hands-kip-up', 'No-hands kip-up', ['kip-up'], 'kip-up', ['No-hands Kip-up'], { risk: 'medium' }),
  g('spring', 3, 'back-walkover', 'Back walkover', ['bridge-kickover', 'handstand-kickup'], 'back-walkover', ['Back Walkover']),
  g('spring', 4, 'back-handspring', 'Back handspring', ['bridge-kickover', 'handstand-kickup'], 'back-handspring', ['Back Handspring'], { risk: 'high' }),
  g('spring', 4, 'front-handspring', 'Front handspring', ['handstand-kickup', 'dive-roll'], 'front-handspring', ['Front Handspring'], { risk: 'high' }),

  // ───────────── gymnastics · flips
  g('flip', 0, 'tuck-jump', 'Tuck jump & flip prep', [], 'tuck-jump', ['Flip Conditioning']),
  g('flip', 3, 'backflip', 'Backflip', ['tuck-jump', 'backward-roll', 'safe-falling'], 'backflip', ['Backflip', 'Flip off a Ledge'], { risk: 'high', aka: ['Back tuck'] }),
  g('flip', 3, 'side-flip', 'Side flip', ['tuck-jump', 'cartwheel', 'safe-falling'], 'side-flip', ['Side Flip', 'Side Tuck'], { risk: 'high' }),
  g('flip', 3, 'front-flip', 'Front flip', ['tuck-jump', 'dive-roll', 'safe-falling'], 'front-flip', ['Front Flip'], { risk: 'high', aka: ['Front tuck'] }),
  g('flip', 4, 'flash-kick', 'Flash kick', ['backflip'], 'backflip', ['Flash Kick'], { risk: 'high' }),
  g('flip', 4, 'round-off-backflip', 'Round-off backflip', ['round-off', 'backflip'], 'backflip', ['Round-off Backflip'], { risk: 'high' }),
  g('flip', 4, 'cheat-gainer', 'Cheat gainer', ['backflip'], 'backflip', ['Cheat Gainer'], { risk: 'high' }),
  g('flip', 4, 'webster', 'Webster', ['front-flip'], 'front-flip', ['Webster'], { risk: 'high' }),
  g('flip', 5, 'cody', 'Cody', ['backflip'], 'backflip', ['Cody'], { risk: 'high' }),
  g('flip', 5, 'hack-flip', 'Hack flip', ['backflip'], 'backflip', ['Hack Flip'], { risk: 'high' }),
  g('flip', 6, 'double-backflip', 'Double backflip', ['round-off-backflip'], 'double-backflip', ['Double Backflip'], { risk: 'high' }),

  // ───────────── gymnastics · twists
  g('twist', 1, 'spin-360', '360 jump turn', ['tuck-jump'], 'tuck-jump', []),
  g('twist', 4, 'arabian', 'Arabian', ['backflip', 'front-flip', 'spin-360'], 'front-flip', ['Arabian', 'Front Half'], { risk: 'high' }),
  g('twist', 4, 'b-twist', 'B-twist', ['cartwheel', 'spin-360'], 'aerial', ['B-Twist'], { risk: 'high', aka: ['Butterfly twist'] }),
  g('twist', 5, 'a-twist', 'A-twist', ['aerial', 'spin-360'], 'aerial', ['A-Twist'], { risk: 'high', aka: ['Front twist flip'] }),
  g('twist', 5, 'back-full', 'Back full', ['backflip', 'spin-360'], 'backflip', ['Back Full'], { risk: 'high' }),
  g('twist', 5, 'cart-full', 'Cart full', ['side-flip', 'spin-360'], 'aerial', ['Cart Full'], { risk: 'high' }),
  g('twist', 5, 'corkscrew', 'Corkscrew', ['cheat-gainer', 'spin-360'], 'backflip', ['Corkscrew'], { risk: 'high', aka: ['Cork'] }),
  g('twist', 5, 'front-full', 'Front full', ['arabian'], 'front-flip', ['Front Full'], { risk: 'high' }),
  g('twist', 6, 'h-twist', 'H-twist', ['b-twist'], 'aerial', ['H-Twist'], { risk: 'high' }),
  g('twist', 6, 'standing-full', 'Standing full', ['back-full'], 'backflip', ['Standing Full'], { risk: 'high' }),

  // ───────────── gymnastics · walls
  g('wall', 2, 'wall-spin', 'Wall spin', ['spin-360', 'cartwheel'], 'cartwheel', ['Wall Spin'], { risk: 'medium' }),
  g('wall', 3, 'wall-flip', 'Wall flip', ['backward-roll', 'tuck-jump'], 'wall-flip', ['Wall Flip'], { risk: 'high' }),
  g('wall', 4, 'palm-flip', 'Palm flip', ['wall-flip'], 'wall-flip', ['Palm Flip'], { risk: 'high' }),

  // ───────────── gymnastics · flexibility
  g('flex', 0, 'pike-stretch', 'Pike stretch', [], 'pike-fold', ['Pike Flexibility']),
  g('flex', 2, 'front-split', 'Front split', ['pike-stretch'], 'split', ['Front Split']),
  g('flex', 3, 'middle-split', 'Middle split', ['pike-stretch'], 'split', ['Middle Split', 'Pancake']),
];
