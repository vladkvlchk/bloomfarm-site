/** The Bloomfarm mark: `assets/ui/logo.svg` in the app. */

/** The mark's square, and the round hole in its middle. */
export const SIZE = 512;
export const HOLE = { x: 261.4, y: 237.3, r: 81.3 };

const OUTLINE =
  "M193.3 72.5" +
  "C171.6 73.9 138.1 83.3 118.8 93.3C62.4 122.6 61.1 192.4 95.4 235.8" +
  "C8.6 252 -9.2 355.8 68 382.5C106.1 395.7 149.7 393.7 188.8 383.4" +
  "C193.5 434.9 218.6 479.5 271.3 492.7C374.5 518.5 406.8 417 373 352.4" +
  "C437.2 354.6 484.6 297.8 462.3 231.5C448.8 191.2 423.7 165.3 383.8 150.3" +
  "C387.5 109.7 390.9 72.4 359.6 40.3C309.7 -10.8 227.8 15 193.3 72.5Z";

/** Fill it with the even-odd rule, so the hole stays open. */
export const MARK =
  OUTLINE +
  `M${HOLE.x - HOLE.r} ${HOLE.y}a${HOLE.r} ${HOLE.r} 0 1 0 ${2 * HOLE.r} 0a${HOLE.r} ${HOLE.r} 0 1 0 ${-2 * HOLE.r} 0Z`;
