import type { CSSProperties, ReactNode } from "react";
import { eth, LEVERAGE, play } from "../app-window/demo";
import { signed } from "../app-window/format";
import s from "./FirstGrid.module.css";

const { settings } = eth;

/** The same day with other settings: what a backtest is for. */
const VERSIONS = [
  { name: "Long", settings },
  { name: "Short", settings: { ...settings, side: "short" as const } },
  { name: "Short, closer stop", settings: { ...settings, side: "short" as const, stopLoss: 1 } },
].map((version) => ({ name: version.name, result: play({ ...eth, settings: version.settings }) }));

const MODES = ["Backtest", "Paper", "Live"] as const;

function Modes({ on }: { on: (typeof MODES)[number] }) {
  return (
    <div className={s.seg} style={{ "--on": MODES.indexOf(on) } as CSSProperties}>
      {MODES.map((mode, i) => (
        <span key={mode} style={{ "--place": i } as CSSProperties}>
          {mode}
        </span>
      ))}
    </div>
  );
}

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <p className={s.field}>
      {name} <b>{children}</b>
    </p>
  );
}

const STEPS = [
  {
    name: "Choose a coin and a side",
    text: "Long if you expect a slow rise, short if you expect a slow fall. Then set the levels, the step and the stop-loss.",
    picture: (
      <>
        <div className={s.sides}>
          <span data-on>Long</span>
          <span>Short</span>
        </div>
        <Field name="Levels">{settings.levels}</Field>
        <Field name="Step">{settings.step.toFixed(2)}%</Field>
        <Field name="Stop-loss">{settings.stopLoss.toFixed(2)}%</Field>
      </>
    ),
  },
  {
    name: "Test it on past prices",
    text: "A backtest trades old candles and pays the real hourly funding. Change one setting, run it again and compare.",
    picture: (
      <>
        <Modes on="Backtest" />
        <div className={s.table}>
          <p>
            Version <i>PnL</i>
          </p>
          {VERSIONS.map(({ name, result }) => {
            const pnl = result.realized + result.unrealized;
            return (
              <p key={name}>
                <b>{name}</b> <span data-loss={pnl < 0 || undefined}>{signed(pnl)}</span>
              </p>
            );
          })}
        </div>
      </>
    ),
  },
  {
    name: "Run it on paper",
    text: "The grid follows live prices and trades a fake balance. Let it run for a few days. You risk nothing.",
    picture: (
      <>
        <Modes on="Paper" />
        <div className={s.table}>
          <p>
            ETH <em>Long</em> <span>{signed(eth.unrealized)}</span>
          </p>
          <p>
            Filled{" "}
            <b>
              {eth.open.fills.length} of {settings.levels}
            </b>
          </p>
          <p>
            Cycles <b>{eth.closed}</b>
          </p>
          <p>
            Balance <b>Fake</b>
          </p>
        </div>
      </>
    ),
  },
  {
    name: "Go live with a small sum",
    text: "Add your exchange account in the app and switch to Live. Start with money that you can lose.",
    picture: (
      <>
        <Modes on="Live" />
        <Field name="Margin">50 USDC</Field>
        <Field name="Leverage">{LEVERAGE}x</Field>
        <p className={s.go}>Start live grid</p>
      </>
    ),
  },
];

export function FirstGrid() {
  return (
    <section className="wrap section" id="use">
      <div className="head">
        <h2>Start on paper. Go live later.</h2>
        <p data-rise="1">One set of settings goes through three modes. Only the last mode uses your money.</p>
      </div>
      <ol className={s.steps}>
        {STEPS.map(({ name, text, picture }, i) => (
          <li key={name}>
            <div className={s.picture} aria-hidden="true" data-page data-draw="">
              <div className={s.app}>{picture}</div>
            </div>
            <h3 data-rise={i}>
              {i + 1}. {name}
            </h3>
            <p data-rise={i + 1}>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
