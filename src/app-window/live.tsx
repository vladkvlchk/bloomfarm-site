"use client";

import { type ComponentProps, createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { price, signed } from "./format";
import { MOVES, PAUSES } from "./moves";

/** Dollars between the live price and the last price of the day. */
const Move = createContext(0);

/** The first move waits until the window stands still. */
const FIRST = 2600;

/** The box of the window. While it is on the screen, its price is alive. */
export function Live({ children, ...props }: ComponentProps<"div">) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setStep(step + 1), step === 0 ? FIRST : PAUSES[step % PAUSES.length]);
    return () => clearTimeout(timer);
  }, [visible, step]);

  return (
    <div ref={box} {...props}>
      <Move value={MOVES[step % MOVES.length]}>{children}</Move>
    </div>
  );
}

export function LastPrice({ value, digits }: { value: number; digits: number }) {
  return price(value + useContext(Move), digits);
}

export function Change({ value, from }: { value: number; from: number }) {
  return `${signed(((value + useContext(Move)) / from - 1) * 100)}%`;
}

export function OpenPnl({ value, coins }: { value: number; coins: number }) {
  return signed(value + coins * useContext(Move));
}

/** Part of the chart that stands at the last price and goes with it. `dollar` is the height of one dollar. */
export function AtLastPrice({
  dollar,
  children,
  ...props
}: ComponentProps<"g"> & { dollar: number; children: ReactNode }) {
  return (
    <g {...props} style={{ transform: `translateY(${(-useContext(Move) * dollar).toFixed(1)}px)` }}>
      {children}
    </g>
  );
}

/** The body of the newest candle: it hangs from the candle's open and ends at the live price. */
export function NewestBody({
  y,
  tall,
  dollar,
  ...props
}: ComponentProps<"rect"> & { y: number; tall: number; dollar: number }) {
  const height = tall - useContext(Move) * dollar;
  return <rect {...props} height="1" style={{ transform: `translateY(${y}px) scaleY(${height.toFixed(1)})` }} />;
}
