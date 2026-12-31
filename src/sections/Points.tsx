import { Picture } from "../pictures/Picture";
import { DAY, LEVERAGE, MARGIN, START, STEP } from "./day";
import { DayChart } from "./DayChart";
import s from "./Points.module.css";

const ACCOUNTS = [
  { exchange: "Lighter", name: "Main account", volume: "48,210", pnl: "+12.64", points: "96.2" },
  { exchange: "Entropy", name: "Second account", volume: "22,480", pnl: "\u22128.15", points: "41.0" },
];

export function Points() {
  return (
    <section className="wrap section" id="points">
      <div className="head">
        <h2>The price goes nowhere. Your volume grows.</h2>
        <p>
          Many exchanges give points for trading volume. A grid trades the small moves all day, so it adds volume even
          when the price ends where it started.
        </p>
      </div>
      <div className={s.cards}>
        <figure className={s.day}>
          <DayChart day={DAY} start={START} step={STEP} />
          <figcaption>
            A simulated day of the ETH grid above: {MARGIN} USDC of margin, {LEVERAGE}x leverage, no fees.
          </figcaption>
        </figure>
        <div className={s.side}>
          <div className={s.accounts}>
            <Picture name="far" lazy />
            <div
              className={s.list}
              role="img"
              aria-label="The app's list of accounts, with volume, PnL and points for each one."
            >
              {ACCOUNTS.map((account) => (
                <div key={account.name} className={s.account} aria-hidden="true">
                  <p>
                    <b>{account.name}</b> {account.exchange}
                  </p>
                  <dl>
                    <div>
                      <dt>Volume</dt>
                      <dd>{account.volume}</dd>
                    </div>
                    <div>
                      <dt>PnL</dt>
                      <dd data-loss={account.pnl.startsWith("+") ? undefined : ""}>{account.pnl}</dd>
                    </div>
                    <div>
                      <dt>Points</dt>
                      <dd>{account.points}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
          <p>
            Bloomfarm shows volume and PnL for every account, and points if the account&rsquo;s key can read them. The
            numbers in this picture are examples.
          </p>
        </div>
      </div>
      <p className={s.note}>
        Points are not a promise. Each exchange decides who gets them and what they are worth. Fees and funding are real
        costs, and a grid can lose money.
      </p>
    </section>
  );
}
