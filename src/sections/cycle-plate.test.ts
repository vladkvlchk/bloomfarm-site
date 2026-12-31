import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLE } from "../grid/grid.ts";
import { closed, LENGTH, PLACED, stopped, takeProfits } from "./cycle-plate.ts";

// The captions promise this. The price is drawn by hand, so a change to it can break the promise.

test("the price fills three levels and closes at the take-profit, inside the picture", () => {
  assert.equal(closed.from, PLACED);
  assert.equal(closed.fills.length, 3);
  assert.equal(closed.end?.by, "take-profit");
  assert.ok(closed.end!.at < LENGTH);
});

test("every fill moves the take-profit closer", () => {
  assert.deepEqual(
    takeProfits,
    [...takeProfits].sort((a, b) => b - a),
  );
});

test("the other price falls through every level to the stop-loss", () => {
  assert.equal(stopped.fills.length, EXAMPLE.levels);
  assert.equal(stopped.end?.by, "stop-loss");
});
