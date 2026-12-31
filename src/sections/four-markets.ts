import ridge from "../../art/ridge.json" with { type: "json" };
import { run, type Settings } from "../grid/grid.ts";

/** The hill's top line is a price. Blender shapes the hill from the same points (art/farm.py). */
export const RIDGE = ridge as [at: number, price: number][];

/** The price at `at`, 0 to 1 across the picture. */
export function ridgeAt(at: number) {
  const next = Math.max(
    1,
    RIDGE.findIndex(([x]) => x >= at),
  );
  const [x0, y0] = RIDGE[next - 1];
  const [x1, y1] = RIDGE[next];
  return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
}

export type Trade = { at: number; opens: boolean };

/** The name of one trade on the line. Buys are named below the line and sells above it, where there is room. */
export type Name = { text: "Buy" | "Sell"; at: number; place: "above" | "below" | "right" };

const TICKS = 600;

/** The trades of a grid on one part of the hill, and what each closed cycle ended with. */
export function farm(from: number, to: number, settings: Settings) {
  const place = (tick: number) => from + ((to - from) * tick) / TICKS;
  const prices = Array.from({ length: TICKS + 1 }, (_, tick) => 100 + 10 * ridgeAt(place(tick)));
  const cycles = run(prices, settings).filter((cycle) => cycle.end);
  return {
    ends: cycles.map((cycle) => cycle.end!.by),
    trades: cycles.flatMap((cycle): Trade[] => [
      ...cycle.fills.map((fill) => ({ at: place(fill.at), opens: true })),
      { at: place(cycle.end!.at), opens: false },
    ]),
  };
}

const GRID = { levels: 2, step: 0.2, takeProfit: 0.4, stopLoss: 2 };

export const long = farm(0.25, 0.504, { ...GRID, side: "long" });
export const short = farm(0.504, 0.735, { ...GRID, side: "short" });

const named = (trades: Trade[], opens: "Buy" | "Sell"): Name[] =>
  [true, false].map((first) => {
    const text = first === (opens === "Buy") ? "Buy" : "Sell";
    return { text, at: trades.find((trade) => trade.opens === first)!.at, place: text === "Buy" ? "below" : "above" };
  });

/** The four answers, from the left of the hill to the right. A grid is the tool for the two in the middle. */
export const MARKETS: { view: string; tool: string; why: string; trades: Trade[]; names: Name[] }[] = [
  {
    view: "It goes up fast",
    tool: "Hold it",
    why: "Buy and wait. A grid takes small profits, so it sells a strong rise too early.",
    trades: [{ at: 0.022, opens: true }],
    names: [{ text: "Buy", at: 0.022, place: "above" }],
  },
  {
    view: "Sideways, or slowly up",
    tool: "Bloomfarm long",
    why: "The grid buys every dip and sells the bounce, again and again.",
    trades: long.trades,
    names: named(long.trades, "Buy"),
  },
  {
    view: "Sideways, or slowly down",
    tool: "Bloomfarm short",
    why: "The grid sells every bounce and buys it back lower.",
    trades: short.trades,
    names: named(short.trades, "Sell"),
  },
  {
    view: "It goes down fast",
    tool: "Sell it",
    why: "Get out and wait. A long grid buys all the way down, until its stop-loss.",
    trades: [{ at: 0.766, opens: true }],
    names: [{ text: "Sell", at: 0.766, place: "right" }],
  },
];
