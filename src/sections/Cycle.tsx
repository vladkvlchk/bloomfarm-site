import { HOLE, MARK, SIZE } from "../brand/flower";
import { EXAMPLE } from "../grid/grid";
import { closed, fallen, LENGTH, levels, PLACED, prices, stopped, takeProfits } from "./cycle-plate";
import s from "./Cycle.module.css";

const W = 432;
const H = 340;
const HIGH = 100.75;
const LOW = 96.55;

const x = (tick: number) => +((tick / LENGTH) * W).toFixed(1);
const y = (price: number) => +(((HIGH - price) / (HIGH - LOW)) * H).toFixed(1);

const polyline = (from: number, values: number[]) =>
  values.map((price, i) => `${i === 0 ? "M" : "L"}${x(from + i)} ${y(price)}`).join("");

const end = closed.end!;
const stop = stopped.end!;
const fills = closed.fills;

/** The take-profit line: it steps closer to the price after every fill. */
const takeProfitLine = (until: number) =>
  takeProfits
    .map((price, i) => {
      const next = fills[i + 1]?.at ?? until;
      return `${i === 0 ? `M${x(fills[0].at)} ${y(price)}` : `V${y(price)}`}H${x(next)}`;
    })
    .join("");

/** The three moments of one cycle, on one price: where the line has got to, and how many levels are filled by then. */
const STEPS = [
  { until: PLACED, filled: 0 },
  { until: 200, filled: fills.length },
  { until: LENGTH, filled: fills.length },
];

function Plate({ step }: { step: number }) {
  const { until, filled } = STEPS[step];
  const done = step === 2;
  return (
    <svg className={s.plate} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {levels.map((price, i) => (
        <g key={price}>
          <path
            className={i < filled ? s.filled : s.waiting}
            d={`M${x(PLACED)} ${y(price)}H${i < filled ? x(fills[i].at) : W}`}
          />
          <text x={x(PLACED) - 9} y={y(price) + 4} textAnchor="end">
            {i + 1}
          </text>
        </g>
      ))}
      {filled > 0 && <path className={s.profit} d={takeProfitLine(done ? end.at : W)} />}
      {done && (
        <>
          <path
            className={s.fall}
            d={polyline(fallen.from, fallen.prices.slice(0, Math.ceil(stop.at) - fallen.from))}
          />
          <circle className={s.stop} cx={x(stop.at)} cy={y(stop.price)} r="5" />
          <text x={x(stop.at) - 13} y={y(stop.price) + 5} textAnchor="end">
            Stop-loss
          </text>
        </>
      )}
      <path className={s.price} d={polyline(0, prices.slice(0, until + 1))} />
      {filled === 0 && <circle className={s.now} cx={x(PLACED)} cy={y(closed.start)} r="5" />}
      {fills.slice(0, filled).map((fill) => (
        <circle key={fill.level} className={s.fill} cx={x(fill.at)} cy={y(fill.price)} r="5" />
      ))}
      {step === 1 && (
        <text className={s.strong} x={x(until) + 8} y={y(takeProfits[takeProfits.length - 1]) - 10}>
          Take-profit
        </text>
      )}
      {done && (
        <g transform={`translate(${x(end.at) - 15} ${y(end.price) - 15}) scale(${30 / SIZE})`}>
          <circle className={s.hole} cx={HOLE.x} cy={HOLE.y} r={HOLE.r + 20} />
          <path className={s.flower} d={MARK} />
        </g>
      )}
    </svg>
  );
}

const TEXTS = [
  {
    name: "Place",
    text: "You set the levels and the step between them. A long grid waits below the price, a short grid above it.",
  },
  {
    name: "Fill",
    text: "Each level that the price reaches adds one part to the position. The average gets better, so the take-profit comes closer.",
  },
  {
    name: "Close",
    text: `The take-profit closes everything, and a new cycle starts. If the price goes through all ${EXAMPLE.levels} levels and further, the stop-loss closes at a loss.`,
  },
];

export function Cycle() {
  return (
    <section className="wrap section" id="how">
      <div className="head">
        <h2>How one cycle of a grid works</h2>
        <p>The grid repeats these three steps by itself until you stop it.</p>
      </div>
      <ol className={s.steps}>
        {TEXTS.map(({ name, text }, i) => (
          <li key={name}>
            <Plate step={i} />
            <h3>
              {i + 1}. {name}
            </h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
