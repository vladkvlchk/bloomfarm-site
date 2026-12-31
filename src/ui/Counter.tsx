import { type CSSProperties, useState } from "react";
import s from "./Counter.module.css";

type WheelProps = {
  digit: number;
  /** Its place among the wheels, from the left. */
  place: number;
  off?: boolean;
};

/** One wheel, 0 to 9. It turns the short way, so 9 goes on to 0 like on a real counter. */
function Wheel({ digit, place, off }: WheelProps) {
  const [at, setAt] = useState(digit);
  const ahead = (((digit - at) % 10) + 10) % 10;
  if (ahead) setAt(at + (ahead > 5 ? ahead - 10 : ahead));
  const style = { "--digit": digit, "--wheel": at, "--place": place } as CSSProperties;
  return <i className={s.wheel} style={style} data-off={off || undefined} aria-hidden="true" />;
}

type Props = {
  value: string;
  /** The longest value this counter will show. The wheels that a shorter value does not need fold away. */
  longest?: string;
};

/**
 * A number on wheels, like a mileage counter: a new value rolls into place. The first time (`data-draw`, see
 * src/motion) the wheels start from zero. They are drawn in CSS: in the page there is only the plain number.
 */
export function Counter({ value, longest = value }: Props) {
  const spare = Math.max(0, longest.length - value.length);
  const signs = [...longest.slice(0, spare), ...value];
  let wheels = 0;
  return (
    <span className={s.counter}>
      <span className="sr-only">{value}</span>
      {signs.map((sign, i) => {
        const off = i < spare;
        // the place is counted from the right: units stay units when the number gets longer
        const key = signs.length - i;
        if (/\d/.test(sign)) return <Wheel key={key} digit={off ? 0 : +sign} place={wheels++} off={off} />;
        if (/[+\u2212]/.test(sign)) {
          return (
            <i
              key={key}
              className={s.plus}
              style={{ "--digit": +(sign !== "+") } as CSSProperties}
              aria-hidden="true"
            />
          );
        }
        return <i key={key} className={s.still} data-sign={sign} data-off={off || undefined} aria-hidden="true" />;
      })}
    </span>
  );
}
