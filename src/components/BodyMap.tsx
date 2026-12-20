import { MUSCLES } from '../data/muscles';
import type { MuscleId } from '../data/types';
import './BodyMap.css';

/** Low-poly front (x 0–200) and back (x 220–420) figures. Each polygon is one muscle region. */
const REGIONS: Record<string, string> = {
  // ---- front ----
  'neck-f': '92,56 108,56 110,70 90,70',
  'utrap-f-l': '90,64 72,74 90,74',
  'utrap-f-r': '110,64 128,74 110,74',
  'fdelt-l': '72,74 86,76 84,98 66,100',
  'fdelt-r': '128,74 114,76 116,98 134,100',
  'sdelt-l': '64,80 72,74 66,100 58,104',
  'sdelt-r': '136,80 128,74 134,100 142,104',
  'pec-l': '86,76 99,80 99,110 80,108 84,92',
  'pec-r': '114,76 101,80 101,110 120,108 116,92',
  'serratus-l': '78,106 84,110 82,128 76,122',
  'serratus-r': '122,106 116,110 118,128 124,122',
  'biceps-l': '58,106 68,104 66,148 56,146',
  'biceps-r': '142,106 132,104 134,148 144,146',
  'forearm-f-l': '55,150 66,151 62,200 52,198',
  'forearm-f-r': '145,150 134,151 138,200 148,198',
  abs: '89,113 111,113 109,178 91,178',
  'obl-l': '80,112 88,114 90,176 81,168 77,138',
  'obl-r': '120,112 112,114 110,176 119,168 123,138',
  'hipflex-l': '84,182 98,188 95,206 86,200',
  'hipflex-r': '116,182 102,188 105,206 114,200',
  'add-l': '95,208 99,208 99,252 91,246',
  'add-r': '105,208 101,208 101,252 109,246',
  'quad-l': '78,196 93,206 95,282 82,288 74,240',
  'quad-r': '122,196 107,206 105,282 118,288 126,240',
  'tib-l': '82,300 92,300 90,370 84,370',
  'tib-r': '118,300 108,300 110,370 116,370',
  // ---- back ----
  'neck-b': '312,52 328,52 326,64 314,64',
  'utrap-b': '300,64 320,62 340,64 354,78 320,94 286,78',
  'rdelt-l': '276,80 290,78 292,100 278,104',
  'rdelt-r': '364,80 350,78 348,100 362,104',
  'cuff-l': '292,90 305,95 303,114 290,110',
  'cuff-r': '348,90 335,95 337,114 350,110',
  'rhomb-l': '306,86 317,92 315,114 305,108',
  'rhomb-r': '334,86 323,92 325,114 335,108',
  ltrap: '306,98 334,98 320,138',
  'lat-l': '288,112 305,118 316,150 306,170 289,150',
  'lat-r': '352,112 335,118 324,150 334,170 351,150',
  'triceps-l': '276,106 288,104 286,148 276,148',
  'triceps-r': '364,106 352,104 354,148 364,148',
  'forearm-b-l': '274,150 286,151 282,200 272,198',
  'forearm-b-r': '366,150 354,151 358,200 368,198',
  lowback: '306,152 334,152 332,186 308,186',
  'glute-l': '297,188 319,190 319,228 299,230 291,210',
  'glute-r': '343,188 321,190 321,228 341,230 349,210',
  'ham-l': '292,234 318,234 316,290 298,292',
  'ham-r': '348,234 322,234 324,290 342,292',
  'calf-l': '297,300 315,300 313,352 300,354',
  'calf-r': '343,300 325,300 327,352 340,354',
};

const OUTLINE_FRONT =
  'M100 12 C114 12 120 24 119 38 C118 50 112 56 108 58 L110 64 L130 72 L142 80 L150 150 L150 200 L146 206 L140 200 L134 150 L126 120 L124 176 L128 200 L126 290 L120 376 L118 392 L104 392 L104 300 L100 252 L96 300 L96 392 L82 392 L80 376 L74 290 L72 200 L76 176 L74 120 L66 150 L60 200 L54 206 L50 200 L50 150 L58 80 L70 72 L90 64 L92 58 C88 56 82 50 81 38 C80 24 86 12 100 12 Z';

interface Props {
  primary: MuscleId[];
  secondary?: MuscleId[];
  /** highlight one muscle (e.g. on hover in a list) */
  focus?: MuscleId | null;
  compact?: boolean;
}

export function BodyMap({ primary, secondary = [], focus = null, compact = false }: Props) {
  const state = new Map<string, 'primary' | 'secondary' | 'focus'>();
  for (const m of secondary) for (const r of MUSCLES[m]?.regions ?? []) state.set(r, 'secondary');
  for (const m of primary) for (const r of MUSCLES[m]?.regions ?? []) state.set(r, 'primary');
  if (focus) for (const r of MUSCLES[focus]?.regions ?? []) state.set(r, 'focus');

  const label = [
    primary.length ? `Main: ${primary.map((m) => MUSCLES[m]?.name ?? m).join(', ')}` : '',
    secondary.length ? `Support: ${secondary.map((m) => MUSCLES[m]?.name ?? m).join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <svg
      className={`bodymap${compact ? ' bodymap--compact' : ''}`}
      viewBox="40 0 340 400"
      role="img"
      aria-label={label || 'Muscle map'}
    >
      <defs>
        <filter id="bm-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path className="bodymap__outline" d={OUTLINE_FRONT} />
      <path className="bodymap__outline" d={OUTLINE_FRONT} transform="translate(220 0)" />
      {Object.entries(REGIONS).map(([id, pts]) => {
        const s = state.get(id);
        return (
          <polygon
            key={id}
            points={pts}
            className={`bodymap__m${s ? ` is-${s}` : ''}`}
            filter={s === 'primary' || s === 'focus' ? 'url(#bm-glow)' : undefined}
          />
        );
      })}
      {!compact && (
        <g className="bodymap__labels" aria-hidden="true">
          <text x="100" y="398">
            front
          </text>
          <text x="320" y="398">
            back
          </text>
        </g>
      )}
    </svg>
  );
}
