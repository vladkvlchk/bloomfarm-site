import { averageEntry, levelPrice, run, type Settings, stopLossPrice, takeProfitPrice } from "../grid/grid.ts";
import { Price } from "../grid/price.ts";

/**
 * What the drawn app window shows: paper grids on a made-up price. Every number comes out of one run of the grid, so
 * the chart, the ladder and the table agree with each other.
 */

/** Ticks of the random price in one candle, and candles on the chart. */
export const TICKS = 16;
export const CANDLES = 92;

type Market = { symbol: string; seed: number; price: number; digits: number; settings: Settings; margin: number };

export const LEVERAGE = 3;

export function play(market: Market) {
  const { settings, margin } = market;
  const ticks = new Price(market.seed).slice(TICKS * CANDLES + 1);
  // the last price is the round one, the rest follows from it
  const unit = market.price / ticks[ticks.length - 1];
  const prices = ticks.map((tick) => tick * unit);
  const cycles = run(prices, settings);
  const open = cycles[cycles.length - 1];
  const last = prices[prices.length - 1];
  const dir = settings.side === "long" ? 1 : -1;
  /** Dollars on one level: the margin times the leverage, split evenly. */
  const slice = (margin * LEVERAGE) / settings.levels;
  const closed = cycles.filter((cycle) => cycle.end);
  const average = open.fills.length > 0 ? averageEntry(open) : null;
  const profit = (cycle: (typeof cycles)[number], price: number) =>
    cycle.fills.reduce((sum, fill) => sum + dir * slice * (price / fill.price - 1), 0);
  return {
    ...market,
    prices,
    cycles,
    open,
    last,
    slice,
    average,
    levels: Array.from({ length: settings.levels }, (_, i) => levelPrice(open, settings, i + 1)),
    takeProfit: average && takeProfitPrice(open, settings),
    stopLoss: average && stopLossPrice(open, settings),
    closed: closed.length,
    stopped: closed.filter((cycle) => cycle.end!.by === "stop-loss").length,
    volume: cycles.reduce((sum, cycle) => sum + cycle.fills.length * slice * (cycle.end ? 2 : 1), 0),
    realized: closed.reduce((sum, cycle) => sum + profit(cycle, cycle.end!.price), 0),
    unrealized: profit(open, last),
  };
}

export type Played = ReturnType<typeof play>;

/** A long grid in a market that goes nowhere, and a short grid in one that slips. */
export const eth = play({
  symbol: "ETH",
  seed: 1918,
  price: 3412.6,
  digits: 1,
  settings: { side: "long", levels: 10, step: 0.25, takeProfit: 0.4, stopLoss: 2 },
  margin: 300,
});

export const btc = play({
  symbol: "BTC",
  seed: 4498,
  price: 96840,
  digits: 0,
  settings: { side: "short", levels: 8, step: 0.25, takeProfit: 0.4, stopLoss: 2 },
  margin: 300,
});

export const candles = Array.from({ length: CANDLES }, (_, i) => {
  const part = eth.prices.slice(i * TICKS, (i + 1) * TICKS + 1);
  return { open: part[0], close: part[part.length - 1], high: Math.max(...part), low: Math.min(...part) };
});
