import type { CSSProperties } from "react";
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

/** The lowest point of the price: the second plate stops there. */
const LOWEST = fallen.from;

/**
 * The three moments of one cycle, on one price. A plate starts where the one before it ended: the price goes on from
 * `from` to `until`, and `filled` levels are filled by then.
 */
const STEPS = [
  { from: 0, until: PLACED, filled: 0 },
  { from: PLACED, until: LOWEST, filled: fills.length },
  { from: LOWEST, until: LENGTH, filled: fills.length },
];

/** When a part of the drawing plays, in ticks of the price. */
const at = (from: number, to = from) => ({ "--from": +from.toFixed(1), "--to": +to.toFixed(1) }) as CSSProperties;

function Plate({ step }: { step: number }) {
  const { from, until, filled } = STEPS[step];
  const [first, second, third] = [step === 0, step === 1, step === 2];
  const target = y(takeProfits[takeProfits.length - 1]);
  return (
    <svg
      className={s.plate}
      style={{ "--start": from } as CSSProperties}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      data-plate
      data-draw=""
    >
      {levels.map((price, i) => {
        const line = `M${x(PLACED)} ${y(price)}H`;
        const placed = first ? at(PLACED + i * 8, PLACED + i * 8 + 45) : undefined;
        return (
          <g key={price}>
            {i < filled ? (
              <>
                <path
                  className={`${s.filled} ${second ? s.comes : ""}`}
                  style={at(fills[i].at)}
                  d={line + x(fills[i].at)}
                />
                {second && <path className={`${s.waiting} ${s.goes}`} style={at(fills[i].at)} d={line + W} />}
              </>
            ) : (
              <path className={`${s.waiting} ${first ? s.drawn : ""}`} style={placed} d={line + W} />
            )}
            <text
              className={first ? s.comes : undefined}
              style={placed}
              x={x(PLACED) - 9}
              y={y(price) + 4}
              textAnchor="end"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      {second && (
        <>
          <path className={`${s.profit} ${s.drawn}`} style={at(fills[0].at, until)} d={takeProfitLine(until)} />
          <path className={`${s.profit} ${s.drawn}`} style={at(until, until + 30)} d={`M${x(until)} ${target}H${W}`} />
        </>
      )}
      {third && (
        <>
          <path className={s.profit} d={takeProfitLine(end.at)} />
          <path
            className={`${s.fall} ${s.drawn}`}
            style={at(from, from + stop.at - fallen.from)}
            d={polyline(fallen.from, fallen.prices.slice(0, Math.ceil(stop.at) - fallen.from))}
          />
          <g className={s.comes} style={at(from + stop.at - fallen.from)}>
            <circle className={s.stop} cx={x(stop.at)} cy={y(stop.price)} r="5" />
            <text x={x(stop.at) - 13} y={y(stop.price) + 5} textAnchor="end">
              Stop-loss
            </text>
          </g>
        </>
      )}
      {from > 0 && <path className={s.price} d={polyline(0, prices.slice(0, from + 1))} />}
      <path
        className={`${s.price} ${s.drawn}`}
        style={at(from, until)}
        d={polyline(from, prices.slice(from, until + 1))}
      />
      {first && <circle className={`${s.now} ${s.pops}`} style={at(until)} cx={x(PLACED)} cy={y(closed.start)} r="5" />}
      {fills.slice(0, filled).map((fill) => (
        <circle
          key={fill.level}
          className={`${s.fill} ${second ? s.pops : ""}`}
          style={at(fill.at)}
          cx={x(fill.at)}
          cy={y(fill.price)}
          r="5"
        />
      ))}
      {second && (
        <text className={`${s.strong} ${s.comes}`} style={at(until + 25)} x={x(until) + 8} y={target - 10}>
          Take-profit
        </text>
      )}
      {third && (
        <g className={s.blooms} style={at(end.at)}>
          <g transform={`translate(${x(end.at) - 15} ${y(end.price) - 15}) scale(${30 / SIZE})`}>
            <circle className={s.hole} cx={HOLE.x} cy={HOLE.y} r={HOLE.r + 20} />
            <path className={s.flower} d={MARK} />
          </g>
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
        <p data-rise="1">The grid repeats these three steps by itself until you stop it.</p>
      </div>
      <ol className={s.steps} data-pile>
        {TEXTS.map(({ name, text }, i) => (
          <li key={name}>
            <Plate step={i} />
            <h3 data-rise={i}>
              {i + 1}. {name}
            </h3>
            <p data-rise={i + 1}>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
