import { CANDLES, eth, LEVERAGE, TICKS } from "../app-window/demo.ts";

/** The day of the ETH grid in the app window, candle by candle: the price against its start, and what the grid did. */
export type Moment = { change: number; closed: number; volume: number };

const events = eth.cycles.flatMap((cycle) => [
  ...cycle.fills.map((fill) => ({ at: fill.at, volume: eth.slice, closes: 0 })),
  ...(cycle.end ? [{ at: cycle.end.at, volume: eth.slice * cycle.fills.length, closes: 1 }] : []),
]);

export const DAY: Moment[] = Array.from({ length: CANDLES + 1 }, (_, i) => {
  const tick = i * TICKS;
  const past = events.filter((event) => event.at <= tick);
  return {
    change: +((eth.prices[tick] / eth.prices[0] - 1) * 100).toFixed(2),
    closed: past.reduce((sum, event) => sum + event.closes, 0),
    volume: Math.round(past.reduce((sum, event) => sum + event.volume, 0)),
  };
});

/** Minutes from the first moment to the next one, and the clock at the first one: the same as on the app's chart. */
export const STEP = 5;
export const START = 7 * 60 + 30;

export const MARGIN = eth.margin;
export { LEVERAGE };
