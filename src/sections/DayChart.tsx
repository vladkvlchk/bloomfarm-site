"use client";

import { type CSSProperties, useState } from "react";
import { price, signed } from "../app-window/format";
import type { Moment } from "./day";
import s from "./DayChart.module.css";

/** Both plots are drawn in a box of 1000 by 100 and stretch with the card; their lines keep their width. */
const W = 1000;
const H = 100;

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function DayChart({ day, start, step }: { day: Moment[]; start: number; step: number }) {
  const last = day.length - 1;
  const [at, setAt] = useState(last);
  const now = day[at];

  const span = Math.max(...day.map((moment) => Math.abs(moment.change))) * 1.1;
  const top = day[last].volume;
  const x = (i: number) => (i / last) * W;
  const yChange = (value: number) => H / 2 - (value / span) * (H / 2);
  const yVolume = (value: number) => H - (value / top) * H;

  const line = day
    .map((moment, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${yChange(moment.change).toFixed(1)}`)
    .join("");
  const steps = day
    .map((moment, i) => (i ? `H${x(i).toFixed(1)}V${yVolume(moment.volume).toFixed(1)}` : `M0 ${H}`))
    .join("");

  const time = clock(start + at * step);
  const style = { "--at": `${(at / last) * 100}%` } as CSSProperties;

  return (
    <div className={s.chart} style={style} data-moving={at < last || undefined}>
      <dl className={s.now}>
        <div>
          <dt>Price change</dt>
          <dd>{signed(now.change)}%</dd>
        </div>
        <div>
          <dt>Cycles closed</dt>
          <dd>{now.closed}</dd>
        </div>
        <div>
          <dt>Volume, USDC</dt>
          <dd>{price(now.volume, 0)}</dd>
        </div>
      </dl>
      <div
        className={s.plots}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setAt(Math.max(0, Math.min(last, Math.round(((event.clientX - box.left) / box.width) * last))));
        }}
        onPointerLeave={() => setAt(last)}
      >
        <div className={s.plot}>
          <span className={s.name}>Price</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path className={s.zero} d={`M0 ${H / 2}H${W}`} />
            <path className={s.line} d={line} />
          </svg>
          <i style={{ top: `${yChange(now.change)}%` }} />
        </div>
        <div className={s.plot}>
          <span className={s.name}>Volume</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path className={s.area} d={`${steps}V${H}H0Z`} />
            <path className={s.line} d={steps} />
          </svg>
          <i style={{ top: `${yVolume(now.volume)}%` }} />
        </div>
        <input
          type="range"
          min={0}
          max={last}
          value={at}
          aria-label="Time of the day"
          aria-valuetext={`${time}: price ${signed(now.change)}%, ${now.closed} ${now.closed === 1 ? "cycle" : "cycles"} closed, volume ${price(now.volume, 0)} USDC`}
          onChange={(event) => setAt(+event.currentTarget.value)}
        />
      </div>
      <p className={s.time} aria-hidden="true">
        <span>{clock(start)}</span>
        <span className={s.clock}>{time}</span>
        <span>{clock(start + last * step)}</span>
      </p>
    </div>
  );
}
