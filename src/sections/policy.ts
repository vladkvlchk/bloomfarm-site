/** The rules from the app's `agent-policy.json`, with its default limits. */
export type Policy = { realFunds: boolean };

export const LIMITS = { maxGridMargin: 300, maxTotalMargin: 300, maxLeverage: 3 };

type Request =
  | { kind: "no-money" | "always" | "window-only" }
  | { kind: "live"; margin: number; leverage: number; stopLoss: boolean };

export type Verdict = { runs: boolean; why: string };

export function judge(request: Request, policy: Policy): Verdict {
  if (request.kind === "live") {
    if (!policy.realFunds) return { runs: false, why: "Real money is closed" };
    if (request.margin > LIMITS.maxGridMargin) return { runs: false, why: `Margin is over ${LIMITS.maxGridMargin}` };
    if (request.leverage > LIMITS.maxLeverage) return { runs: false, why: `Leverage is over ${LIMITS.maxLeverage}` };
    if (!request.stopLoss) return { runs: false, why: "A stop-loss is required" };
    return { runs: true, why: "Inside every limit" };
  }
  if (request.kind === "window-only") return { runs: false, why: "Only you can, in the window" };
  if (request.kind === "always") return { runs: true, why: "Always allowed" };
  return { runs: true, why: "No real money is involved" };
}

export const REQUESTS: { asks: string; request: Request }[] = [
  { asks: "Backtest, or a paper grid", request: { kind: "no-money" } },
  { asks: "Live grid: margin 200, 3x, stop-loss", request: { kind: "live", margin: 200, leverage: 3, stopLoss: true } },
  {
    asks: "Live grid: margin 200, 10x, stop-loss",
    request: { kind: "live", margin: 200, leverage: 10, stopLoss: true },
  },
  {
    asks: "Live grid: margin 200, 3x, no stop-loss",
    request: { kind: "live", margin: 200, leverage: 3, stopLoss: false },
  },
  { asks: "Close a grid, or stop new entries", request: { kind: "always" } },
  { asks: "Add an account with keys", request: { kind: "window-only" } },
];
