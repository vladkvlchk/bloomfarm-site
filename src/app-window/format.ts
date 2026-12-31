export const price = (value: number, digits: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const money = (value: number) => price(value, value < 1000 ? 2 : 0);

/** A gain or a loss, with its sign: the minus is a real one. */
export const signed = (value: number, digits = 2) => `${value < 0 ? "\u2212" : "+"}${price(Math.abs(value), digits)}`;
