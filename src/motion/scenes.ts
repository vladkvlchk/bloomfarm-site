import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { M } from "./tokens";

gsap.registerPlugin(ScrollTrigger, SplitText);

const all = (selector: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(selector)];

/** Where a part stands in the page. Its motion does not change this place, so it can be measured at any moment. */
function top(part: Element): number {
  const box = part instanceof HTMLElement ? part : part.parentElement!;
  return box.offsetTop + (box.offsetParent ? top(box.offsetParent) : 0);
}

/** Only what is still below the screen moves. To take away what the reader already sees would be a flash. */
const ahead = (part: Element) => top(part) - scrollY > innerHeight;

/** Once, when the top of a part gets to this height of the screen: 1 is the lower edge. */
const once = (part: Element, height: number): ScrollTrigger.Vars => ({
  trigger: part,
  start: () => top(part) - innerHeight * height,
  once: true,
});

/** With the scroll, from the lower edge of the screen until the part is on it, or fills most of it. */
const along = (part: HTMLElement): ScrollTrigger.Vars => {
  const start = () => top(part) - innerHeight;
  const end = () => {
    const there = top(part) - Math.max(innerHeight * 0.36, innerHeight - part.offsetHeight);
    // the reader can stop earlier: where a link to the section leads, or at the end of the page
    const stops = [top(part.closest("section")!) - 2, ScrollTrigger.maxScroll(window)];
    return Math.min(there, ...stops.filter((stop) => stop > start() + innerHeight * 0.25));
  };
  return { trigger: part, start, end, scrub: true };
};

/** How many neighbors stand before this one in its row. */
const place = (part: HTMLElement) =>
  [...part.parentElement!.children].filter(
    (other) =>
      (other as HTMLElement).offsetTop === part.offsetTop && (other as HTMLElement).offsetLeft < part.offsetLeft,
  ).length;

/* L1: a headline comes up line by line from under an edge */
function titles() {
  for (const title of all("main h2").filter(ahead)) {
    SplitText.create(title, {
      type: "lines",
      mask: "lines",
      linesClass: "line",
      autoSplit: true,
      onSplit: (split) =>
        gsap.from(split.lines, {
          yPercent: 115,
          duration: M.slow,
          ease: M.out,
          stagger: M.step,
          onComplete: () => split.revert(),
          scrollTrigger: once(title, M.early),
        }),
    });
  }
}

/* L1: paragraphs and rows come up one after another. They stay in the page for a keyboard and a screen reader. */
function rows() {
  for (const row of all("[data-rise]").filter(ahead)) {
    gsap
      .timeline({
        delay: Number(row.dataset.rise) * M.step,
        defaults: { ease: M.out },
        scrollTrigger: once(row, M.early),
      })
      .from(row, { y: 36, duration: M.slow })
      .from(row, { opacity: 0, duration: M.fast }, 0);
  }
}

/* L2: a card lies on the ground and stands up as the reader comes to it. It goes with the scroll, so it is never late. */
function cards(phone: boolean) {
  for (const card of all("[data-stand]").filter(ahead)) {
    if (card.dataset.stand === (phone ? "wide" : "phone")) continue;
    gsap.set(card, { transformPerspective: 1400, transformOrigin: "50% 100%" });
    gsap.from(card, {
      rotationX: phone ? 24 : 36,
      scale: 0.9,
      y: 70,
      ease: "none",
      scrollTrigger: along(card),
    });
  }
}

/* L2: two cards open like a book */
function books(stacked: boolean) {
  for (const book of all("[data-book]").filter(ahead)) {
    [...book.children].forEach((page, i) => {
      gsap.set(page, {
        transformPerspective: 1400,
        transformOrigin: stacked ? "50% 100%" : i ? "0% 50%" : "100% 50%",
      });
      gsap.from(page, {
        rotationY: stacked ? 0 : i ? -34 : 34,
        rotationX: stacked ? 24 : 0,
        scale: 0.94,
        y: 70,
        ease: "none",
        scrollTrigger: along(stacked ? (page as HTMLElement) : book),
      });
    });
  }
}

/* L2: the plates lie in one pile, and are dealt to their places */
function piles(stacked: boolean) {
  for (const pile of all("[data-pile]").filter(ahead)) {
    all("[data-plate]", pile).forEach((plate, i) => {
      const box = plate.parentElement!;
      const away = stacked ? 0 : i - 1;
      gsap.from(plate, {
        x: -away * (box.offsetWidth + 24) * 0.86,
        y: 60,
        rotation: away * 8,
        scale: 0.92,
        duration: M.slow,
        ease: M.out,
        scrollTrigger: once(stacked ? box : pile, 0.76),
      });
    });
  }
}

/* L2: cards turn to the reader one after another, like pages. At first they stand edge-on, so nothing has to fade. */
function pages() {
  for (const page of all("[data-page]").filter(ahead)) {
    gsap.set(page, { transformPerspective: 1100, transformOrigin: "0% 50%" });
    gsap.from(page, {
      rotationY: 90,
      duration: M.slow,
      ease: M.out,
      delay: place(page.parentElement!) * 0.1,
      scrollTrigger: once(page, 0.84),
    });
  }
}

/* L2: a block that touches both sides of the screen opens to them */
function blocks() {
  for (const block of all("[data-open]").filter(ahead)) {
    gsap.fromTo(
      block,
      { clipPath: "inset(0% 9% 0% 9% round 56px)" },
      { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: along(block) },
    );
  }
}

/* L2: pictures go slower or faster than the page. The number is a part of their height, in percent. */
function layers() {
  for (const picture of all("[data-drift]")) {
    const by = Number(picture.dataset.drift);
    const box = picture.offsetParent!;
    const first = box.matches("[data-first]");
    gsap.fromTo(
      picture,
      { yPercent: first ? 0 : -by },
      {
        yPercent: by,
        ease: "none",
        scrollTrigger: { trigger: box, start: first ? 0 : "top bottom", end: "bottom top", scrub: true },
      },
    );
  }
}

/* L2: a chart waits empty and is drawn once. How it is drawn is in the styles of its section, at [data-draw]. */
function charts() {
  for (const chart of all("[data-draw]").filter(ahead)) {
    chart.dataset.draw = "wait";
    ScrollTrigger.create({
      ...once(chart, 0.72),
      onEnter() {
        if (chart.dataset.draw !== "wait") return;
        chart.dataset.draw = "run";
        gsap.delayedCall(2.4, () => (chart.dataset.draw = ""));
      },
    });
  }
}

/* L2: the price goes over the hill in one stroke, through all the cards of a row. A trade appears when the price gets
   to it, and a closed cycle blooms. */
function hill() {
  const cards = all("[data-hill]").filter(ahead);
  for (const height of new Set(cards.map(top))) row(cards.filter((card) => top(card) === height));

  function row(cards: HTMLElement[]) {
    const from = Number(cards[0].dataset.hill);
    const price = { at: from };
    const trades = cards.flatMap((card) => all("[data-at]", card));
    const show = () => {
      for (const card of cards) card.style.setProperty("--price", price.at.toFixed(3));
      for (const trade of trades) trade.toggleAttribute("data-on", Number(trade.dataset.at) <= price.at);
    };
    for (const card of cards) card.setAttribute("data-running", "");
    show();
    gsap.to(price, {
      at: from + cards.length,
      duration: cards.length > 1 ? M.draw : 0.7,
      ease: "sine.inOut",
      onUpdate: show,
      onComplete: () => cards.forEach((card) => card.removeAttribute("data-running")),
      scrollTrigger: once(cards[0], 0.62),
    });
  }
}

/* L2: the name grows out of the field while the page ends */
function name() {
  for (const word of all("[data-grow]").filter(ahead)) {
    gsap.from(word.children, {
      yPercent: 118,
      ease: "power1.out",
      stagger: 0.12,
      scrollTrigger: { trigger: word.closest("section"), start: "top 38%", end: "bottom bottom", scrub: true },
    });
  }
}

/** Starts every scene and returns the way to stop them all: then the page stands complete, as it arrived. */
export function play() {
  const lenis = new Lenis({ lerp: 0.12, prevent: (part) => part.matches("pre:focus") });
  const scroll = (time: number) => lenis.raf(time * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(scroll);
  gsap.ticker.lagSmoothing(0);

  // A link goes to its section smoothly. The browser's own jump would play every scene on the way at once, so it comes
  // only at the end, for the Tab key to go on from there. The address changes first: "Back" returns to this place.
  const follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    lenis.scrollTo(link.hash, {
      duration: M.travel,
      easing: gsap.parseEase("power2.inOut"),
      onComplete: () => location.replace(link.hash),
    });
  };
  document.addEventListener("click", follow);

  // the widths where the columns of a section become one: the same as in its styles
  const widths = {
    any: "(min-width: 0px)",
    phone: "(max-width: 700px)",
    small: "(max-width: 900px)",
    narrow: "(max-width: 1000px)",
  };
  const media = gsap.matchMedia();
  media.add(widths, (context) => {
    const { phone, small, narrow } = context.conditions as Record<keyof typeof widths, boolean>;
    titles();
    rows();
    cards(phone);
    books(narrow);
    piles(small);
    pages();
    blocks();
    layers();
    charts();
    hill();
    name();
    return () => {
      for (const chart of all("[data-draw]")) chart.dataset.draw = "";
      for (const card of all("[data-running]")) card.removeAttribute("data-running");
    };
  });

  // an answer that opens makes the page longer
  const size = new ResizeObserver(() => refresh.restart(true));
  const refresh = gsap.delayedCall(0.3, () => ScrollTrigger.refresh()).pause();
  size.observe(document.body);

  return () => {
    document.removeEventListener("click", follow);
    size.disconnect();
    refresh.kill();
    media.revert();
    gsap.ticker.remove(scroll);
    lenis.destroy();
  };
}
