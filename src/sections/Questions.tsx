import type { ReactNode } from "react";
import { downloadUrl } from "../site";
import s from "./Questions.module.css";

const QUESTIONS: { asks: string; answer: ReactNode }[] = [
  {
    asks: "Can I lose money?",
    answer: (
      <p>
        Yes. A grid trades with leverage, so a strong move against it can take the whole margin. Set a stop-loss, start
        on paper, and then use only money that you can lose.
      </p>
    ),
  },
  {
    asks: "Will I get points for sure?",
    answer: (
      <p>
        No. Each exchange has its own rules for points and can change them. Bloomfarm trades and shows the points it can
        read. It cannot promise you points, or say what they will be worth.
      </p>
    ),
  },
  {
    asks: "Does my Mac have to stay on?",
    answer: (
      <p>
        Yes. The grids run on your Mac, not on a server. You can close the window. But while the Mac is asleep or off,
        Bloomfarm does not check your grids.
      </p>
    ),
  },
  {
    asks: "Which key does each exchange need?",
    answer: (
      <dl>
        <div>
          <dt>Lighter</dt>
          <dd>
            You give the wallet key once. Bloomfarm finds your account, registers an API key for it and does not store
            the wallet key.
          </dd>
        </div>
        <div>
          <dt>Entropy</dt>
          <dd>A Hyperliquid agent key. Bloomfarm makes it for the account.</dd>
        </div>
        <div>
          <dt>RISEx</dt>
          <dd>
            An API wallet key that you create on rise.trade. With this key the app shows volume and PnL, but not points.
          </dd>
        </div>
        <div>
          <dt>QFEX</dt>
          <dd>An API key from Developer Settings.</dd>
        </div>
      </dl>
    ),
  },
  {
    asks: "How do I know that it trades correctly?",
    answer: (
      <p>
        Bloomfarm is Grid Bot (ProjectX) rewritten in Rust, with the permission of its author. In the tests, both
        programs get the same random input and must give the same answer. We also planted 1,333 bugs in the code to test
        the tests. They caught 1,295. The other 38 change nothing, or need conditions that a test run does not reach.
      </p>
    ),
  },
  {
    asks: "How do I stop it?",
    answer: (
      <p>
        Every grid has two buttons: Stop entries and Close. To stop the whole engine, choose Stop Engine in the
        Bloomfarm menu, or run <code>bloomfarm stop</code>.
      </p>
    ),
  },
  {
    asks: "How do I update the app?",
    answer: (
      <p>
        Get the new build from <a href={downloadUrl}>GitHub releases</a> and replace the old app. There is no automatic
        update.
      </p>
    ),
  },
];

export function Questions() {
  return (
    <section className={`wrap section ${s.section}`} id="questions">
      <h2>Good questions to ask first</h2>
      <div className={s.list}>
        {QUESTIONS.map(({ asks, answer }) => (
          <details key={asks} data-rise="0">
            <summary>
              {asks}
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 3v14M3 10h14" />
              </svg>
            </summary>
            <div className={s.answer}>{answer}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
