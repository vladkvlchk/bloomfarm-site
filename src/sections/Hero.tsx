import { type CSSProperties, Fragment } from "react";
import { AppWindow } from "../app-window/AppWindow";
import { Picture } from "../pictures/Picture";
import { downloadUrl } from "../site";
import { CopyPrompt } from "../ui/CopyPrompt";
import { DownloadIcon } from "../ui/icons";
import s from "./Hero.module.css";

/** The headline is two lines on a wide screen, and its words come up one after another. */
const HEADLINE = [
  ["Farm", "DEX", "points"],
  ["while", "the", "market", "goes", "nowhere"],
];

export function Hero() {
  return (
    <section className={s.hero} data-first>
      <div className={s.pitch}>
        <h1>
          {HEADLINE.map((line, i) => (
            <span key={i} className={s.line}>
              {line.map((word, j) => (
                <Fragment key={word}>
                  <span className={s.word}>
                    <span style={{ "--place": i * 3 + j } as CSSProperties}>{word}</span>
                  </span>{" "}
                </Fragment>
              ))}
            </span>
          ))}
        </h1>
        <p>
          Bloomfarm is a Mac app that runs grid bots on Lighter, Entropy, RISEx and QFEX. It trades the small moves for
          you, long or short.
        </p>
        <div className={s.actions}>
          <a className="button" href={downloadUrl}>
            <DownloadIcon />
            Download for Mac
          </a>
          <CopyPrompt className="button light" label="Copy prompt for your AI agent" />
        </div>
      </div>
      <Picture className={s.far} name="far" drift={9} />
      <div className={s.window}>
        <AppWindow />
      </div>
      <Picture className={s.near} name="near" drift={-11} />
    </section>
  );
}
