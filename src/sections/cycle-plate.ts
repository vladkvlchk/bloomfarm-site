import { type Cycle, EXAMPLE, levelPrice, run, takeProfitPrice } from "../grid/grid.ts";

export const LENGTH = 300;
/** The tick the levels are placed at. */
export const PLACED = 58;

/** The price goes through these points: down through three levels, then up to the take-profit. */
const PATH: [tick: number, price: number][] = [
  [0, 99.9],
  [18, 100.14],
  [38, 99.92],
  [PLACED, 100],
  [78, 99.9],
  [92, 99.7],
  [104, 99.5],
  [120, 99.76],
  [132, 99.62],
  [150, 99.08],
  [164, 99.4],
  [176, 99.27],
  [190, 98.74],
  [200, 98.62],
  [214, 98.94],
  [224, 99.08],
  [234, 98.98],
  [252, 99.46],
  [262, 99.38],
  [276, 99.76],
  [288, 99.86],
  [LENGTH, 99.8],
];

/** The other way it can go: from the lowest point down through every level to the stop. */
const FALL: [tick: number, price: number][] = [
  [200, 98.62],
  [208, 98.48],
  [217, 98.12],
  [225, 98.2],
  [236, 97.6],
  [244, 97.72],
  [262, 96.6],
];

function walk(points: [tick: number, price: number][]): { from: number; prices: number[] } {
  const from = points[0][0];
  const prices: number[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [t0, p0] = points[i];
    const [t1, p1] = points[i + 1];
    for (let tick = t0; tick < t1; tick++) {
      const ease = (1 - Math.cos((Math.PI * (tick - t0)) / (t1 - t0))) / 2;
      const noise = 0.014 * Math.sin(tick * 0.83) + 0.01 * Math.sin(tick * 1.37);
      prices.push(p0 + (p1 - p0) * ease + noise);
    }
  }
  prices.push(points[points.length - 1][1]);
  return { from, prices };
}

const shift = (cycle: Cycle, by: number): Cycle => ({
  ...cycle,
  from: cycle.from + by,
  fills: cycle.fills.map((fill) => ({ ...fill, at: fill.at + by })),
  end: cycle.end && { ...cycle.end, at: cycle.end.at + by },
});

const line = walk(PATH);
const fall = walk(FALL);

export const prices = line.prices;
export const fallen = fall;

/** The grid run on both prices. */
export const closed = shift(run(prices.slice(PLACED), EXAMPLE)[0], PLACED);
export const stopped = shift(run([...prices.slice(PLACED, fall.from), ...fall.prices], EXAMPLE)[0], PLACED);

export const levels = Array.from({ length: EXAMPLE.levels }, (_, i) => levelPrice(closed, EXAMPLE, i + 1));

/** Where the take-profit stands after each fill. */
export const takeProfits = closed.fills.map((_, i) =>
  takeProfitPrice({ ...closed, fills: closed.fills.slice(0, i + 1) }, EXAMPLE),
);
