import assert from "node:assert/strict";
import { test } from "node:test";
import { btc, CANDLES, eth, LEVERAGE } from "../app-window/demo.ts";
import { DAY } from "./day.ts";

// The headline says that the price goes nowhere and the volume grows. The app window shows the same day.

test("the day ends with the numbers of the app window", () => {
  const last = DAY[DAY.length - 1];
  assert.equal(DAY.length, CANDLES + 1);
  assert.equal(last.closed, eth.closed);
  assert.equal(last.volume, Math.round(eth.volume));
});

test("the price goes nowhere, and the volume grows to many times the margin", () => {
  assert.ok(DAY.every((moment) => Math.abs(moment.change) < 1.5));
  assert.ok(Math.abs(DAY[DAY.length - 1].change) < 0.5);
  assert.deepEqual(
    DAY.map((moment) => moment.volume),
    DAY.map((moment) => moment.volume).sort((a, b) => a - b),
  );
  assert.ok(eth.volume > 15 * eth.margin);
});

test("the window shows two open grids that have not met their stop-loss", () => {
  for (const grid of [eth, btc]) {
    assert.ok(grid.open.fills.length > 0 && grid.open.fills.length < grid.settings.levels);
    assert.equal(grid.stopped, 0);
    assert.equal(grid.slice * grid.settings.levels, grid.margin * LEVERAGE);
  }
});
