"use client";

import { type CSSProperties, useMemo, useRef, useState } from "react";
import { price, signed } from "../app-window/format";
import { Counter } from "../ui/Counter";
import type { Moment } from "./day";
import s from "./DayChart.module.css";

/** Both plots are drawn in a box of 1000 by 100 and stretch with the card; their lines keep their width. */
const W = 1000;
const H = 100;

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The two lines of the day, and where a value stands on them. */
function plot(day: Moment[]) {
  const last = day.length - 1;
  const span = Math.max(...day.map((moment) => Math.abs(moment.change))) * 1.1;
  const top = day[last].volume;
  const x = (i: number) => ((i / last) * W).toFixed(1);
  const yChange = (value: number) => H / 2 - (value / span) * (H / 2);
  const yVolume = (value: number) => H - (value / top) * H;
  return {
    yChange,
    yVolume,
    price: day.map((moment, i) => `${i ? "L" : "M"}${x(i)} ${yChange(moment.change).toFixed(1)}`).join(""),
    volume: day.map((moment, i) => (i ? `H${x(i)}V${yVolume(moment.volume).toFixed(1)}` : `M0 ${H}`)).join(""),
  };
}

/** One day, in the reader's hands: the pointer, a finger or the arrow keys show any moment of it. */
export function DayChart({ day, start, step }: { day: Moment[]; start: number; step: number }) {
  const last = day.length - 1;
  const lines = useMemo(() => plot(day), [day]);
  const [at, setAt] = useState(last);
  const box = useRef<HTMLDivElement>(null);
  const now = day[at];

  /** The reader's hand comes first: it also ends the drawing of the day. */
  const take = (moment: number) => {
    box.current!.dataset.draw = "";
    setAt(moment);
  };

  const time = clock(start + at * step);
  const style = { "--at": `${(at / last) * 100}%` } as CSSProperties;

  return (
    <div ref={box} className={s.chart} style={style} data-moving={at < last || undefined} data-draw="">
      <dl className={s.now}>
        <div>
          <dt>Price change</dt>
          <dd>
            <Counter value={`${signed(now.change)}%`} />
          </dd>
        </div>
        <div>
          <dt>Cycles closed</dt>
          <dd>
            <Counter value={String(now.closed)} longest={String(day[last].closed)} />
          </dd>
        </div>
        <div>
          <dt>Volume, USDC</dt>
          <dd>
            <Counter value={price(now.volume, 0)} longest={price(day[last].volume, 0)} />
          </dd>
        </div>
      </dl>
      <div
        className={s.plots}
        onPointerMove={(event) => {
          // when the page scrolls under a pointer that rests, the browser reports a move of zero
          if (!event.movementX && !event.movementY) return;
          const plots = event.currentTarget.getBoundingClientRect();
          take(Math.max(0, Math.min(last, Math.round(((event.clientX - plots.left) / plots.width) * last))));
        }}
        onPointerLeave={() => setAt(last)}
      >
        <div className={s.plot}>
          <span className={s.name}>Price</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path className={s.zero} d={`M0 ${H / 2}H${W}`} />
            <path className={s.line} d={lines.price} />
          </svg>
          <i style={{ top: `${lines.yChange(now.change)}%` }} />
        </div>
        <div className={s.plot}>
          <span className={s.name}>Volume</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path className={s.area} d={`${lines.volume}V${H}H0Z`} />
            <path className={s.line} d={lines.volume} />
          </svg>
          <i style={{ top: `${lines.yVolume(now.volume)}%` }} />
        </div>
        <input
          type="range"
          min={0}
          max={last}
          value={at}
          aria-label="Time of the day"
          aria-valuetext={`${time}: price ${signed(now.change)}%, ${now.closed} ${now.closed === 1 ? "cycle" : "cycles"} closed, volume ${price(now.volume, 0)} USDC`}
          onChange={(event) => take(+event.currentTarget.value)}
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
