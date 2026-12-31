import assert from "node:assert/strict";
import { test } from "node:test";
import { long, MARKETS, RIDGE, ridgeAt, short } from "./four-markets.ts";

// The section says that a grid earns on the rolling top of the hill, on both of its sides.

test("both grids close every cycle at the take-profit", () => {
  assert.ok(long.ends.length >= 3 && short.ends.length >= 3);
  assert.deepEqual(new Set([...long.ends, ...short.ends]), new Set(["take-profit"]));
});

test("every trade stands in the quarter of the hill that belongs to its answer", () => {
  MARKETS.forEach(({ trades, names }, i) => {
    for (const { at } of [...trades, ...names])
      assert.ok(at >= i / 4 && at <= (i + 1) / 4 + 0.004, `${at} in part ${i}`);
  });
});

test("the price between two points of the ridge is on the straight line", () => {
  const [[x0, y0], [x1, y1]] = RIDGE.slice(3, 5);
  assert.ok(Math.abs(ridgeAt((x0 + x1) / 2) - (y0 + y1) / 2) < 1e-9);
});
