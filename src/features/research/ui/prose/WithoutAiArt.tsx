/**
 * The five drawings of "Yapay zekâyı çıkar", 168 × 126. Lilac is always the
 * AI's part and nothing else is lilac.
 *
 *   kept   what is there either way
 *   on     only with the AI part in place (what it made or moved)
 *   ai     the AI's part, the layer the reader pulls off
 *   bare   only without it
 */
import type { ReactNode } from "react";
import { useLocale } from "@/i18n/link";
import type { WorkId } from "../../model/withoutAi";
import { gameText } from "../../model/withoutAiText";

interface Art {
  kept?: ReactNode;
  on?: ReactNode;
  ai: ReactNode;
  bare?: ReactNode;
}

const INK = "var(--ink)";
const DIM = "var(--dim)";
const AI = "var(--lilac)";
const DARK = "var(--deep)";
const AMBER = "var(--amber)";
const CORAL = "var(--coral)";
const line = {
  fill: "none",
  stroke: INK,
  strokeWidth: 3,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

/** A pointing hand: cuff, thumb, index finger, three folded fingers. */
const hand = (fill: string) => (
  <>
    <path {...line} fill={fill} d="M22 47Q28 36 40 39Q44 42 40 47" />
    <path
      {...line}
      fill={fill}
      d="M18 47H60A6 6 0 0 1 60 59H43A5 5 0 0 1 43 69H41A5 5 0 0 1 41 79H37A4.5 4.5 0 0 1 37 88H18Z"
    />
    <path {...line} strokeWidth="2" d="M43 59H32 M41 69H32 M38 79H32" />
    <path {...line} fill={INK} d="M8 45H16V90H8Z" />
  </>
);

/** Two fingers that never quite touch: half the gap, half again, … */
const fingers = (fill: string) => (
  <>
    {hand(fill)}
    <g transform="matrix(-1 0 0 1 152 0)">{hand(fill)}</g>
    <path
      {...line}
      stroke={AMBER}
      d="M69 66V78 M76 66V78 M80 66V78 M83 66V78"
    />
  </>
);

/** A hand's pencil: the work is being done by a person. */
const pencil = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      {...line}
      stroke={DARK}
      strokeWidth="2"
      fill={AMBER}
      d="M8 -10L30 -32L38 -24L16 -2Z"
    />
    <path fill={INK} d="M0 6L8 -10L16 -2Z" />
  </g>
);

const letter = "M52 88L68 40H82L98 88H84L81 77H69L66 88Z M72 66H78L75 55Z";

/** What the phone's board says, one letter per flap. */
function BoardWord() {
  return [...gameText(useLocale()).board].map((c, i) => (
    <text key={i} x={58.5 + i * 19} y="30">
      {c}
    </text>
  ));
}

export const ART: Record<WorkId, Art> = {
  film: {
    ai: (
      <>
        <rect x="2" y="8" width="148" height="104" fill={AI} />
        <path
          stroke={DARK}
          strokeWidth="7"
          strokeDasharray="8 8"
          d="M8 16H146 M8 104H146"
        />
        <rect x="2" y="25" width="148" height="70" fill={DARK} />
        {fingers(AI)}
      </>
    ),
    bare: (
      <>
        <rect
          x="2"
          y="25"
          width="148"
          height="70"
          {...line}
          stroke={DIM}
          strokeDasharray="6 6"
        />
        {fingers("none")}
        {pencil(94, 104)}
      </>
    ),
  },
  phone: {
    kept: (
      <>
        {/* the mechanical board */}
        <rect x="44" y="6" width="106" height="36" {...line} fill={DARK} />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect
              x={50 + i * 19}
              y="12"
              width="17"
              height="24"
              fill="var(--line)"
            />
            <path stroke={DARK} strokeWidth="1.5" d={`M${50 + i * 19} 24h17`} />
          </g>
        ))}
        {/* the rotary phone */}
        <path {...line} fill={DARK} d="M22 78H74L88 116H8Z" />
        <path {...line} fill={INK} d="M6 62Q48 44 90 62V74H72V67H24V74H6Z" />
        <circle cx="48" cy="96" r="15" {...line} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <circle
            key={i}
            cx={(48 + 9.5 * Math.cos((i * Math.PI) / 3.5)).toFixed(1)}
            cy={(96 + 9.5 * Math.sin((i * Math.PI) / 3.5)).toFixed(1)}
            r="2"
            fill={AMBER}
          />
        ))}
        <path {...line} stroke={DIM} d="M86 108H104 M128 76V44" />
      </>
    ),
    ai: (
      <>
        {/* the agent on the line, and its answer on the board */}
        <path {...line} stroke={AI} d="M104 108H128V76" />
        <rect x="112" y="78" width="32" height="32" fill={AI} />
        <path
          stroke={AI}
          strokeWidth="3"
          d="M107 86h42 M107 94h42 M107 102h42 M120 73v42 M136 73v42"
        />
        <path
          fill={DARK}
          d="M120 88h5v6h-5z M131 88h5v6h-5z M120 100h16v3h-16z"
        />
        <g
          fill={AI}
          fontFamily="var(--mono)"
          fontWeight="600"
          fontSize="18"
          textAnchor="middle"
        >
          <BoardWord />
        </g>
      </>
    ),
    bare: <path {...line} stroke={CORAL} d="M104 102V114 M122 76H134" />,
  },
  site: {
    kept: (
      <>
        <rect x="2" y="8" width="148" height="104" {...line} fill={DARK} />
        <path {...line} d="M2 26H150" />
        <path fill={CORAL} d="M9 14h6v6H9z" />
        <path fill={AMBER} d="M20 14h6v6h-6z" />
        <path {...line} stroke={DIM} d="M12 40H34 M12 50H28 M12 100H60" />
      </>
    ),
    ai: (
      <>
        {/* the logo's letter, standing up as a solid thing */}
        <path fill={AI} opacity=".5" d="M68 40L86 30H100L116 78L98 88H52Z" />
        <path
          fill="none"
          stroke={AI}
          strokeWidth="2"
          d="M82 40L100 30 M98 88L116 78 M68 40L86 30H100L116 78"
        />
        <path fill={AI} fillRule="evenodd" d={letter} />
        <path fill={AI} opacity=".3" d="M52 92H98L128 80V86L102 100H56Z" />
      </>
    ),
    bare: (
      <>
        <path {...line} strokeWidth="2" fillRule="evenodd" d={letter} />
        <path
          {...line}
          strokeWidth="2"
          stroke={DIM}
          strokeDasharray="3 5"
          d="M68 40L86 30H100L116 78L98 88 M82 40L100 30"
        />
        {pencil(104, 92)}
      </>
    ),
  },
  robot: {
    kept: (
      <>
        {/* the easel, and the robot's base */}
        <path
          {...line}
          stroke={AMBER}
          d="M96 84L88 118 M136 84L144 118 M116 84V112"
        />
        <rect x="84" y="26" width="64" height="58" {...line} fill={DARK} />
        <path {...line} fill={DIM} d="M8 118V104H40V118Z" />
        <path {...line} stroke={DIM} d="M2 118H150" />
      </>
    ),
    on: (
      <>
        <path
          {...line}
          stroke={CORAL}
          d="M90 68H142 M102 74V40 M130 74V40 M90 54Q96 52 102 40Q116 70 130 40Q136 52 142 54"
        />
        <path {...line} strokeWidth="6" d="M24 104L20 66L56 48" />
        <circle cx="20" cy="66" r="6" fill={INK} />
        <path {...line} stroke={AMBER} strokeWidth="4" d="M56 48L78 58" />
        <path fill={CORAL} d="M76 53L88 62L74 64Z" />
      </>
    ),
    ai: (
      <>
        {/* what looks at the canvas and works out the next stroke */}
        <path fill={AI} opacity=".28" d="M56 22L84 28V82Z" />
        <rect x="22" y="6" width="36" height="30" fill={AI} />
        <path stroke={AI} strokeWidth="3" d="M40 36V52" />
        <rect x="30" y="13" width="22" height="14" fill={INK} />
        <rect x="43" y="16" width="8" height="8" fill={DARK} />
      </>
    ),
    bare: (
      <>
        <path {...line} strokeWidth="6" d="M24 104L30 74L56 98" />
        <circle cx="30" cy="74" r="6" fill={INK} />
        <path {...line} stroke={AMBER} strokeWidth="4" d="M52 113H70" />
        <path fill={CORAL} d="M70 108L82 113L70 117Z" />
      </>
    ),
  },
  seek: {
    kept: (
      <>
        {/* a room from above: walls with a doorway, boxes, a ramp */}
        <rect x="3" y="8" width="146" height="106" {...line} fill={DARK} />
        <path {...line} d="M88 8V44 M88 76V114" />
        <rect x="66" y="46" width="18" height="28" {...line} stroke={AMBER} />
        <path {...line} stroke={AMBER} d="M66 46L84 74 M84 46L66 74" />
        <path
          {...line}
          stroke={DIM}
          d="M112 90H140V106H112Z M121 90V106 M130 90V106"
        />
      </>
    ),
    ai: (
      <>
        <path fill={AI} opacity=".25" d="M126 52L90 30V80Z" />
        {[
          [24, 40, 1],
          [40, 82, 1],
          [130, 52, -1],
        ].map(([x = 0, y = 0, d = 1]) => (
          <g key={y}>
            {/* a small robot looking left or right, on two feet */}
            <path stroke={AI} strokeWidth="3" d={`M${x} ${y - 20}v8`} />
            <path fill={AI} d={`M${x - 3} ${y - 23}h6v6h-6z`} />
            <path
              fill={AI}
              d={`M${x - 12} ${y - 13}h24v22h-5v6h-5v-6h-4v6h-5v-6h-5z`}
            />
            <path
              fill={DARK}
              d={`M${x - 6 + d * 3} ${y - 7}h4v6h-4z M${x + 2 + d * 3} ${y - 7}h4v6h-4z`}
            />
          </g>
        ))}
      </>
    ),
  },
};
