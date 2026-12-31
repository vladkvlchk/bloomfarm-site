import type { ReactNode } from "react";
import { Mark } from "../brand/Mark";
import { Chart } from "./Chart";
import { btc, eth, LEVERAGE, type Played } from "./demo";
import { money, price, signed } from "./format";
import { Change, LastPrice, Live, OpenPnl } from "./live";
import s from "./AppWindow.module.css";

const { settings } = eth;
const filled = eth.open.fills.length;

/** One level holds the same dollars, so its size in coins depends on its price. */
const size = (value: number) => (eth.slice / value).toFixed(4);

type Row = {
  price: number;
  size?: string;
  status: string;
  kind: "profit" | "stop" | "filled" | "resting" | "mark";
  n?: number;
};

const ladder: Row[] = [
  {
    price: eth.takeProfit!,
    size: (filled * +size(eth.average!)).toFixed(4),
    status: "Take-profit",
    kind: "profit" as const,
  },
  { price: eth.last, status: "Last price", kind: "mark" as const },
  ...eth.levels.map((value, i) => ({
    price: value,
    size: size(value),
    status: i < filled ? "Filled" : "Resting",
    kind: i < filled ? ("filled" as const) : ("resting" as const),
    n: i + 1,
  })),
  { price: eth.stopLoss!, size: "All", status: "Stop-loss", kind: "stop" as const },
].sort((a, b) => b.price - a.price);

const TICKER = [
  {
    name: "24h change",
    value: <Change value={eth.last} from={eth.prices[0]} />,
    tone: eth.last < eth.prices[0] ? "down" : "up",
  },
  { name: "24h high", value: price(Math.max(...eth.prices), eth.digits) },
  { name: "24h low", value: price(Math.min(...eth.prices), eth.digits) },
  { name: "Funding", value: "0.0012%" },
];

function Setting({ name, unit, children }: { name: string; unit?: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <span>{name}</span>
      <b>{children}</b>
      {unit && <em>{unit}</em>}
    </div>
  );
}

/** `live` is for the grid on the chart: its open PnL follows the price. */
function Grid({ grid, live }: { grid: Played; live?: boolean }) {
  const { side, levels } = grid.settings;
  const coins = grid.open.fills.reduce((sum, fill) => sum + grid.slice / fill.price, 0);
  return (
    <tr>
      <td>
        <b>{grid.symbol}</b>{" "}
        <span className={s.side} data-side={side}>
          {side === "long" ? "Long" : "Short"}
        </span>
      </td>
      <td>
        {grid.open.fills.length} of {levels}
      </td>
      <td>{grid.average ? price(grid.average, grid.digits) : "None"}</td>
      <td>{grid.takeProfit ? price(grid.takeProfit, grid.digits) : "None"}</td>
      <td className={grid.unrealized < 0 ? s.loss : s.gain}>
        {live ? <OpenPnl value={grid.unrealized} coins={coins} /> : signed(grid.unrealized)}
      </td>
      <td>{grid.closed}</td>
      <td>{money(grid.volume)}</td>
      <td>
        <span className={s.tool}>Stop entries</span> <span className={s.close}>Close</span>
      </td>
    </tr>
  );
}

/**
 * The Bloomfarm window with paper grids in it. The layout, sizes and colors come from the app's `app.css`; the numbers
 * come from a simulation (`demo.ts`). It is a drawing: nothing in it can be pressed.
 */
export function AppWindow() {
  return (
    <Live
      className={s.scale}
      role="img"
      aria-label="The Bloomfarm window: a paper long grid on ETH with its chart, its ladder of levels, its settings and a list of running grids."
    >
      <div className={s.window} aria-hidden="true">
        <div className={s.title}>
          <i />
          <i />
          <i />
          <span>Bloomfarm</span>
        </div>
        <div className={s.topbar}>
          <div className={s.brand}>
            <Mark size={28} className={s.logo} />
            Bloomfarm <small>Lighter</small>
          </div>
          <div className={s.market}>
            ETH <small>/ USD</small> <span className={s.badge}>Perp</span>
          </div>
          <b className={s.last}>
            <LastPrice value={eth.last} digits={eth.digits} />
          </b>
          <dl className={s.ticker}>
            {TICKER.map((item) => (
              <div key={item.name}>
                <dt>{item.name}</dt>
                <dd data-tone={item.tone}>{item.value}</dd>
              </div>
            ))}
          </dl>
          <div className={s.right}>
            <div className={s.seg}>
              <span>Backtest</span>
              <span data-on>Paper</span>
              <span>Live</span>
            </div>
            <div className={s.account}>
              <svg viewBox="0 0 16 16">
                <path d="M2.2 5.2A1.7 1.7 0 0 1 3.9 3.5h7.6v2.2M2.2 5.2v5.9a1.7 1.7 0 0 0 1.7 1.7h8.2a1.7 1.7 0 0 0 1.7-1.7V7.4a1.7 1.7 0 0 0-1.7-1.7H3.6M11.1 9.2h.1" />
              </svg>
              <div>
                <b>Paper account</b>
                <small>Fake balance</small>
              </div>
              <div>
                <b>1,000.00</b>
                <small>USDC</small>
              </div>
            </div>
          </div>
        </div>
        <div className={s.desk}>
          <div className={s.chartPanel}>
            <div className={s.toolbar}>
              <span className={s.pick}>5m</span>
              <span className={s.tool}>Fit</span>
              <span className={s.tool}>Levels</span>
              <span className={s.period}>8 hours, live</span>
            </div>
            <Chart />
          </div>
          <div className={s.book}>
            <div className={s.head}>
              <p className={s.part}>Grid</p>
              <span>
                {filled} of {settings.levels} filled
              </span>
            </div>
            <div className={s.cols}>
              <span>Price</span>
              <span>Size</span>
              <span>Status</span>
            </div>
            {ladder.map((row) => (
              <div key={row.price} className={s.row} data-kind={row.kind}>
                <span>
                  {row.n && <small>{row.n}</small>}
                  {row.kind === "mark" ? (
                    <LastPrice value={row.price} digits={eth.digits} />
                  ) : (
                    price(row.price, eth.digits)
                  )}
                </span>
                <span>{row.size}</span>
                <span>{row.status}</span>
              </div>
            ))}
            <dl className={s.foot}>
              <div>
                <dt>Average entry</dt>
                <dd>{price(eth.average!, eth.digits)}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>{money(filled * eth.slice)} USDC</dd>
              </div>
            </dl>
          </div>
          <div className={s.order}>
            <div className={s.presets}>
              <span className={s.preset}>ETH range</span>
              <span className={s.tool}>Save</span>
            </div>
            <div className={s.sides}>
              <span data-on>Long</span>
              <span>Short</span>
            </div>
            <p className={s.part}>Grid</p>
            <Setting name="Levels">{settings.levels}</Setting>
            <Setting name="Step" unit="%">
              {settings.step.toFixed(2)}
            </Setting>
            <p className={s.part}>Size</p>
            <Setting name="Margin" unit="USDC">
              {eth.margin}
            </Setting>
            <div className={s.leverage}>
              <Setting name="Leverage" unit="x">
                {LEVERAGE}
              </Setting>
              <i />
              <p>
                <span>1x</span>
                <span>5x</span>
                <span>10x</span>
                <span>20x</span>
              </p>
            </div>
            <p className={s.part}>Exits</p>
            <Setting name="Take-profit" unit="%">
              {settings.takeProfit.toFixed(2)}
            </Setting>
            <Setting name="Stop-loss" unit="%">
              {settings.stopLoss.toFixed(2)}
            </Setting>
            <p className={s.check}>
              <i /> Start again after a take-profit
            </p>
            <div className={s.summary}>
              <dl>
                <div>
                  <dt>Position when full</dt>
                  <dd>{money(eth.margin * LEVERAGE)} USDC</dd>
                </div>
                <div>
                  <dt>Loss at the stop</dt>
                  <dd>{money((eth.margin * LEVERAGE * settings.stopLoss) / 100)} USDC</dd>
                </div>
              </dl>
              <span className={s.start}>Start paper grid</span>
            </div>
          </div>
          <div className={s.bottom}>
            <div className={s.tabs}>
              <span data-on>
                Grids <small>2</small>
              </span>
              <span>Trades</span>
              <span>Equity</span>
              <span>Log</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Grid</th>
                  <th>Filled</th>
                  <th>Average entry</th>
                  <th>Take-profit</th>
                  <th>Open PnL</th>
                  <th>Cycles</th>
                  <th>Volume</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                <Grid grid={eth} live />
                <Grid grid={btc} />
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Live>
  );
}
