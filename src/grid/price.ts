/** Mulberry32: a small seeded generator, so one seed always gives the same price. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How the price moves, in percent per tick. The price is pulled back to a centre that wanders on its own, so it ranges
 * for a while, then leaves: a grid meets both.
 */
const SHOCK = 0.06;
const MOMENTUM = 0.2;
const PULL = 0.008;
const WANDER = 0.05;

/** An endless random price around 100. It is made up on purpose: the page shows mechanics, not a market. */
export class Price {
  private readonly ticks = [100];
  private readonly next: () => number;
  private drift = 0;
  private offset = 0;
  private centre = 0;

  constructor(seed: number) {
    this.next = random(seed);
  }

  at(tick: number): number {
    while (this.ticks.length <= tick) {
      this.drift = this.drift * MOMENTUM + this.normal() * SHOCK;
      this.centre += this.normal() * WANDER;
      this.offset += this.drift + (this.centre - this.offset) * PULL;
      this.ticks.push(100 * Math.exp(this.offset / 100));
    }
    return this.ticks[tick];
  }

  slice(ticks: number): number[] {
    this.at(ticks - 1);
    return this.ticks.slice(0, ticks);
  }

  private normal() {
    return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(2 * Math.PI * this.next());
  }
}
