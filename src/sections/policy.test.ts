import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, LIMITS, REQUESTS } from "./policy.ts";

const answers = (realFunds: boolean) => REQUESTS.map(({ request }) => judge(request, { realFunds }).runs);

test("with real money closed, no live grid runs", () => {
  assert.deepEqual(answers(false), [true, false, false, false, true, false]);
});

test("with real money open, a live grid runs only inside every limit", () => {
  assert.deepEqual(answers(true), [true, true, false, false, true, false]);
  const live = { kind: "live", margin: LIMITS.maxGridMargin, leverage: LIMITS.maxLeverage, stopLoss: true } as const;
  assert.ok(judge(live, { realFunds: true }).runs);
  assert.equal(judge({ ...live, margin: 301 }, { realFunds: true }).why, "Margin is over 300");
  assert.equal(judge({ ...live, leverage: 4 }, { realFunds: true }).why, "Leverage is over 3");
  assert.equal(judge({ ...live, stopLoss: false }, { realFunds: true }).why, "A stop-loss is required");
});
