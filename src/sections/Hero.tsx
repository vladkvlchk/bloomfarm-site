import { AppWindow } from "../app-window/AppWindow";
import { Picture } from "../pictures/Picture";
import { downloadUrl } from "../site";
import { CopyPrompt } from "../ui/CopyPrompt";
import { DownloadIcon } from "../ui/icons";
import s from "./Hero.module.css";

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={s.pitch}>
        <h1>Farm DEX points while the market goes nowhere</h1>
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
      <Picture className={s.far} name="far" />
      <div className={s.window}>
        <AppWindow />
      </div>
      <Picture className={s.near} name="near" />
    </section>
  );
}
