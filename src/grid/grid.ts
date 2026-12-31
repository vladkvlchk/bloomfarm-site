/**
 * A simplified grid for the page: equal size on every level, one take-profit and one stop-loss for the whole
 * position, no fees. It explains how a cycle works; it is not the Bloomfarm engine.
 */

export type Side = "long" | "short";

/** `step`, `takeProfit` and `stopLoss` are percents of the price. */
export type Settings = {
  side: Side;
  levels: number;
  step: number;
  takeProfit: number;
  stopLoss: number;
};

/** The grid the page explains: the field starts with it, and the cycle below the field takes it step by step. */
export const EXAMPLE: Settings = { side: "long", levels: 5, step: 0.4, takeProfit: 0.5, stopLoss: 2 };

/** `at` is a tick with a fraction, so a mark drawn there sits exactly on the price line. */
export type Fill = { level: number; at: number; price: number };

export type Cycle = {
  /** The tick the levels were placed at, and the price they were placed from. */
  from: number;
  start: number;
  fills: Fill[];
  end: { at: number; price: number; by: "take-profit" | "stop-loss" } | null;
};

/** +1 for a long, -1 for a short: the way the price has to go for the grid to earn. */
const way = (side: Side) => (side === "long" ? 1 : -1);

export const levelPrice = (cycle: Cycle, settings: Settings, level: number) =>
  cycle.start * (1 - (way(settings.side) * level * settings.step) / 100);

export const averageEntry = (cycle: Cycle) =>
  cycle.fills.reduce((sum, fill) => sum + fill.price, 0) / cycle.fills.length;

export const takeProfitPrice = (cycle: Cycle, settings: Settings) =>
  averageEntry(cycle) * (1 + (way(settings.side) * settings.takeProfit) / 100);

export const stopLossPrice = (cycle: Cycle, settings: Settings) =>
  averageEntry(cycle) * (1 - (way(settings.side) * settings.stopLoss) / 100);

const open = (from: number, start: number): Cycle => ({ from, start, fills: [], end: null });

/** Moves the grid through one tick: the price goes in a straight line from `a` at `tick` to `b` at `tick + 1`. */
export function advance(cycles: Cycle[], settings: Settings, tick: number, a: number, b: number) {
  const cycle = cycles[cycles.length - 1];
  const dir = way(settings.side);
  const reached = (price: number) => tick + (price - a) / (b - a);

  const close = (price: number, by: "take-profit" | "stop-loss") => {
    cycle.end = { at: reached(price), price, by };
    cycles.push(open(tick + 1, b));
  };

  if ((b - a) * dir < 0) {
    // Against the grid: levels fill one by one, and the stop waits behind them.
    while (true) {
      const level = cycle.fills.length + 1;
      const next = level <= settings.levels ? levelPrice(cycle, settings, level) : null;
      const stop = cycle.fills.length > 0 ? stopLossPrice(cycle, settings) : null;
      const stopFirst = stop !== null && (next === null || (stop - next) * dir >= 0);
      const target = stopFirst ? stop : next;
      if (target === null || (target - b) * dir < 0) return;
      if (stopFirst) return close(target, "stop-loss");
      cycle.fills.push({ level, at: reached(target), price: target });
    }
  }

  if (cycle.fills.length > 0) {
    const target = takeProfitPrice(cycle, settings);
    if (b !== a && (b - target) * dir >= 0) close(target, "take-profit");
  } else if ((b / cycle.start - 1) * dir * 100 >= settings.step) {
    // Nothing filled and the price left: the levels follow it.
    cycle.from = tick + 1;
    cycle.start = b;
  }
}

/** The whole history at once, as a backtest does it. The last cycle is the open one. */
export function run(prices: ArrayLike<number>, settings: Settings): Cycle[] {
  const cycles = [open(0, prices[0])];
  for (let tick = 0; tick + 1 < prices.length; tick++) {
    advance(cycles, settings, tick, prices[tick], prices[tick + 1]);
  }
  return cycles;
}
