import s from "./Segmented.module.css";

export type Option<T> = { value: T; label: string; tone?: "short" };

/** The app's segmented control: a pill group with the chosen one lifted. Arrow keys move the choice. */
export function Segmented<T extends string | number | boolean>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: Option<T>[];
  value: T;
  onChange(value: T): void;
}) {
  return (
    <fieldset className={s.group}>
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label key={String(option.value)} data-tone={option.tone}>
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
