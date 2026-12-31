import { CANDLES, candles, eth, TICKS } from "./demo";
import { price } from "./format";
import { AtLastPrice, LastPrice, NewestBody } from "./live";
import s from "./AppWindow.module.css";

/** The chart is drawn at the size it has in the window at 1440 by 880. */
const W = 808;
const H = 556;
const AXIS = 66;
const FOOT = 26;
const PLOT = { w: W - AXIS, h: H - FOOT };
const PAD = 30;

const lines = [...eth.levels, eth.takeProfit!, eth.stopLoss!];
const high = Math.max(...candles.map((c) => c.high), ...lines);
const low = Math.min(...candles.map((c) => c.low), ...lines);

/** The newest candle keeps some distance from the price axis, as on an exchange. */
const STEP = (PLOT.w - 46) / CANDLES;
const x = (candle: number) => +((candle + 0.5) * STEP).toFixed(1);
/** The height of one dollar. */
const DOLLAR = (PLOT.h - PAD * 1.9) / (high - low);
const y = (value: number) => +(PAD + (high - value) * DOLLAR).toFixed(1);

const WIDE = STEP * 0.68;

/** All candles but the newest: that one is alive. */
const bodies = (up: boolean) =>
  candles
    .slice(0, -1)
    .map((c, i) => ({ ...c, i }))
    .filter((c) => c.close >= c.open === up)
    .map((c) => {
      const top = y(Math.max(c.open, c.close));
      const tall = Math.max(1, y(Math.min(c.open, c.close)) - top);
      return (
        `M${x(c.i)} ${y(c.high)}V${y(c.low)}` +
        `M${(x(c.i) - WIDE / 2).toFixed(1)} ${top}h${WIDE.toFixed(1)}v${tall.toFixed(1)}h${(-WIDE).toFixed(1)}z`
      );
    })
    .join("");

const newest = candles[CANDLES - 1];

/** Round prices for the axis; a name that would touch a line's own tag is left out. */
const RUNG = 10;
const rungs = Array.from({ length: 24 }, (_, i) => Math.ceil(low / RUNG) * RUNG + i * RUNG).filter(
  (value) => y(value) > 14 && y(value) < PLOT.h - 8,
);
const free = (value: number) => [...lines, eth.last].every((line) => Math.abs(y(line) - y(value)) > 19);

const HOURS = Array.from({ length: 8 }, (_, i) => ({ at: 6 + i * 12, name: `${String(8 + i).padStart(2, "0")}:00` }));

const marks = eth.cycles.flatMap((cycle) => [
  ...cycle.fills.map((fill) => ({ at: fill.at, price: fill.price, kind: "entry" })),
  ...(cycle.end ? [{ at: cycle.end.at, price: cycle.end.price, kind: "exit" }] : []),
]);

/** Nothing to see: it gives the candles and the trades one width, so they run in together. */
const whole = <rect width={PLOT.w} height={PLOT.h} fill="none" stroke="none" />;

function Line({ value, name, kind }: { value: number; name: string; kind: string }) {
  return (
    <g data-kind={kind}>
      <path className={s.rule} d={`M0 ${y(value)}H${PLOT.w}`} />
      <text className={s.ruleName} x="10" y={y(value) - 5}>
        {name}
      </text>
      <rect className={s.tag} x={PLOT.w} y={y(value) - 9} width={AXIS} height="18" />
      <text className={s.tagText} x={PLOT.w + 7} y={y(value) + 4}>
        {price(value, eth.digits)}
      </text>
    </g>
  );
}

export function Chart() {
  const filled = eth.open.fills.length;
  return (
    <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path
        className={s.mesh}
        d={
          rungs.map((value) => `M0 ${y(value)}H${PLOT.w}`).join("") +
          HOURS.map((h) => `M${x(h.at)} 0V${PLOT.h}`).join("")
        }
      />
      {rungs.filter(free).map((value) => (
        <text key={value} className={s.axis} x={PLOT.w + 7} y={y(value) + 4}>
          {price(value, eth.digits)}
        </text>
      ))}
      {HOURS.map((hour) => (
        <text key={hour.name} className={s.axis} x={x(hour.at)} y={H - 8} textAnchor="middle">
          {hour.name}
        </text>
      ))}
      <g className={s.day}>
        {whole}
        <path className={s.up} d={bodies(true)} />
        <path className={s.down} d={bodies(false)} />
        <g className={s.down}>
          <path d={`M${x(CANDLES - 1)} ${y(newest.high)}V${y(newest.low)}`} />
          {/* half a pixel more on every side: the other candles have an outline */}
          <NewestBody
            className={s.glide}
            x={(x(CANDLES - 1) - WIDE / 2 - 0.5).toFixed(1)}
            y={y(newest.open) - 0.5}
            width={(WIDE + 1).toFixed(1)}
            tall={(newest.open - newest.close) * DOLLAR + 1}
            dollar={DOLLAR}
            stroke="none"
          />
        </g>
      </g>
      <Line value={eth.stopLoss!} name="Stop-loss" kind="stop" />
      {eth.levels.map((value, i) => (
        <Line key={value} value={value} name={String(i + 1)} kind={i < filled ? "filled" : "resting"} />
      ))}
      <Line value={eth.takeProfit!} name="Take-profit" kind="profit" />
      <g className={s.day}>
        {whole}
        {marks.map((mark) => (
          <circle
            key={mark.at}
            className={s.mark}
            data-kind={mark.kind}
            cx={((mark.at / TICKS) * STEP).toFixed(1)}
            cy={y(mark.price)}
            r={mark.kind === "exit" ? 4 : 3}
          />
        ))}
      </g>
      <g className={s.now}>
        <AtLastPrice className={s.glide} data-kind="last" dollar={DOLLAR}>
          <path className={s.rule} d={`M0 ${y(eth.last)}H${PLOT.w}`} />
          <rect className={s.tag} x={PLOT.w} y={y(eth.last) - 10} width={AXIS} height="20" />
          <text className={s.tagText} x={PLOT.w + 7} y={y(eth.last) + 4}>
            <LastPrice value={eth.last} digits={eth.digits} />
          </text>
        </AtLastPrice>
      </g>
    </svg>
  );
}
