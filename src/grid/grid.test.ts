import assert from "node:assert/strict";
import { test } from "node:test";
import { averageEntry, type Cycle, EXAMPLE, run, type Settings, stopLossPrice, takeProfitPrice } from "./grid.ts";
import { Price } from "./price.ts";

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

const long: Settings = { side: "long", levels: 3, step: 1, takeProfit: 1, stopLoss: 5 };

test("a long grid fills on the way down and closes at the take-profit", () => {
  const [cycle, next] = run([100, 98.5, 97.5, 100], long);
  assert.deepEqual(
    cycle.fills.map((fill) => [fill.level, fill.price]),
    [
      [1, 99],
      [2, 98],
    ],
  );
  assert.equal(cycle.end?.by, "take-profit");
  near(cycle.end!.price, 98.5 * 1.01);
  assert.deepEqual(next, { from: 3, start: 100, fills: [], end: null });
});

test("a short grid fills on the way up", () => {
  const [cycle] = run([100, 101.5, 102.5, 100], { ...long, side: "short" });
  assert.deepEqual(
    cycle.fills.map((fill) => [fill.level, fill.price]),
    [
      [1, 101],
      [2, 102],
    ],
  );
  assert.equal(cycle.end?.by, "take-profit");
  near(cycle.end!.price, 101.5 * 0.99);
});

test("one fast tick fills every level it crosses, then reaches the stop-loss", () => {
  const [cycle] = run([100, 90], long);
  assert.deepEqual(
    cycle.fills.map((fill) => fill.price),
    [99, 98, 97],
  );
  assert.equal(cycle.end?.by, "stop-loss");
  near(cycle.end!.price, 98 * 0.95);
});

test("levels beyond the stop-loss never fill", () => {
  const [cycle] = run([100, 90], { ...long, step: 2, stopLoss: 1 });
  assert.equal(cycle.fills.length, 1);
  near(cycle.end!.price, 98 * 0.99);
});

test("an empty grid follows a price that leaves it", () => {
  const [cycle] = run([100, 100.5, 101.2, 100.9], long);
  assert.deepEqual(cycle, { from: 2, start: 101.2, fills: [], end: null });
});

test("on a random price, every mark sits on the price line and every cycle ends by its rule", () => {
  let ended = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const prices = new Price(seed).slice(1500);
    const at = (tick: number) => {
      const whole = Math.min(Math.floor(tick), prices.length - 2);
      return prices[whole] + (prices[whole + 1] - prices[whole]) * (tick - whole);
    };
    for (const side of ["long", "short"] as const) {
      const settings: Settings = { ...EXAMPLE, side };
      const cycles = run(prices, settings);
      cycles.forEach((cycle: Cycle, i) => {
        assert.deepEqual(
          cycle.fills.map((fill) => fill.level),
          cycle.fills.map((_, n) => n + 1),
        );
        assert.ok(cycle.fills.length <= settings.levels);
        let last = cycle.from;
        for (const mark of [...cycle.fills, ...(cycle.end ? [cycle.end] : [])]) {
          assert.ok(mark.at >= last, "the marks of a cycle go forward in time");
          assert.ok(Math.abs(at(mark.at) - mark.price) < 1e-6, "the mark is on the price line");
          last = mark.at;
        }
        if (!cycle.end) return assert.equal(i, cycles.length - 1, "only the last cycle is open");
        ended++;
        const rule = cycle.end.by === "take-profit" ? takeProfitPrice : stopLossPrice;
        near(cycle.end.price, rule(cycle, settings));
        assert.equal(cycle.end.price > averageEntry(cycle), (cycle.end.by === "take-profit") === (side === "long"));
        assert.ok(cycles[i + 1].from >= cycle.end.at, "the next cycle starts after this one");
      });
    }
  }
  assert.ok(ended > 1000, `only ${ended} cycles ended`);
});

test("a seed always gives the same price", () => {
  const price = new Price(7);
  price.at(300);
  assert.deepEqual(price.slice(200), new Price(7).slice(200));
  assert.notDeepEqual(price.slice(200), new Price(8).slice(200));
});
