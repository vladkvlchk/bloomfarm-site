import { HOLE, MARK, SIZE } from "../brand/flower";
import { Picture } from "../pictures/Picture";
import { MARKETS, RIDGE, ridgeAt } from "./four-markets";
import s from "./Markets.module.css";

/**
 * The picture is 13 m wide and 6.5 m high, and a price of 1 stands 4.3 m high (HILL in art/farm.py). The line floats
 * above the ridge and repeats it.
 */
const W = 1000;
const H = 500;
const RISE = (4.3 / 13) * W;
const LIFT = 49;

const x = (at: number) => +(at * W).toFixed(1);
const y = (price: number) => +(H - price * RISE - LIFT).toFixed(1);

const line = RIDGE.map(([at, price], i) => `${i === 0 ? "M" : "L"}${x(at)} ${y(price)}`).join("");

const FLOWER = 20;

/** Where a name stands from its trade. */
const PLACE = { above: { x: 0, y: -15 }, below: { x: 0, y: 24 }, right: { x: 11, y: -2 } };

export function Markets() {
  return (
    <section className="wrap section" id="when">
      <div className="head">
        <h2>What do you think the price will do?</h2>
        <p>
          A grid earns from small moves back and forth. So first decide what you expect. Bloomfarm is the right tool for
          two of these four answers.
        </p>
      </div>
      <ul className={s.markets}>
        {MARKETS.map((market, i) => (
          <li key={market.tool}>
            <div className={s.text}>
              <p className={s.view}>{market.view}</p>
              <h3>{market.tool}</h3>
              <p>{market.why}</p>
            </div>
            <div className={s.land} aria-hidden="true">
              <Picture className={s[`part${i}`]} name="hill" lazy />
              <svg viewBox={`${(i * W) / 4} 0 ${W / 4} ${H}`}>
                <path className={s.line} d={line} />
                {market.trades.map(({ at, opens }) =>
                  opens ? (
                    <circle key={at} className={s.open} cx={x(at)} cy={y(ridgeAt(at))} r="4" />
                  ) : (
                    <g
                      key={at}
                      transform={`translate(${x(at) - FLOWER / 2} ${y(ridgeAt(at)) - FLOWER / 2}) scale(${FLOWER / SIZE})`}
                    >
                      <circle cx={HOLE.x} cy={HOLE.y} r={HOLE.r + 20} fill="#fff" />
                      <path className={s.close} d={MARK} />
                    </g>
                  ),
                )}
                {market.names.map(({ text, at, place }) => (
                  <text
                    key={text}
                    x={x(at) + PLACE[place].x}
                    y={y(ridgeAt(at)) + PLACE[place].y}
                    textAnchor={place === "right" ? "start" : "middle"}
                  >
                    {text}
                  </text>
                ))}
              </svg>
            </div>
          </li>
        ))}
      </ul>
      <p className={s.note}>
        A wrong guess costs money. Set a stop-loss before you start: it closes the grid when the price goes too far the
        other way.
      </p>
    </section>
  );
}
