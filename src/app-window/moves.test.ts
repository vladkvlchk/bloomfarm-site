import assert from "node:assert/strict";
import { test } from "node:test";
import { candles, eth } from "./demo.ts";
import { MOVES } from "./moves.ts";

const prices = MOVES.map((move) => eth.last + move);
const top = Math.max(...prices);
const bottom = Math.min(...prices);

test("the live price starts and ends where the day ended", () => {
  assert.equal(MOVES[0], 0);
  assert.ok(Math.abs(MOVES[MOVES.length - 1]) < 1);
});

test("the live price stays inside the newest candle", () => {
  const newest = candles[candles.length - 1];
  assert.ok(top <= newest.high && bottom >= newest.low, `${bottom} to ${top}, candle ${newest.low} to ${newest.high}`);
});

test("the live price touches no order, so the ladder keeps its order and the grid has nothing to do", () => {
  for (const line of [...eth.levels, eth.takeProfit!, eth.stopLoss!]) {
    assert.equal(Math.sign(line - bottom), Math.sign(line - top), `the price crosses ${line}`);
  }
});

test("the open PnL never changes its sign, so its color stays right", () => {
  assert.ok(bottom > eth.average!);
});
