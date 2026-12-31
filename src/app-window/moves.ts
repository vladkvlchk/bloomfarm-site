/**
 * What the price does after the day on the chart, in dollars from its last value. It stays inside the newest candle and
 * between two levels: no order fills, so every other number in the window stays true.
 */
export const MOVES = [0, 0.7, -0.4, 1.3, 2.6, 1.9, 3.1, 2.2, 0.6, -1.1, -2.4, -3.8, -2.7, -1.2, -0.3];

/** Milliseconds before each next move, in turn. Prices do not come at an even beat. */
export const PAUSES = [1300, 1900, 1100, 1600, 2300];
