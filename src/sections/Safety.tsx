import { AgentLimits } from "./AgentLimits";
import s from "./Safety.module.css";

const FACTS = [
  {
    name: "Keys are in the macOS Keychain",
    text: "Your AI agent never sees them. Only you can add an account, in the app window.",
  },
  {
    name: "Grids run without the window",
    text: "The engine checks every grid every 5 seconds. Close the window, and your grids go on.",
  },
  {
    name: "A restart is not a problem",
    text: "The engine compares its journal with the exchange, then the grids go on from there.",
  },
  {
    name: "Nobody else can reach it",
    text: "The engine answers only on this Mac, at 127.0.0.1. Each account can use its own proxy.",
  },
];

export function Safety() {
  return (
    <section className={s.block} id="safety" data-open>
      <div className={`wrap ${s.inside}`}>
        <div>
          <h2>You keep the keys and set the limits</h2>
          <dl className={s.facts}>
            {FACTS.map(({ name, text }, i) => (
              <div key={name} data-rise={i}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <AgentLimits />
      </div>
    </section>
  );
}
