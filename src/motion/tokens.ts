/** The times and curves of the page's motion, in seconds and in GSAP's names. The CSS side has them in globals.css. */
export const M = {
  /** a fade: always shorter than the move it goes with, so nothing stays half-transparent */
  fast: 0.3,
  /** a move: a headline, a card, a row of a list */
  slow: 0.8,
  /** a chart: the reader never waits longer for one */
  draw: 1.1,
  /** the way to a section after a click on its link */
  travel: 1.1,
  /** between neighbors */
  step: 0.07,
  out: "power3.out",
  /** the height of the screen where a part starts, so it is ready before the reader looks at it: 1 is the lower edge */
  early: 0.9,
};
