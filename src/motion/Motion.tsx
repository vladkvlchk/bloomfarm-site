"use client";

import { useEffect } from "react";

/** The first screen comes first: on a slow network its pictures do not wait for the library. */
const loaded = () =>
  new Promise<unknown>((done) => {
    if (document.readyState === "complete") done(0);
    else addEventListener("load", done, { once: true });
  });

/**
 * Starts the motion of the page. The page arrives complete, and stays so without JavaScript, in print and for readers
 * who asked for less motion: they do not even load the library.
 */
export function Motion() {
  useEffect(() => {
    const less = matchMedia("(prefers-reduced-motion: reduce)");
    let left = false;
    let stop: (() => void) | undefined;

    const start = async () => {
      if (less.matches) return;
      await loaded();
      const { play } = await import("./scenes");
      if (!left && !stop && !less.matches) stop = play();
    };
    const end = () => {
      stop?.();
      stop = undefined;
    };
    const change = () => (less.matches ? end() : start());

    start();
    less.addEventListener("change", change);
    addEventListener("beforeprint", end);
    addEventListener("afterprint", start);
    return () => {
      left = true;
      end();
      less.removeEventListener("change", change);
      removeEventListener("beforeprint", end);
      removeEventListener("afterprint", start);
    };
  }, []);

  return null;
}
